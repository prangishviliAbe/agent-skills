#!/usr/bin/env node
// Exercise an interaction in a real browser: list what animates, interrupt it, and repeat under reduced motion.
// Usage: node motion-check.mjs <url-or-html-file> [--trigger "selector"] [--dismiss "selector"|Escape]
//        [--cpu 4] [--width 1280] [--json]
// Without --trigger it reports only what moves on load.
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { launch, sleep, toUrl } from './browser.mjs';

const USAGE = 'Usage: node motion-check.mjs <url-or-html-file> [--trigger "selector"] [--dismiss "selector"|Escape] [--cpu 4] [--width 1280] [--json]';

// Records every animation that starts and every frame interval until stop() is called.
const RECORDER = `(() => {
  if (window.__motion) return;
  const known = new WeakSet(), log = { animations: [], frames: [], shifts: 0, scripted: {}, resized: 0 };
  let last = 0, on = false, height = 0;
  const label = el => el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : '') : '?';
  const look = now => {
    if (!on) return;
    if (last) log.frames.push(now - last);
    last = now;
    const tall = document.documentElement.scrollHeight + document.body.getBoundingClientRect().height;
    if (height && tall !== height) log.resized += 1;
    height = tall;
    for (const a of document.getAnimations()) {
      if (known.has(a) || !a.effect) continue;
      known.add(a);
      const t = a.effect.getComputedTiming(), keys = a.effect.getKeyframes();
      const properties = [...new Set(keys.flatMap(k => Object.keys(k)))].filter(k => !['offset', 'computedOffset', 'easing', 'composite'].includes(k));
      log.animations.push({ kind: a.constructor.name, target: label(a.effect.target) + (a.effect.pseudoElement || ''), properties, duration: Math.round(Number(t.duration)) || 0, delay: Math.round(t.delay), easing: t.easing !== 'linear' ? t.easing : keys[0]?.easing || 'linear', endless: t.iterations === Infinity, moves: keys.length > 1 && properties.some(p => /^(transform|translate|scale|rotate|top|left|right|bottom|width|height|inset|margin|offset)/.test(p) && new Set(keys.map(k => k[p])).size > 1), scroll: !!a.timeline && a.timeline !== document.timeline });
    }
    requestAnimationFrame(look);
  };
  new PerformanceObserver(list => { for (const e of list.getEntries()) if (on) log.shifts += e.value; }).observe({ type: 'layout-shift', buffered: false });
  new MutationObserver(list => { if (on) for (const m of list) { const k = label(m.target); log.scripted[k] = (log.scripted[k] || 0) + 1; } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] });
  window.__motion = { start() { log.animations = []; log.frames = []; log.shifts = 0; log.scripted = {}; log.resized = 0; height = 0; last = 0; if (!on) { on = true; requestAnimationFrame(look); } }, stop() { on = false; return JSON.parse(JSON.stringify(log)); },
    async settled(limit) { const end = performance.now() + limit; for (;;) { await new Promise(r => setTimeout(r, 60)); const busy = document.getAnimations().some(a => a.playState === 'running' && a.timeline === document.timeline && a.effect?.getComputedTiming().iterations !== Infinity); if (!busy || performance.now() > end) return !busy; } } };
})()`;

const CHEAP = /^(transform|translate|scale|rotate|opacity|filter|backdropFilter|clipPath|color|backgroundColor|borderColor|border\w+Color|outline\w*|fill|stroke|textDecorationColor|boxShadow|visibility|display|overlay|contentVisibility|offsetDistance)$/;

