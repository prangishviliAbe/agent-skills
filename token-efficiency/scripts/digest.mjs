#!/usr/bin/env node
// Run a noisy command, or read a log, and print only what decides the next step.
// The full output is saved to a file, so nothing is lost and nothing needs a second run.
// Usage: node digest.mjs [--lines 40] -- <command> [args...]
//        node digest.mjs [--lines 40] <logfile>      or pipe:  some-command 2>&1 | node digest.mjs -
import { spawn } from 'node:child_process';
import { createWriteStream, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { finished } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node digest.mjs [--lines 40] -- <command> [args...]\n       node digest.mjs [--lines 40] <logfile | ->';
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]|\u001b\][^\u0007]*\u0007/g;
const ERROR = /\b(?:error|exception|fatal|panic|failed|failure|traceback|unhandled|segfault|cannot find|not found|undefined reference|ERR!|E\d{3,4}|TS\d{4}|npm ERR)\b|^\s*(?:✕|✗|×|FAIL\b|not ok\b)|AssertionError|Error:/i;
const CALM = /\b(?:0|no)\s+(?:errors?|failures?|failed|problems|vulnerabilities)\b|\b(?:errors?|failures?|failed|fail)[:=]?\s+0\b|--?(?:no-)?error|error[-_](?:handler|boundary|page)|✓|\bPASS\b|^ok \d/i;
const SUMMARY = /^\s*(?:Tests?|Test Files|Test Suites|Snapshots|Time|Duration|Found|ran \d|=+ .*(?:passed|failed)|#\s*(?:tests|pass|fail)|ℹ\s*(?:tests|pass|fail)|\d+ (?:passing|failing|pending|passed|failed|problems?|errors?|warnings?)|✖ \d|BUILD |webpack|added \d+)/i;
const WARN = /\bwarn(?:ing)?\b|deprecated/i;

// Lines that differ only in numbers, hashes, paths, or times count as the same message.
const shapeOf = line => line.trim().replace(/\d{4}-\d\d-\d\d[T ][\d:.,]+Z?/g, '<time>').replace(/\b[0-9a-f]{7,}\b/gi, '<id>').replace(/(?:[A-Za-z]:)?[\\/][\w.@\\/-]+/g, '<path>').replace(/\d+/g, '#').slice(0, 160);

export function digest(raw, { lines: budget = 40 } = {}) {
  const lines = raw.replace(ANSI, '').split('\n').map(l => l.slice(l.lastIndexOf('\r', l.length - 2) + 1).replace(/\r$/, ''));
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  const errors = [], warnings = lines.filter(l => WARN.test(l) && !ERROR.test(l)).length;
  lines.forEach((line, i) => { if (ERROR.test(line) && !CALM.test(line)) errors.push(i); });
  if (lines.length <= budget) return { total: lines.length, errors: errors.length, kinds: 0, warnings, sections: [{ title: 'all output', rows: lines.map((text, i) => [i + 1, text]) }] };
  const sections = [], used = new Set();
  const take = (title, from, to) => {
    const rows = [], shapes = new Map();
    let folded = 0;
    const fold = () => { if (folded) rows.push(['', `(${folded} more like the line above)`]); folded = 0; };
    for (let i = Math.max(0, from); i <= Math.min(lines.length - 1, to); i += 1) {
      if (used.has(i) || !lines[i].trim()) continue;
      used.add(i);
      const shape = shapeOf(lines[i]), times = (shapes.get(shape) || 0) + 1;
      shapes.set(shape, times);
      if (times > 2) { folded += 1; continue; }
      fold(); rows.push([i + 1, lines[i].slice(0, 240)]);
    }
    fold();
    if (rows.length) sections.push({ title, rows });
  };
  const groups = new Map();
  for (const i of errors) { const shape = shapeOf(lines[i]); if (!groups.has(shape)) groups.set(shape, []); groups.get(shape).push(i); }
  if (errors.length) {
    const first = errors[0];
    take('first error, in context', first - 3, first + Math.max(6, Math.floor(budget * 0.35)));
    const others = [...groups.values()].filter(g => !used.has(g[0])).slice(0, Math.max(3, Math.floor(budget * 0.25)));
    if (others.length) sections.push({ title: 'other distinct errors', rows: others.map(g => { g.forEach(i => used.add(i)); return [g[0] + 1, `${lines[g[0]].trim().slice(0, 200)}${g.length > 1 ? `  (${g.length} times)` : ''}`]; }) });
  }
  const summary = lines.map((_, i) => i).filter(i => !used.has(i) && SUMMARY.test(lines[i])).slice(-8);
  if (summary.length) { summary.forEach(i => used.add(i)); sections.push({ title: 'summary lines', rows: summary.map(i => [i + 1, lines[i].slice(0, 200)]) }); }
  const shown = sections.reduce((n, s) => n + s.rows.length, 0);
  take('last lines', lines.length - Math.max(3, Math.min(10, budget - shown)), lines.length - 1);
  return { total: lines.length, errors: errors.length, kinds: groups.size, warnings, sections };
}

export function render(result, { exit = null, log = null, seconds = null } = {}) {
  const head = [exit !== null && (exit === 0 ? 'exit 0' : `EXIT ${exit}`), seconds !== null && `${seconds}s`, `${result.total} lines`, `${result.errors} error lines${result.kinds > 1 ? ` of ${result.kinds} kinds` : ''}`, `${result.warnings} warnings`].filter(Boolean).join(', ');
  return [head, ...result.sections.flatMap(s => [`\n[${s.title}]`, ...s.rows.map(([n, text]) => `${String(n).padStart(5)}  ${text}`)]), ...(log ? [`\nfull output: ${log}`] : [])].join('\n');
}

// Quote for cmd.exe only when needed; npm, npx, and pnpm are .cmd files on Windows and need a shell.
const winQuote = arg => /^[\w@%+=:,./\\-]+$/.test(arg) ? arg : `"${arg.replace(/"/g, '""')}"`;

async function run(command, options) {
  const log = join(mkdtempSync(join(tmpdir(), 'digest-')), 'output.log'), file = createWriteStream(log), started = Date.now();
  const child = process.platform === 'win32'
    ? spawn(command.map(winQuote).join(' '), { shell: true, stdio: ['inherit', 'pipe', 'pipe'], windowsHide: true })
    : spawn(command[0], command.slice(1), { stdio: ['inherit', 'pipe', 'pipe'] });
  child.stdout.pipe(file, { end: false }); child.stderr.pipe(file, { end: false });
  const exit = await new Promise((done, failed) => { child.on('error', failed); child.on('close', (code, signal) => done(code ?? (signal ? 128 : 1))); });
  file.end(); await finished(file);
  console.log(render(digest(readFileSync(log, 'utf8'), options), { exit, log, seconds: Math.round((Date.now() - started) / 100) / 10 }));
  return exit;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), options = {};
    if (argv[0] === '--lines') { options.lines = Number(argv[1]); if (!Number.isInteger(options.lines) || options.lines < 10 || options.lines > 400) throw new Error('--lines takes 10 to 400'); argv.splice(0, 2); }
    if (argv[0] === '--' && argv.length > 1) process.exitCode = await run(argv.slice(1), options);
    else if (argv.length === 1 && (argv[0] === '-' || !argv[0].startsWith('--'))) console.log(render(digest(readFileSync(argv[0] === '-' ? 0 : argv[0], 'utf8'), options)));
    else throw new Error('Expected a command after --, or one log file');
  } catch (error) { console.error(`digest: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
