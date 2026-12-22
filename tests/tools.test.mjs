// The bundled scripts, without a browser. Pages are rendered in browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit, buildPalette, contrast, hexToOklch, oklchToHex } from '../anti-ai-slop-design/scripts/palette.mjs';
import { scanPaths, scanText } from '../anti-ai-slop-design/scripts/slop-scan.mjs';
import { fromBounce, position, toLinear } from '../premium-web-motion/scripts/spring.mjs';
import { analyze } from '../security/scripts/attack-surface.mjs';
import { findSecrets } from '../security/scripts/secret-scan.mjs';
import { digest, render } from '../token-efficiency/scripts/digest.mjs';
import { outline } from '../token-efficiency/scripts/outline.mjs';
import { merge, parseArgs } from '../ui-ux/scripts/ui-check.mjs';
import { brief } from '../web-development/scripts/project-brief.mjs';
import { assertLocal, race } from '../web-development/scripts/race.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const run = (script, ...args) => spawnSync(process.execPath, [join(ROOT, script), ...args], { encoding: 'utf8' });
const COMMANDS = ['anti-ai-slop-design/scripts/palette.mjs', 'anti-ai-slop-design/scripts/slop-scan.mjs', 'anti-ai-slop-design/scripts/design-census.mjs', 'premium-web-motion/scripts/motion-check.mjs',
  'premium-web-motion/scripts/spring.mjs', 'security/scripts/attack-surface.mjs', 'security/scripts/secret-scan.mjs', 'token-efficiency/scripts/digest.mjs', 'token-efficiency/scripts/outline.mjs',
  'ui-ux/scripts/ui-check.mjs', 'web-development/scripts/project-brief.mjs', 'web-development/scripts/race.mjs'];
function workspace(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'agent-skills-tools-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  for (const [name, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); }
  return dir;
}

test('every copy of the browser driver is identical', () => {
  const copies = readdirSync(ROOT).map(d => join(ROOT, d, 'scripts/browser.mjs')).filter(existsSync).map(f => readFileSync(f, 'utf8'));
  assert.equal(copies.length, 3);
  assert.equal(new Set(copies).size, 1);
});

test('bundled scripts import only Node itself and their own folder', () => {
  for (const skill of readdirSync(ROOT).filter(d => existsSync(join(ROOT, d, 'SKILL.md')))) {
    for (const name of readdirSync(join(ROOT, skill, 'scripts'))) {
      const text = readFileSync(join(ROOT, skill, 'scripts', name), 'utf8');
      for (const [, from] of text.matchAll(/^import .* from '([^']+)'/gm)) assert.match(from, /^(?:node:|\.\/)/, `${skill}/${name} imports ${from}`);
    }
  }
});

test('every command explains itself and exits 2 on bad input', () => {
  for (const script of COMMANDS) {
    const result = run(script, '--no-such-option');
    assert.equal(result.status, 2, `${script}: ${result.stderr}`);
    assert.match(result.stderr, /Usage: node /, script);
  }
});

test('every command also runs from a linked skill folder', t => {
  const link = join(workspace(t, {}), 'skills'); symlinkSync(ROOT, link, 'junction');
  for (const script of [...COMMANDS, 'scripts/validate-skills.mjs']) {
    const result = spawnSync(process.execPath, [join(link, script), '--no-such-option'], { encoding: 'utf8' });
    assert.match(result.stderr, /Usage: node /, `${script} did nothing`);
  }
});

test('palette: every role pair reaches its contrast for difficult accents', () => {
  for (const accent of ['#ffff00', '#000000', '#ffffff', '#00ff66', '#7a2e1d', '#5b21b6', '#808080', '#0000ff', '#ff0000', '#c0ffee']) {
    for (const pair of audit(buildPalette(accent))) assert.ok(pair.ratio >= pair.need, `${accent} ${pair.mode} ${pair.ink} on ${pair.ground}: ${pair.ratio}`);
  }
});

test('palette: contrast and color conversion match known values', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.ok(Math.abs(contrast('#777777', '#ffffff') - 4.478) < 0.01);
  for (const hex of ['#7a2e1d', '#00aa88', '#123456']) assert.equal(oklchToHex(hexToOklch(hex)), hex);
});