export function judge(log, { reduced = false, phase = 'open' } = {}) {
  const notes = [], seen = new Set();
  const note = text => { if (!seen.has(text)) { seen.add(text); notes.push(text); } };
  for (const a of log.animations) {
    if (a.scroll) continue;
    if (reduced) { if (a.moves && a.duration > 20) note(`${a.target} still moves (${a.properties.filter(p => !/opacity|color/i.test(p)).join(', ')}) with reduced motion on`); continue; }
    const costly = a.properties.filter(p => !CHEAP.test(p));
    if (a.endless) note(`${a.target} animates forever; keep only for real progress or live status`);
    if (a.duration > 400 && !a.endless) note(`${a.target} takes ${a.duration}ms; interface motion reads as slow past about 400ms`);
    if (a.delay > 150) note(`${a.target} waits ${a.delay}ms before moving`);
    if (costly.length) note(`${a.target} animates ${costly.join(', ')}, which runs layout every frame`);
    if (a.moves && a.duration > 80 && a.easing === 'linear' && !a.endless) note(`${a.target} moves with linear easing`);
    if (a.moves && phase !== 'close' && /^(ease-in|cubic-bezier\(0\.4, 0, 1, 1\))$/.test(a.easing)) note(`${a.target} enters with ease-in, which feels like lag`);
  }
  if (!reduced && log.animations.filter(a => a.moves && !a.endless).length > 12) note(`${log.animations.length} animations start together; move one container instead`);
  if (log.resized > 4 && phase !== 'load' && !log.animations.some(a => a.properties.some(p => !CHEAP.test(p)))) note(`the page changes height over ${log.resized} frames${reduced ? ' with reduced motion on' : ''}; something is resizing that the browser does not list, such as ::details-content or a script`);
  if (!reduced && log.shifts > 0.05) note(`layout shifted by ${log.shifts.toFixed(2)} during the motion`);
  return notes;
}

