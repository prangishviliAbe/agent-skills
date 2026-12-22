#!/usr/bin/env node
// Measure what a rendered page actually uses: fonts, sizes, colors, radii, shadows, spacing, repetition.
// Also saves squint (blurred) and grayscale screenshots for the hierarchy tests.
// Usage: node design-census.mjs <url-or-html-file> [--width 1280] [--out dir] [--dark] [--json]
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, sleep, toUrl } from './browser.mjs';

const USAGE = 'Usage: node design-census.mjs <url-or-html-file> [--width 1280] [--out dir] [--dark] [--json]';

/* c8 ignore start: runs inside the page */
const collect = () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const hex = value => {
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a < 26 ? null : '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const add = (map, key, n = 1) => { if (key !== null && key !== undefined && key !== '') map[key] = (map[key] || 0) + n; };
  const out = { sizes: {}, weights: {}, families: {}, inks: {}, fills: {}, borders: {}, radii: {}, shadows: {}, spacing: {}, tracking: {} };
  const flags = { gradientText: [], gradients: [], backdropBlur: [], bigBlur: [], accentStripes: [], pills: [], trackedCaps: [], loops: [], hiddenUntilScroll: [], centeredChars: 0, chars: 0 };
  const label = el => `${el.tagName.toLowerCase()}${el.classList[0] ? `.${el.classList[0]}` : ''}${el.textContent.trim() ? ` "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}"` : ''}`;
  const elements = [document.body, ...document.body.querySelectorAll('*')].filter(el => !el.closest('svg *') && !['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(el.tagName)).slice(0, 6000);
  for (const el of elements) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || !r.width || !r.height) continue;
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join('').length;
    if (own) {
      add(out.sizes, `${Math.round(parseFloat(s.fontSize) * 10) / 10}px`, own); add(out.weights, s.fontWeight, own);
      add(out.families, s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), own); add(out.inks, hex(s.color), own);
      if (s.letterSpacing !== 'normal' && parseFloat(s.letterSpacing)) add(out.tracking, `${(parseFloat(s.letterSpacing) / parseFloat(s.fontSize)).toFixed(3)}em`);
      flags.chars += own;
      if (s.textAlign === 'center' && !el.closest('button,a,th,td,label')) flags.centeredChars += own;
      if (s.textTransform === 'uppercase' && parseFloat(s.letterSpacing) > 0.3 && parseFloat(s.fontSize) <= 14) flags.trackedCaps.push(label(el));
    }
    const area = Math.round(r.width * r.height);
    add(out.fills, hex(s.backgroundColor), area);
    if (parseFloat(s.borderTopWidth) && s.borderTopStyle !== 'none') add(out.borders, hex(s.borderTopColor));
    if (r.width > 24 && r.height > 16 && parseFloat(s.borderTopLeftRadius) && (hex(s.backgroundColor) || parseFloat(s.borderTopWidth) || s.boxShadow !== 'none' || el.tagName === 'IMG')) add(out.radii, s.borderTopLeftRadius);
    if (s.boxShadow !== 'none') add(out.shadows, s.boxShadow);
    for (const p of ['paddingTop', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) { const v = parseFloat(s[p]); if (v > 0 && v < 400 && !(p.startsWith('margin') && s.marginLeft === s.marginRight && p === 'marginLeft')) add(out.spacing, `${Math.round(v * 10) / 10}`); }
    if (/gradient/.test(s.backgroundImage)) (s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text' ? flags.gradientText : flags.gradients).push(label(el));
    if (/blur/.test(s.backdropFilter || '')) flags.backdropBlur.push(label(el));
    if (/blur\((\d+)/.test(s.filter) && Number(RegExp.$1) >= 20) flags.bigBlur.push(label(el));
    const sides = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].map(parseFloat), thick = sides.filter(w => w >= 3);
    if (thick.length === 1 && r.height > 40 && r.width > 80) flags.accentStripes.push(label(el));
    if (own && own < 30 && parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 1 && r.height < 40 && r.width > r.height * 1.4 && !el.closest('button,a,input,[role=button]') && (hex(s.backgroundColor) || parseFloat(s.borderTopWidth))) flags.pills.push(label(el));
    if (parseFloat(s.opacity) === 0 && r.top > innerHeight * 0.8 && r.height > 40) flags.hiddenUntilScroll.push(label(el));
  }
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().iterations === Infinity && animation.effect.target) flags.loops.push(label(animation.effect.target));
  }
  // Repetition: three or more siblings with the same shape, and whether they are the icon-title-text card
  const shape = (el, depth = 0) => depth > 3 ? '' : `${el.tagName}(${[...el.children].map(c => shape(c, depth + 1)).join(',')})`;
  const groups = [];
  for (const parent of elements) {
    const counts = {};
    for (const child of parent.children) if (child.children.length > 1 && child.getBoundingClientRect().height > 60) (counts[shape(child)] ||= []).push(child);
    for (const kids of Object.values(counts)) {
      if (kids.length < 3) continue;
      const first = kids[0], widths = kids.map(k => Math.round(k.getBoundingClientRect().width));
      const iconCard = !!first.querySelector('svg,img,i,[class*=icon]') && !!first.querySelector('h2,h3,h4,h5,strong') && !!first.querySelector('p') && first.textContent.trim().length < 260 && !first.closest('nav,table,ul[role=listbox]');
      groups.push({ count: kids.length, equalWidth: new Set(widths).size === 1, iconCard, example: label(first) });
    }
  }
  const sections = [...document.querySelectorAll('main > *, body > section, main section')].filter(el => el.getBoundingClientRect().height > 120);
  const rhythm = sections.map(el => { const s = getComputedStyle(el); return `${Math.round(parseFloat(s.paddingTop))}/${Math.round(parseFloat(s.paddingBottom))}`; });
  return { ...out, flags, groups, sections: { count: sections.length, paddings: rhythm }, title: document.title };
};
/* c8 ignore stop */