test('slop-scan finds defaults, honors a reason, and leaves plain code alone', () => {
  const slop = scanText('<h1 className="bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-pink-500">Unlock your potential</h1>\n<p>გახსენით თქვენი პოტენციალი</p>', 'a.tsx');
  assert.ok(slop.hits.filter(h => h.level === 'remove').length >= 3, JSON.stringify(slop.hits));
  assert.ok(slop.hits.some(h => h.line === 2), 'Georgian cliché');
  const reasoned = scanText('{/* slop-ok: live socket status */}\n<i className="animate-pulse" />', 'a.tsx');
  assert.equal(reasoned.hits.length, 0);
  assert.equal(reasoned.accepted.length, 1);
  assert.deepEqual(scanText('<h1>Parcels from Germany to Tbilisi in 9 to 12 days</h1>\n<button>See prices</button>', 'a.tsx').hits, []);
});

test('slop-scan --changed reads only new and modified files; --strict sets the exit code', t => {
  const dir = workspace(t, { 'old.css': 'h1 { background-clip: text; color: transparent; }\n' });
  const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' });
  git('init', '-q'); git('add', '.'); git('commit', '-qm', 'x');
  writeFileSync(join(dir, 'new.css'), '.card { backdrop-filter: blur(12px); }\n');
  assert.equal(scanPaths([dir]).files, 2);
  assert.equal(scanPaths([dir], { changed: true }).files, 1);
  // Git reports real paths. A linked folder, macOS's /var, or a short Windows name must still match them.
  const link = join(workspace(t, {}), 'link'); symlinkSync(dir, link, 'junction');
  assert.equal(scanPaths([link], { changed: true }).files, 1);
  assert.equal(run('anti-ai-slop-design/scripts/slop-scan.mjs', '--strict', dir).status, 1);
  assert.equal(run('anti-ai-slop-design/scripts/slop-scan.mjs', dir).status, 0);
});

test('spring: starts at 0, ends at 1, and bounce overshoots', () => {
  const calm = fromBounce({ duration: 0.4, bounce: 0 }), lively = fromBounce({ duration: 0.4, bounce: 0.3 });
  const samples = spring => Array.from({ length: 200 }, (_, i) => position(spring, i / 100));
  assert.ok(Math.abs(position(calm, 0)) < 1e-9);
  assert.ok(Math.max(...samples(calm)) <= 1.0001);
  assert.ok(Math.max(...samples(lively)) > 1.005);
  const css = toLinear(lively);
  assert.match(JSON.stringify(css), /linear\(0,.*1\)/);
});

test('attack-surface: separates open handlers from checked ones and skips comments', () => {
  const { entries, sinks } = analyze('src/server.js', [
    "app.get('/orders/:id', async (req, res) => { res.json(await db.query(`SELECT * FROM orders WHERE id = ${req.params.id}`)); });",
    "app.get('/mine', requireAuth, async (req, res) => { res.json(await listFor(req.user.id)); });",
    '// eval(input) is only mentioned here',
  ].join('\n'));
  assert.equal(entries.length, 2);
  assert.equal(entries.find(e => /orders/.test(e.label)).identity, 'NONE VISIBLE');
  assert.notEqual(entries.find(e => /mine/.test(e.label)).identity, 'NONE VISIBLE');
  assert.ok(sinks.some(s => /sql/i.test(s.kind)));
  assert.ok(!sinks.some(s => s.line === 3));
});

// Assembled at run time so that no scanner mistakes this file for a leak.
const fakeKey = ['AK', 'IA', 'Q3EGR7ZT5WPLX2MB'].join('');
test('secret-scan: finds keys in the tree and in history without printing them', t => {
  assert.equal(findSecrets(`const k = "${fakeKey}"`).length, 1);
  assert.equal(findSecrets('password: "changeme-example"').length, 0);
  assert.equal(findSecrets('const token = process.env.API_TOKEN').length, 0);
  const dir = workspace(t, { 'config.js': `export const key = "${fakeKey}";\n` });
  const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' });
  git('init', '-q'); git('add', '.'); git('commit', '-qm', 'add');
  const present = run('security/scripts/secret-scan.mjs', dir);
  assert.equal(present.status, 1);
  assert.match(present.stdout, /AWS access key/);
  writeFileSync(join(dir, 'config.js'), 'export const key = process.env.KEY;\n'); git('commit', '-qam', 'remove');
  assert.equal(run('security/scripts/secret-scan.mjs', dir).status, 0);
  const past = run('security/scripts/secret-scan.mjs', '--history', dir);
  assert.equal(past.status, 1);
  assert.ok(!`${present.stdout}${present.stderr}${past.stdout}${past.stderr}`.includes(fakeKey), 'the value must never be printed');
});

