#!/usr/bin/env node
// Render a page at several widths, save screenshots, and report measured interface defects.
// Usage: node ui-check.mjs <url-or-html-file> [--widths 320,768,1280] [--out dir] [--dark]
//        [--keyboard] [--click "selector"] [--wait ms] [--json] [--strict]
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, sleep, toUrl } from './browser.mjs';

const probe = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ui-probe.js'), 'utf8');
const USAGE = 'Usage: node ui-check.mjs <url-or-html-file> [--widths 320,768,1280] [--out dir] [--dark] [--keyboard] [--click "selector"] [--wait ms] [--json] [--strict]';

export function parseArgs(argv) {
  const options = { target: null, widths: [320, 768, 1280], out: null, dark: false, keyboard: false, clicks: [], wait: 300, json: false, strict: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const value = () => { if (argv[i + 1] === undefined) throw new Error(`${arg} needs a value`); return argv[i += 1]; };
    if (arg === '--widths') {
      options.widths = value().split(',').map(Number);
      if (!options.widths.every(w => Number.isInteger(w) && w >= 200 && w <= 4000)) throw new Error('--widths takes whole numbers from 200 to 4000');
    } else if (arg === '--out') options.out = value();
    else if (arg === '--click') options.clicks.push(value());
    else if (arg === '--wait') options.wait = Math.min(30000, Math.max(0, Number(value()) || 0));
    else if (['--dark', '--keyboard', '--json', '--strict'].includes(arg)) options[arg.slice(2)] = true;
    else if (arg.startsWith('--')) throw new Error(`Unknown option ${arg}`);
    else if (options.target) throw new Error('Give one page at a time');
    else options.target = arg;
  }
  if (!options.target) throw new Error('No page given');
  return options;
}

// Merge the same defect seen at several widths into one line.
export function merge(runs) {
  const merged = new Map();
  for (const { width, result } of runs) {
    for (const finding of result.findings) {
      const key = `${finding.rule}|${finding.where}`;
      const entry = merged.get(key) || { ...finding, widths: [] };
      if (!entry.widths.includes(width)) entry.widths.push(width);
      merged.set(key, entry);
    }
  }
  return [...merged.values()].sort((a, b) => (a.level === b.level ? a.rule.localeCompare(b.rule) : a.level === 'fail' ? -1 : 1));
}

const FOCUS_STYLE = `(() => { const s = getComputedStyle(this_); return [s.outlineStyle === 'none' ? '' : s.outlineStyle + s.outlineWidth + s.outlineColor, s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join('|'); })()`;

// Walk the page with Tab and record order, visibility of focus, and traps.
async function keyboardWalk(page, limit = 60) {
  await page.evaluate(`(() => { window.__rest = new WeakMap(); document.activeElement?.blur?.(); scrollTo(0, 0);
    for (const this_ of document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')) window.__rest.set(this_, ${FOCUS_STYLE}); })()`);
  const stops = [];
  for (let i = 0; i < limit; i += 1) {
    await page.press('Tab');
    await sleep(60);
    const stop = await page.evaluate(`(() => { const this_ = document.activeElement; if (!this_ || this_ === document.body || this_ === document.documentElement) return null;
      window.__stops ||= []; const seen = window.__stops.indexOf(this_); if (seen >= 0) return { repeat: seen }; window.__stops.push(this_);
      const r = this_.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y);
      return { name: (this_.getAttribute('aria-label') || this_.labels?.[0]?.textContent || this_.textContent || this_.name || this_.tagName).replace(/\\s+/g, ' ').trim().slice(0, 40), tag: this_.tagName.toLowerCase(),
        visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
        obscured: !!top && !this_.contains(top) && !top.contains(this_), styled: window.__rest.get(this_) !== ${FOCUS_STYLE} }; })()`);
    if (!stop) break;
    if (stop.repeat !== undefined) { if (stop.repeat > 0) stops.push({ trap: true, name: `focus returned to stop ${stop.repeat + 1}` }); break; }
    stops.push(stop);
  }
  return stops;
}

export async function check(options) {
  const url = toUrl(options.target), browser = await launch();
  const runs = [], shots = [];
  let stops = null, problems = [];
  try {
    if (options.out) mkdirSync(resolve(options.out), { recursive: true });
    for (const width of options.widths) {
      const page = await browser.newPage({ width, height: width < 600 ? 740 : 900, dark: options.dark, touch: width < 768 });
      await page.goto(url, { settle: options.wait });
      for (const selector of options.clicks) {
        const point = await page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
        if (!point) throw new Error(`--click found nothing for ${selector} at ${width}px`);
        await page.click(...point);
        await sleep(Math.max(300, options.wait));
      }
      runs.push({ width, result: await page.evaluate(probe) });
      if (options.out) {
        const file = join(resolve(options.out), `${width}${options.dark ? '-dark' : ''}.png`);
        writeFileSync(file, await page.screenshot({ fullPage: true }));
        shots.push(file);
      }
      if (options.keyboard && width === Math.max(...options.widths)) stops = await keyboardWalk(page);
      problems.push(...page.problems);
      await page.close();
    }
  } finally { await browser.close(); }
  return { url, widths: options.widths, findings: merge(runs), unmeasuredContrast: Math.max(...runs.map(r => r.result.unmeasuredContrast)), problems: [...new Set(problems)], stops, shots };
}

function print(report) {
  for (const level of ['fail', 'check']) {
    const list = report.findings.filter(f => f.level === level);
    if (!list.length) continue;
    console.log(level === 'fail' ? '\nFAIL: measured defects' : '\nCHECK: look at these');
    for (const f of list) console.log(`  ${f.rule.padEnd(18)} ${f.where}\n${' '.repeat(21)}${f.detail} [${f.widths.join(', ')}px]`);
  }
  if (report.problems.length) console.log(`\nPAGE ERRORS\n${report.problems.slice(0, 10).map(p => `  ${p}`).join('\n')}`);
  if (report.stops) {
    console.log(`\nKEYBOARD: ${report.stops.filter(s => !s.trap).length} tab stops`);
    report.stops.forEach((s, i) => {
      if (s.trap) { console.log(`  TRAP  ${s.name}`); return; }
      const notes = [!s.styled && 'NO VISIBLE FOCUS STYLE', !s.visible && 'OFF SCREEN', s.obscured && 'COVERED'].filter(Boolean).join(', ');
      console.log(`  ${String(i + 1).padStart(2)}  ${s.tag.padEnd(9)}${s.name}${notes ? `  <- ${notes}` : ''}`);
    });
  }
  if (report.shots.length) console.log(`\nSCREENSHOTS\n${report.shots.map(s => `  ${s}`).join('\n')}`);
  const fails = report.findings.filter(f => f.level === 'fail').length;
  console.log(`\n${report.url} at ${report.widths.join(', ')}px: ${fails} defects, ${report.findings.length - fails} to check, ${report.unmeasuredContrast} texts over images or layered backgrounds not measured for contrast.`);
  console.log('These checks cannot judge hierarchy, wording, or flow. Look at the screenshots.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const report = await check(options);
    if (options.json) console.log(JSON.stringify(report, null, 2)); else print(report);
    const bad = report.findings.some(f => f.level === 'fail') || report.stops?.some(s => s.trap || !s.styled || !s.visible);
    process.exitCode = options.strict && bad ? 1 : 0;
  } catch (error) { console.error(`ui-check: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