export function toOklch(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}

const ranked = map => Object.entries(map).sort((a, b) => b[1] - a[1]);

// Turn raw counts into observations. Thresholds are prompts for judgment, not rules.
export function interpret(data) {
  const notes = [];
  const note = (topic, message) => notes.push({ topic, message });
  const sizes = ranked(data.sizes), weights = ranked(data.weights), radii = ranked(data.radii), shadows = ranked(data.shadows);
  if (sizes.length > 8) note('type', `${sizes.length} font sizes; a decided scale usually needs 5 to 8. Merge the neighbors.`);
  const px = sizes.map(([s]) => parseFloat(s)).sort((a, b) => a - b);
  const close = px.filter((v, i) => i && v / px[i - 1] < 1.1).length;
  if (close > 1) note('type', `${close} pairs of sizes are within 10% of each other and read as mistakes, not levels.`);
  if (px.length && px.at(-1) / (parseFloat(sizes[0][0]) || 16) < 1.6) note('type', 'The largest text is under 1.6 times the body size, so the page has no clear entry point.');
  if (weights.length > 4) note('type', `${weights.length} font weights in use; two or three carry a hierarchy.`);
  if (Object.keys(data.families).length > 3) note('type', `${Object.keys(data.families).length} font families: ${Object.keys(data.families).join(', ')}.`);
  const drawn = Object.values(data.renderedFonts || {}).flatMap(f => Object.keys(f)).join('|').toLowerCase();
  for (const family of Object.keys(data.families)) {
    if (drawn && !/^(system-ui|ui-|-apple|sans-serif|serif|monospace|inherit)/i.test(family) && !drawn.includes(family.toLowerCase())) note('type', `"${family}" is declared but drew no text; the page renders in a fallback. Load the font or fix the stack.`);
  }
  const georgian = Object.keys(data.renderedFonts?.georgian || {});
  if (georgian.length > 1) note('type', `Georgian text is drawn with ${georgian.join(' and ')}; one family should cover it.`);
  if (data.flags.chars && data.flags.centeredChars / data.flags.chars > 0.35) note('layout', `${Math.round(100 * data.flags.centeredChars / data.flags.chars)}% of the text is centered.`);
  const spacing = ranked(data.spacing), total = spacing.reduce((n, [, c]) => n + c, 0), off = spacing.filter(([v]) => Number(v) % 4 !== 0 && Number(v) > 2).reduce((n, [, c]) => n + c, 0);
  if (total > 20 && spacing.length > 14) note('spacing', `${spacing.length} distinct spacing values; a scale has 8 to 10.`);
  if (total > 20 && off / total > 0.25) note('spacing', `${Math.round(100 * off / total)}% of spacing values sit off a 4px grid.`);
  if (radii.length > 4) note('surface', `${radii.length} corner radii: ${radii.slice(0, 6).map(([r]) => r).join(', ')}.`);
  if (radii.length === 1 && radii[0][1] > 12) note('surface', `One radius (${radii[0][0]}) on ${radii[0][1]} boxes regardless of size.`);
  if (shadows.length && shadows.reduce((n, [, c]) => n + c, 0) > 10) note('surface', `${shadows.reduce((n, [, c]) => n + c, 0)} elements cast shadows; keep shadow for things that float.`);
  const vivid = [...ranked(data.fills), ...ranked(data.inks)].map(([hex]) => ({ hex, ...toOklch(hex) })).filter(c => c.c > 0.08);
  const hues = [];
  for (const color of vivid) if (!hues.some(h => Math.min(Math.abs(h.h - color.h), 360 - Math.abs(h.h - color.h)) < 25)) hues.push(color);
  if (hues.length > 4) note('color', `${hues.length} separate saturated hues: ${hues.slice(0, 7).map(h => h.hex).join(', ')}.`);
  const violet = vivid.filter(c => c.h > 272 && c.h < 325);
  if (violet.length) note('color', `Violet range in use (${[...new Set(violet.map(v => v.hex))].slice(0, 4).join(', ')}). Keep it only if it is the approved brand color.`);
  const neutrals = ranked(data.inks).map(([hex]) => ({ hex, ...toOklch(hex) })).filter(c => c.c < 0.04);
  if (neutrals.length > 6) note('color', `${neutrals.length} near-neutral text colors; three roles (text, muted, disabled) are enough.`);
  const cards = data.groups.filter(g => g.iconCard && g.equalWidth);
  for (const g of cards) note('structure', `${g.count} identical icon, title, and text cards, starting with ${g.example}.`);
  const pads = data.sections.paddings;
  if (pads.length > 4 && new Set(pads).size === 1 && pads[0] !== '0/0') note('structure', `All ${pads.length} sections have the same padding (${pads[0]}); nothing marks importance.`);
  const f = data.flags;
  for (const [key, topic, message] of [
    ['gradientText', 'surface', 'gradient text'], ['backdropBlur', 'surface', 'backdrop blur'], ['bigBlur', 'surface', 'large blur, usually a background blob'],
    ['accentStripes', 'surface', 'one-edge accent stripe'], ['pills', 'component', 'pill badge outside a control'], ['trackedCaps', 'type', 'small uppercase tracked label'],
    ['loops', 'motion', 'endless animation'], ['hiddenUntilScroll', 'motion', 'invisible until scrolled to'],
  ]) if (f[key].length > (key === 'pills' ? 2 : key === 'trackedCaps' ? 2 : 0)) note(topic, `${f[key].length} x ${message}: ${f[key].slice(0, 3).join('; ')}`);
  if (f.gradients.length > 2) note('surface', `${f.gradients.length} gradient fills: ${f.gradients.slice(0, 3).join('; ')}`);
  return notes;
}