test('digest: keeps the first error and the summary of a long log, and folds repetition', () => {
  const log = [...Array.from({ length: 400 }, (_, i) => `compiled module ${i}`), "src/a.ts(3,5): error TS2322: Type 'string' is not assignable", ...Array.from({ length: 200 }, (_, i) => `compiled module ${i + 400}`), 'Tests: 1 failed, 600 passed'].join('\n');
  const text = render(digest(log), { exit: 1 });
  assert.match(text, /^EXIT 1/);
  assert.match(text, /TS2322/); assert.match(text, /1 failed, 600 passed/); assert.match(text, /more like the line above/);
  assert.ok(text.split('\n').length < 45, `${text.split('\n').length} lines`);
});

test('digest: passes the exit code through and saves the full output', () => {
  const result = run('token-efficiency/scripts/digest.mjs', '--', 'node', '--eval', 'console.log(42);process.exit(3)');
  assert.equal(result.status, 3, result.stderr);
  const log = /full output: (.+)/.exec(result.stdout)[1].trim();
  assert.match(readFileSync(log, 'utf8'), /42/);
  rmSync(dirname(log), { recursive: true, force: true });
});

test('outline: line ranges cover each symbol', () => {
  const { symbols } = outline('import a from "a";\n\nexport function first() {\n  return 1;\n}\n\nexport class Second {\n  run() {\n    return 2;\n  }\n}\n', '.ts');
  assert.deepEqual(symbols.map(s => [s.start, s.end]), [[3, 5], [7, 11], [8, 11]]);
  assert.deepEqual(outline('# A\n```bash\n# not a heading\n```\n## B\n', '.md').symbols.map(s => s.text), ['# A', '## B']);
});

test('ui-check: arguments are validated and repeated findings are merged across widths', () => {
  assert.deepEqual(parseArgs(['page.html', '--widths', '320,900', '--strict']).widths, [320, 900]);
  assert.throws(() => parseArgs(['page.html', '--widths', 'wide']), /whole numbers/);
  assert.throws(() => parseArgs([]), /No page/);
  const finding = { rule: 'contrast', where: 'p', level: 'fail', detail: '' };
  assert.deepEqual(merge([{ width: 320, result: { findings: [finding] } }, { width: 900, result: { findings: [finding] } }]).map(f => f.widths), [[320, 900]]);
});

test('project-brief: names variables, reports conflicts, and never prints values', t => {
  const dir = workspace(t, {
    'package.json': '{"name":"shop","dependencies":{"next":"^16.0.0"},"scripts":{"test":"vitest"}}', 'package-lock.json': '{}', 'yarn.lock': '',
    '.env': 'STRIPE_KEY=do-not-print-this\n', 'src/pay.ts': 'export const k = process.env.STRIPE_KEY;\n',
  });
  const data = brief(dir), text = JSON.stringify(data);
  assert.equal(data.name, 'shop');
  assert.deepEqual(data.env, ['STRIPE_KEY']);
  assert.match(text, /NOT INSTALLED/); assert.match(text, /Several lockfiles/);
  assert.ok(!text.includes('do-not-print-this'));
});

test('race: exposes a check-then-act bug locally and refuses other hosts', async t => {
  let left = 1, redeemed = 0;
  const server = createServer((req, res) => { const ok = left > 0; setTimeout(() => { if (ok) { left -= 1; redeemed += 1; } res.writeHead(ok ? 200 : 409).end(); }, 100); });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  const result = await race(`http://127.0.0.1:${server.address().port}/redeem`, { n: 8 });
  assert.equal(result.sent, 8);
  assert.ok(result.succeeded > 1 && redeemed === result.succeeded, JSON.stringify(result));
  for (const url of ['https://example.com', 'http://localhost.example.com', 'http://10.0.0.1', 'file:///etc/passwd', 'http://localhost@example.com']) assert.throws(() => assertLocal(url), undefined, url);
});