async function exercise(browser, url, { trigger, dismiss, cpu, width, reducedMotion = false }) {
  const page = await browser.newPage({ width, height: 900, reducedMotion });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { ${RECORDER}; window.__motion.start(); }, { once: true })` });
  await page.goto(url, { settle: 700 });
  await page.evaluate(RECORDER);
  const result = { load: await page.evaluate('window.__motion.stop()') };
  if (trigger) {
    if (cpu > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const act = async selector => {
      if (selector === 'Escape') { await page.press('Escape'); return; }
      const point = await page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
      if (!point) throw new Error(`Nothing matches ${selector}`);
      await page.click(...point);
    };
    const settle = () => page.evaluate('window.__motion.settled(4000)');
    // What is on screen, leaving out anything that loops forever and so never looks the same twice.
    const look = async () => { await sleep(350); return page.evaluate(`(loops => [...document.querySelectorAll('body *')].filter(el => !loops.some(loop => loop?.contains(el)) && el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })).map(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return [el.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), Number(s.opacity).toFixed(2)].join(); }).join('|'))(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime === Infinity).map(a => a.effect.target))`); };
    const away = dismiss || trigger;
    await page.evaluate('window.__motion.start()'); await act(trigger); await sleep(50); result.settled = await settle();
    result.open = await page.evaluate('window.__motion.stop()');
    const opened = await look();
    await page.evaluate('window.__motion.start()'); await act(away); await sleep(50); await settle();
    result.close = await page.evaluate('window.__motion.stop()');
    const closed = await look();
    result.toggles = opened !== closed;
    if (result.toggles) {
      // Reverse partway through closing. A stale timer or completion callback shows up as a different end state.
      const partway = Math.max(30, Math.min(200, Math.max(0, ...result.close.animations.filter(a => !a.endless).map(a => a.duration)) * 0.4));
      await act(trigger); await settle(); await sleep(100);
      await act(away); await sleep(partway); await act(trigger); await settle(); await sleep(400);
      result.reopenHolds = (await look()) === opened;
      await act(away); await settle(); await sleep(400);
      result.closeHolds = (await look()) === closed;
    }
  }
  result.problems = page.problems;
  await page.close();
  return result;
}

export async function motionCheck(target, options = {}) {
  const url = toUrl(target), settings = { cpu: 1, width: 1280, ...options }, browser = await launch();
  try {
    return { url, normal: await exercise(browser, url, settings), reduced: await exercise(browser, url, { ...settings, cpu: 1, reducedMotion: true }) };
  } finally { await browser.close(); }
}

function print(report, options) {
  const { normal, reduced } = report;
  const list = (title, log) => {
    console.log(`\n${title}`);
    const animations = log.animations.filter(a => !a.scroll);
    if (!animations.length) console.log('  nothing the browser tracks as an animation');
    const rows = Map.groupBy(animations, a => `${a.target}|${a.duration}|${a.delay}|${a.easing}`);
    for (const group of [...rows.values()].slice(0, 14)) { const a = group[0]; console.log(`  ${a.target}  ${[...new Set(group.flatMap(g => g.properties))].join(', ')}  ${a.duration}ms${a.delay ? ` after ${a.delay}ms` : ''}  ${a.easing}${a.endless ? '  endless' : ''}`); }
    if (rows.size > 14) console.log(`  and ${rows.size - 14} more`);
    const scripted = Object.entries(log.scripted).filter(([, n]) => n > 5);
    if (scripted.length) console.log(`  driven by script: ${scripted.slice(0, 4).map(([k, n]) => `${k} (${n} style writes)`).join(', ')}`);
    const slow = log.frames.filter(f => f > 34).length;
    if (log.frames.length > 3) console.log(`  frames: ${log.frames.length}, longest ${Math.round(Math.max(...log.frames))}ms, ${slow} over 34ms`);
  };
  list('ON LOAD', normal.load);
  if (normal.open) { list('OPEN', normal.open); list('CLOSE', normal.close); }
  const notes = [...judge(normal.load, { phase: 'load' }), ...(normal.open ? [...judge(normal.open), ...judge(normal.close, { phase: 'close' })] : [])];
  if (normal.open) {
    const longest = log => Math.max(0, ...log.animations.filter(a => !a.endless).map(a => a.duration));
    if (longest(normal.close) > longest(normal.open)) notes.push(`closing (${longest(normal.close)}ms) is slower than opening (${longest(normal.open)}ms)`);
    if (!normal.toggles) notes.push('the page looks the same open and closed, so interruption was not tested; check --trigger and --dismiss');
    if (normal.reopenHolds === false) notes.push('INTERRUPTION BUG: reopening while it closes does not end open');
    if (normal.closeHolds === false) notes.push('INTERRUPTION BUG: after rapid toggling it does not end closed');
    if (reduced.reopenHolds === false || reduced.closeHolds === false) notes.push('INTERRUPTION BUG with reduced motion on; look for code waiting on transitionend');
  }
  notes.push(...judge(reduced.load, { reduced: true, phase: 'load' }), ...(reduced.open ? judge(reduced.open, { reduced: true }) : []));
  console.log(`\nNOTES (${new Set(notes).size})`);
  for (const n of new Set(notes)) console.log(`  ${n}`);
  if (normal.reopenHolds && normal.closeHolds) console.log('  interruption: reversed partway, ended in the right state both ways');
  if (normal.problems.length) console.log(`\nPAGE ERRORS\n${[...new Set(normal.problems)].slice(0, 6).map(p => `  ${p}`).join('\n')}`);
  console.log(`\nHeadless timing${options.cpu > 1 ? ` with ${options.cpu}x CPU slowdown` : ''} is indicative. Judge the feel in a visible browser on a mid-range device.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), options = {};
    let target = null, json = false;
    for (let i = 0; i < argv.length; i += 1) {
      if (argv[i] === '--json') json = true;
      else if (['--trigger', '--dismiss', '--cpu', '--width'].includes(argv[i])) { const key = argv[i].slice(2), value = argv[i += 1]; if (!value) throw new Error(`--${key} needs a value`); options[key] = key === 'cpu' || key === 'width' ? Number(value) : value; }
      else if (argv[i].startsWith('--') || target) throw new Error(`Unexpected argument ${argv[i]}`);
      else target = argv[i];
    }
    if (!target) throw new Error('No page given');
    if (options.cpu !== undefined && !(options.cpu >= 1 && options.cpu <= 20)) throw new Error('--cpu takes 1 to 20');
    const report = await motionCheck(target, options);
    if (json) console.log(JSON.stringify(report, null, 2)); else print(report, options);
  } catch (error) { console.error(`motion-check: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
