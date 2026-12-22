// Runs inside a rendered page and returns measured interface defects as JSON.
// Use it three ways: through ui-check.mjs, pasted into a browser tool's JavaScript console,
// or with Playwright: await page.evaluate(await readFile('ui-probe.js', 'utf8')).
// "fail" is a measured defect; "check" needs a human or agent to look. Read-only: it changes nothing.
(() => {
  const LIMIT = 8;
  const findings = [], totals = {};
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const report = (level, rule, el, detail) => {
    totals[rule] = (totals[rule] || 0) + 1;
    if (totals[rule] <= LIMIT) findings.push({ level, rule, where: el ? describe(el) : 'document', detail });
  };
  const text = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
  function describe(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts = [];
    for (let node = el; node && node !== document.body && parts.length < 3; node = node.parentElement) {
      let part = node.tagName.toLowerCase();
      if (node.id) { parts.unshift(`#${CSS.escape(node.id)}`); break; }
      const named = [...node.classList].filter(c => /^[a-z][\w-]*$/i.test(c)).slice(0, 2);
      if (named.length) part += `.${named.join('.')}`;
      const twins = node.parentElement ? [...node.parentElement.children].filter(c => c.tagName === node.tagName) : [];
      if (twins.length > 1) part += `:nth-of-type(${twins.indexOf(node) + 1})`;
      parts.unshift(part);
    }
    const label = text(el).slice(0, 32);
    return parts.join(' > ') + (label ? ` "${label}"` : '');
  }
  const styles = new Map();
  const css = el => { if (!styles.has(el)) styles.set(el, getComputedStyle(el)); return styles.get(el); };
  const rects = new Map();
  const box = el => { if (!rects.has(el)) rects.set(el, el.getBoundingClientRect()); return rects.get(el); };
  const visible = el => {
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = box(el);
    return r.width > 0 && r.height > 0;
  };
  // Visually hidden text (skip links, sr-only) is deliberate, not a layout defect.
  const srOnly = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { const r = box(n), s = css(n); if ((r.width <= 1 || r.height <= 1) && s.overflow !== 'visible') return true; if (s.clipPath === 'inset(50%)') return true; } return false; };
  const all = [...document.body.querySelectorAll('*')].filter(el => !['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'BR'].includes(el.tagName) && !el.closest('svg svg, svg *')).slice(0, 6000);
  const shown = all.filter(visible).filter(el => !srOnly(el));
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' ').replace(/\s+/g, ' ').trim();
  const INTERACTIVE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem],[role=option],[role=combobox],[tabindex]:not([tabindex^="-"])';
  const controls = shown.filter(el => el.matches(INTERACTIVE));
  const disabled = el => el.matches(':disabled,[aria-disabled=true]') || !!el.closest('[inert]');

  // Page setup
  if (!document.documentElement.lang) report('fail', 'page-lang', null, 'html has no lang attribute');
  if (!document.title.trim()) report('fail', 'page-title', null, 'document has no title');
  const viewport = document.querySelector('meta[name=viewport]')?.content || '';
  if (!viewport) report('fail', 'viewport-meta', null, 'no viewport meta tag; phones will render a zoomed-out desktop page');
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\b/.test(viewport)) report('fail', 'zoom-blocked', null, viewport);

  // Horizontal overflow, attributed to the innermost elements that cause it
  const scroller = document.scrollingElement;
  if (scroller.scrollWidth > vw + 1) {
    const contained = el => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (css(n).overflowX !== 'visible') return true; return false; };
    const wide = shown.filter(el => box(el).right + scrollX > vw + 1 && css(el).position !== 'fixed' && !contained(el));
    const causes = wide.filter(el => ![...el.children].some(child => wide.includes(child)));
    report('fail', 'page-overflow', causes[0] || null, `page is ${scroller.scrollWidth}px wide in a ${vw}px viewport`);
    for (const el of causes.slice(1, 5)) report('fail', 'page-overflow', el, `extends to ${Math.round(box(el).right)}px`);
  }

  // Color: let the browser resolve any color syntax through a canvas pixel
  const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const parsed = new Map();
  const rgba = value => {
    if (!parsed.has(value)) {
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      parsed.set(value, [r, g, b, a / 255]);
    }
    return parsed.get(value);
  };
  const over = (top, under) => { const a = top[3] + under[3] * (1 - top[3]); return a ? [0, 1, 2].map(i => (top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a).concat(a) : [0, 0, 0, 0]; };
  const luminance = c => { const [r, g, b] = c.slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const backdrop = el => {
    let color = [0, 0, 0, 0];
    for (let node = el; node; node = node.parentElement) {
      const s = css(node);
      if (s.backgroundImage !== 'none') return null;
      color = over(color, rgba(s.backgroundColor));
      if (color[3] >= 0.999) return color;
      if (s.position === 'fixed' || s.position === 'absolute') { if (node.parentElement !== document.body && node !== document.body) return null; }
    }
    return over(color, rgba(css(document.documentElement).colorScheme.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches ? '#121212' : '#fff'));
  };
  let unmeasured = 0;
  const georgian = /[\u10A0-\u10FF\u1C90-\u1CBF]/;
  for (const el of shown) {
    const own = ownText(el), field = el.matches('input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file]),textarea,select');
    if (!own && !field) continue;
    const s = css(el), size = parseFloat(s.fontSize);
    if (own.length > 1 && size < 12) report('check', 'tiny-text', el, `${size}px`);
    if (field && size < 16 && vw < 768) report('check', 'input-zoom', el, `${size}px field text makes iOS Safari zoom on focus; use 16px on touch layouts`);
    if (georgian.test(own)) {
      if (!(el.closest('[lang]')?.lang || '').startsWith('ka')) report('fail', 'script-lang', el, 'Georgian text is not inside lang="ka"');
      if (parseFloat(s.letterSpacing) < 0) report('check', 'georgian-tracking', el, `letter-spacing ${s.letterSpacing} closes up Georgian letters`);
      if (s.textTransform === 'uppercase') report('check', 'georgian-uppercase', el, 'uppercase turns Mkhedruli into Mtavruli, which many fonts lack');
      if (s.fontStyle !== 'normal') report('check', 'georgian-italic', el, 'Georgian has no italic; the browser is slanting it');
    }
    if (disabled(el)) continue;
    const under = backdrop(el);
    if (!under) { unmeasured += 1; continue; }
    let opacity = 1;
    for (let n = el; n; n = n.parentElement) opacity *= parseFloat(css(n).opacity);
    const ink = rgba(s.color).slice(); ink[3] *= opacity;
    const value = ratio(over(ink, under), under), large = size >= 24 || (size >= 18.66 && parseInt(s.fontWeight, 10) >= 700), need = large ? 3 : 4.5;
    if (value < need - 0.005) report('fail', 'contrast', el, `${value.toFixed(2)}:1, needs ${need}:1`);
  }

  // Clipped and truncated text
  for (const el of shown) {
    if (!text(el) || el.matches('input,textarea,select,html,body')) continue;
    const s = css(el);
    const clipsX = /hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1;
    const clipsY = /hidden|clip/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 3;
    if (!clipsX && !clipsY) continue;
    if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) report('check', 'truncated', el, 'text is cut with an ellipsis; confirm the full value is reachable');
    else if (ownText(el) || [...el.children].some(c => ownText(c))) report('fail', 'clipped-text', el, `content ${el.scrollWidth}x${el.scrollHeight}px in a ${el.clientWidth}x${el.clientHeight}px box`);
  }

  // Names, labels, semantics
  const nameOf = el => {
    const by = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean).map(id => document.getElementById(id)).filter(Boolean).map(text).join(' ');
    if (by.trim()) return by.trim();
    if (el.getAttribute('aria-label')?.trim()) return el.getAttribute('aria-label').trim();
    if (el.labels?.length) { const l = [...el.labels].map(text).join(' ').trim(); if (l) return l; }
    if (el.matches('input[type=submit],input[type=reset]')) return el.value || 'Submit';
    if (el.matches('input[type=button]')) return el.value;
    if (el.matches('input[type=image]')) return el.alt;
    const collect = node => [...node.childNodes].map(n => n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' ? '' : n.matches('img') ? n.alt : n.getAttribute('aria-label') || (n.matches('svg') ? n.querySelector('title')?.textContent || '' : collect(n))).join(' ');
    return (el.matches('input,select,textarea') ? '' : collect(el).trim()) || el.title?.trim() || '';
  };
  for (const el of controls) {
    const name = nameOf(el), field = el.matches('input,select,textarea');
    if (!name) {
      if (field && el.placeholder) report('fail', 'placeholder-label', el, `only a placeholder names this field: "${el.placeholder}"`);
      else report('fail', 'no-name', el, 'control has no accessible name');
    }
    if (el.tabIndex > 0) report('fail', 'positive-tabindex', el, `tabindex=${el.tabIndex} breaks focus order`);
    if (el.closest('[aria-hidden=true]')) report('fail', 'hidden-focusable', el, 'focusable inside aria-hidden');
    const outer = el.parentElement?.closest('a[href],button,[role=button]');
    if (outer) report('fail', 'nested-control', el, `inside ${describe(outer)}`);
  }
  for (const el of shown) {
    if (el.tagName === 'IMG') {
      if (!el.hasAttribute('alt')) report('fail', 'img-alt', el, el.currentSrc.split('/').pop().slice(0, 60));
      if (el.complete && !el.naturalWidth) report('fail', 'broken-image', el, el.currentSrc.slice(-80));
    }
    const parent = el.parentElement;
    if (css(el).cursor === 'pointer' && parent && css(parent).cursor !== 'pointer' && !el.matches(`${INTERACTIVE},label,option`) && !el.closest(INTERACTIVE) && !el.querySelector(INTERACTIVE)) report('fail', 'fake-control', el, 'looks clickable but is not a button or link, so the keyboard cannot reach it');
  }
  const headings = shown.filter(el => /^H[1-6]$/.test(el.tagName));
  const h1 = headings.filter(el => el.tagName === 'H1').length;
  if (h1 !== 1) report('check', 'h1-count', null, `${h1} visible h1 elements`);
  headings.reduce((previous, el) => { const level = Number(el.tagName[1]); if (previous && level > previous + 1) report('check', 'heading-skip', el, `h${previous} is followed by h${level}`); return level; }, 0);
  const ids = new Map();
  for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) || 0) + 1);
  for (const [id, count] of ids) if (count > 1) report('fail', 'duplicate-id', document.getElementById(id), `${count} elements share this id`);
  if (!document.querySelector('main,[role=main]')) report('check', 'no-main', null, 'no main landmark');

  // Pointer targets: WCAG 2.2 SC 2.5.8, including the spacing and inline exceptions
  const inline = el => css(el).display === 'inline' && !!el.parentElement && ownText(el.parentElement).length > 0;
  const targets = controls.filter(el => !disabled(el) && !inline(el)).map(el => {
    const label = el.matches('input[type=checkbox],input[type=radio]') && el.labels?.[0];
    const own = box(el), extra = label ? box(label) : own;
    return { el, left: Math.min(own.left, extra.left), right: Math.max(own.right, extra.right), top: Math.min(own.top, extra.top), bottom: Math.max(own.bottom, extra.bottom) };
  });
  const small = t => t.right - t.left < 23.5 || t.bottom - t.top < 23.5;
  for (const t of targets.filter(small)) {
    const cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2;
    const crowd = targets.find(o => {
      if (o === t || o.el.contains(t.el) || t.el.contains(o.el)) return false;
      if (small(o)) return Math.hypot((o.left + o.right) / 2 - cx, (o.top + o.bottom) / 2 - cy) < 24;
      return Math.hypot(Math.max(o.left - cx, 0, cx - o.right), Math.max(o.top - cy, 0, cy - o.bottom)) < 12;
    });
    if (crowd) report('fail', 'target-size', t.el, `${Math.round(t.right - t.left)}x${Math.round(t.bottom - t.top)}px and too close to ${describe(crowd.el)}`);
  }
  for (const el of controls) {
    const r = box(el), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (disabled(el) || x < 0 || y < 0 || x >= vw || y >= vh) continue;
    const top = document.elementFromPoint(x, y);
    if (top && !el.contains(top) && !top.contains(el) && ![...(el.labels || [])].some(l => l.contains(top))) report('fail', 'covered-control', el, `covered by ${describe(top)}`);
  }
  const pinned = shown.filter(el => /fixed|sticky/.test(css(el).position) && box(el).width > vw * 0.6 && box(el).top < vh && box(el).bottom > 0).reduce((sum, el) => sum + Math.min(box(el).height, vh), 0);
  if (pinned > vh * 0.3) report('check', 'pinned-area', null, `fixed or sticky bars cover ${Math.round(pinned / vh * 100)}% of the viewport height`);

  // Reading measure
  for (const el of shown.filter(el => el.matches('p,li,dd,blockquote') && text(el).length > 180 && !el.querySelector('p,ul,ol,table'))) {
    const line = parseFloat(css(el).lineHeight) || parseFloat(css(el).fontSize) * 1.2;
    const s = css(el), lines = Math.round((box(el).height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / line), chars = text(el).length / Math.max(1, lines - 0.4);
    if (lines > 1 && chars > 90) report('check', 'long-measure', el, `about ${Math.round(chars)} characters per line`);
    if (lines > 3 && s.textAlign === 'center') report('check', 'centered-prose', el, `${lines} centered lines`);
  }

  // Near misses: values that look intended to match but do not
  const near = d => d > 0.6 && d <= 3;
  for (const parent of shown) {
    const kids = [...parent.children].filter(c => shown.includes(c) && !/absolute|fixed/.test(css(c).position) && css(c).display !== 'inline');
    if (kids.length < 2 || kids.length > 40) continue;
    for (let i = 1; i < kids.length; i += 1) {
      const a = box(kids[i - 1]), b = box(kids[i]);
      if (b.top >= a.bottom - 1 && near(Math.abs(a.left - b.left)) && css(parent).textAlign !== 'center') { report('check', 'near-miss-edge', kids[i], `left edge is ${Math.abs(a.left - b.left).toFixed(1)}px off its neighbor above`); break; }
      const sameRow = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;
      if (sameRow && kids[i].matches('button,input,select,a') && kids[i - 1].matches('button,input,select,a') && near(Math.abs(a.height - b.height))) { report('check', 'near-miss-height', kids[i], `height ${b.height.toFixed(1)}px beside ${a.height.toFixed(1)}px`); break; }
    }
  }
  return { url: location.href, viewport: `${vw}x${vh}`, elements: all.length, controls: controls.length, unmeasuredContrast: unmeasured, totals, findings };
})()
