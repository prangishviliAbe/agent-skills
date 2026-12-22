// Runs code printed in the references, so that what a reader copies has been executed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'agent-skills-snippets-'));
test.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));

let count = 0;
async function load(reference, marker) {
  const text = readFileSync(join(ROOT, reference), 'utf8').replace(/\r\n?/g, '\n');
  const block = [...text.matchAll(/^```javascript[^\n]*\n([\s\S]*?)^```/gm)].map(m => m[1]).find(code => code.includes(marker));
  assert.ok(block, `${reference} no longer contains ${marker}`);
  const file = join(dir, `${count += 1}.mjs`);
  writeFileSync(file, block);
  return import(pathToFileURL(file).href);
}

test('safeRedirect keeps people on the site', async () => {
  const { safeRedirect } = await load('security/references/injection-and-browser.md', 'function safeRedirect');
  for (const good of ['/', '/orders?page=2#top', '/a/b']) assert.equal(safeRedirect(good), good);
  for (const bad of ['//evil.example', '/\\evil.example', '/\t/evil.example', '\\\\evil.example', 'https://evil.example', 'javascript:alert(1)', '/.//evil.example', '/a/..//evil.example', '/./\\evil.example', '/%2e//evil.example', 'orders', '', null, ['/x'], undefined]) {
    assert.equal(safeRedirect(bad), '/', String(bad));
  }
});

test('API keys match only themselves', async () => {
  const { createApiKey, matches } = await load('security/references/authentication.md', 'function createApiKey');
  const a = createApiKey(), b = createApiKey();
  assert.ok(matches(a.key, a.hash));
  assert.ok(!matches(b.key, a.hash) && !matches('', a.hash) && !matches(`${a.key}x`, a.hash));
  assert.ok(!a.hash.includes(a.prefix) && a.key !== b.key);
});

test('sealed values open with their own key and context only', async () => {
  const { seal, open } = await load('security/references/secrets-and-data.md', 'function seal');
  const keys = { v1: randomBytes(32), v2: randomBytes(32) };
  const old = seal('გასაღები', keys, 'v1', 'user:1'), current = seal('x', keys, 'v2', 'user:1');
  assert.equal(open(old, keys, 'user:1'), 'გასაღები');
  assert.equal(open(current, keys, 'user:1'), 'x');
  assert.notEqual(seal('x', keys, 'v2', 'user:1'), current);
  assert.throws(() => open(old, keys, 'user:2'));
  assert.throws(() => open(old.replace('v1', 'v2'), keys, 'user:1'));
  assert.throws(() => open(old.replace('v1', 'constructor'), keys, 'user:1'), /Unknown key version/);
  const parts = old.split('.'); parts[2] = parts[2].slice(0, 6);
  assert.throws(() => open(parts.join('.'), keys, 'user:1'), 'a shortened tag is refused');
});

test('webhook signatures cover the body and the time', async () => {
  const { verifyWebhook } = await load('security/references/business-logic.md', 'function verifyWebhook');
  const secret = randomBytes(24).toString('hex'), now = 1_800_000_000_000, timestamp = String(now / 1000), rawBody = Buffer.from('{"id":1}');
  const signature = createHmac('sha256', secret).update(`${timestamp}.`).update(rawBody).digest('hex');
  const good = { rawBody, timestamp, signature, secret, now };
  assert.ok(verifyWebhook(good));
  for (const change of [{ rawBody: Buffer.from('{"id":2}') }, { signature: '' }, { signature: undefined }, { signature: 'zz' }, { signature: signature.slice(2) }, { secret: 'other' }, { now: now + 301_000 }, { now: now - 301_000 }, { timestamp: undefined }, { timestamp: 'NaN' }]) {
    assert.equal(verifyWebhook({ ...good, ...change }), false, JSON.stringify(change));
  }
});

test('insideRoot refuses to leave its folder', async () => {
  const { insideRoot } = await load('security/references/ssrf-and-files.md', 'function insideRoot');
  const root = join(dir, 'files'); mkdirSync(root);
  writeFileSync(join(root, 'a.txt'), 'a'); writeFileSync(join(dir, 'secret.txt'), 's');
  mkdirSync(join(dir, 'files-other')); writeFileSync(join(dir, 'files-other', 'b.txt'), 'b');
  assert.match(await insideRoot(root, 'a.txt'), /a\.txt$/);
  for (const name of ['../secret.txt', join(dir, 'secret.txt'), '../files-other/b.txt', '.', 'missing.txt']) await assert.rejects(insideRoot(root, name), undefined, name);
});

test('safeGet refuses private destinations before connecting', async () => {
  const { isPublic, safeGet } = await load('security/references/ssrf-and-files.md', 'function safeGet');
  for (const address of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.1.1', '100.64.0.1', '0.0.0.0', '::1', 'fe80::1', 'fc00::1', '::ffff:127.0.0.1', '2001:db8::1', 'nonsense']) assert.equal(isPublic(address), false, address);
  for (const address of ['1.1.1.1', '2606:4700:4700::1111']) assert.equal(isPublic(address), true, address);
  for (const url of ['http://127.0.0.1/', 'http://2130706433/', 'http://0x7f000001/', 'http://[::1]/', 'http://[::ffff:7f00:1]/', 'http://localhost/', 'file:///etc/passwd', 'http://a:b@1.1.1.1/', 'http://1.1.1.1:22/']) {
    await assert.rejects(async () => safeGet(url), undefined, url);
  }
});

test('callWithRetry repeats what may be repeated and stops', async () => {
  const { callWithRetry } = await load('web-development/references/api.md', 'function callWithRetry');
  const script = steps => { let calls = 0; return { send: async () => { const step = steps[calls++]; if (step instanceof Error) throw step; return new Response(null, { status: step }); }, calls: () => calls }; };
  const run = async (steps, options) => { const s = script(steps); let outcome; try { outcome = (await callWithRetry(s.send, { base: 1, ...options })).status; } catch (e) { outcome = e.message; } return [outcome, s.calls()]; };
  assert.deepEqual(await run([503, new Error('reset'), 200]), [200, 3]);
  assert.deepEqual(await run([404, 200]), [404, 1]);
  assert.deepEqual(await run([500, 500, 500, 200]), [500, 3]);
  assert.deepEqual(await run([new Error('a'), new Error('b')], { attempts: 2 }), ['b', 2]);
});

test('onMotionPreference reports now, on change, and not after it is stopped', async () => {
  const listeners = new Set(), query = { matches: false, addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f) };
  globalThis.matchMedia = () => query;
  const { onMotionPreference, reducedMotion } = await load('premium-web-motion/references/reduced-motion.md', 'function onMotionPreference');
  const seen = [], stop = onMotionPreference(value => seen.push(value));
  query.matches = true; listeners.forEach(f => f());
  assert.equal(reducedMotion(), true);
  stop();
  assert.equal(listeners.size, 0);
  assert.deepEqual(seen, [false, true]);
});

// The sample suite registers its own tests when it is loaded.
await load('web-development/references/testing.md', "from 'node:test'");