// Ask the browser which font files really drew the glyphs, split by script.
async function renderedFonts(page) {
  await page.send('DOM.enable'); await page.send('CSS.enable');
  await page.evaluate(`(() => { let n = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode() && n < 300) { const el = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !el?.checkVisibility?.() || el.closest('script,style')) continue;
      if (!el.hasAttribute('data-census')) { el.setAttribute('data-census', /[\\u10A0-\\u10FF\\u1C90-\\u1CBF]/.test(w.currentNode.data) ? 'georgian' : /[\\u0400-\\u04FF]/.test(w.currentNode.data) ? 'cyrillic' : 'latin'); n += 1; } } })()`);
  const { root } = await page.send('DOM.getDocument', { depth: 0 });
  const fonts = {};
  for (const script of ['latin', 'georgian', 'cyrillic']) {
    const { nodeIds } = await page.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-census=${script}]` });
    for (const nodeId of nodeIds) {
      const { fonts: used } = await page.send('CSS.getPlatformFontsForNode', { nodeId });
      for (const font of used) { fonts[script] ||= {}; const key = `${font.familyName}${font.isCustomFont ? '' : ' (system)'}`; fonts[script][key] = (fonts[script][key] || 0) + font.glyphCount; }
    }
  }
  await page.evaluate(`document.querySelectorAll('[data-census]').forEach(el => el.removeAttribute('data-census'))`);
  return fonts;
}

export async function census(target, { width = 1280, out = null, dark = false } = {}) {
  const browser = await launch();
  try {
    const page = await browser.newPage({ width, height: 900, dark });
    await page.goto(toUrl(target));
    const data = await page.evaluate(`(${collect})()`);
    data.renderedFonts = await renderedFonts(page);
    data.shots = [];
    if (out) {
      mkdirSync(resolve(out), { recursive: true });
      for (const [name, filter] of [['normal', ''], ['squint', 'blur(8px)'], ['grayscale', 'grayscale(1)']]) {
        await page.evaluate(`document.documentElement.style.filter = ${JSON.stringify(filter)}`);
        await sleep(100);
        const file = join(resolve(out), `${name}.png`);
        writeFileSync(file, await page.screenshot({ fullPage: name === 'normal' }));
        data.shots.push(file);
      }
    }
    data.notes = interpret(data);
    return data;
  } finally { await browser.close(); }
}

function print(data) {
  const top = (map, n = 8) => { const list = ranked(map), sum = list.reduce((t, [, c]) => t + c, 0) || 1; return list.slice(0, n).map(([k, c]) => `${k} ${Math.round(100 * c / sum)}%`).join(', ') + (list.length > n ? `, and ${list.length - n} more` : '') || 'none'; };
  console.log(`CENSUS  ${data.title || 'untitled'}\n`);
  for (const [script, fonts] of Object.entries(data.renderedFonts)) console.log(`  drawn with (${script})`.padEnd(26) + top(fonts, 4));
  for (const [name, key] of [['declared families', 'families'], ['font sizes', 'sizes'], ['weights', 'weights'], ['text colors', 'inks'], ['fills by area', 'fills'], ['radii', 'radii'], ['spacing px', 'spacing']]) console.log(`  ${name}`.padEnd(26) + top(data[key], key === 'spacing' ? 12 : 8));
  console.log('  shadows'.padEnd(26) + (Object.keys(data.shadows).length ? `${Object.keys(data.shadows).length} kinds on ${Object.values(data.shadows).reduce((a, b) => a + b, 0)} elements` : 'none'));
  console.log(`\nOBSERVATIONS (${data.notes.length})`);
  for (const n of data.notes) console.log(`  ${n.topic.padEnd(10)} ${n.message}`);
  if (data.shots.length) console.log(`\nSCREENSHOTS\n${data.shots.map(s => `  ${s}`).join('\n')}`);
  console.log('\nThe census counts; it cannot see composition or judge meaning. Look at the squint and grayscale images yourself.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), options = {};
    let target = null, json = false;
    for (let i = 0; i < argv.length; i += 1) {
      if (argv[i] === '--json') json = true;
      else if (argv[i] === '--dark') options.dark = true;
      else if (argv[i] === '--width' || argv[i] === '--out') { const key = argv[i].slice(2), value = argv[i += 1]; if (!value) throw new Error(`--${key} needs a value`); options[key] = key === 'width' ? Number(value) : value; }
      else if (argv[i].startsWith('--') || target) throw new Error(`Unexpected argument ${argv[i]}`);
      else target = argv[i];
    }
    if (!target) throw new Error('No page given');
    if (options.width !== undefined && !(options.width >= 200 && options.width <= 4000)) throw new Error('--width must be from 200 to 4000');
    const data = await census(target, options);
    if (json) console.log(JSON.stringify(data, null, 2)); else print(data);
  } catch (error) { console.error(`design-census: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
