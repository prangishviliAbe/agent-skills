#!/usr/bin/env node
// Send the same request many times at once to prove an operation is safe under double clicks and retries.
// Usage: node race.mjs <url> [--n 20] [--method POST] [--body '{"a":1}'] [--header "Name: value"]... [--json]
// Runs only against this machine (localhost, 127.0.0.1, ::1, *.localhost, *.test).
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node race.mjs <local-url> [--n 20] [--method POST] [--body text] [--header "Name: value"]... [--json]';

export function assertLocal(input) {
  const url = new URL(input);
  if (!/^https?:$/.test(url.protocol)) throw new Error('Only http and https');
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\]|[\w.-]+\.localhost|[\w.-]+\.test)$/i.test(url.hostname)) throw new Error(`${url.hostname} is not this machine; this tool only fires at local servers`);
  return url;
}

export async function race(input, { n = 20, method = 'POST', body, headers = {}, timeout = 15000 } = {}) {
  const url = assertLocal(input), init = { method, headers, redirect: 'manual' };
  if (body !== undefined && !/^(GET|HEAD)$/i.test(method)) { init.body = body; if (!Object.keys(headers).some(h => h.toLowerCase() === 'content-type')) init.headers = { ...headers, 'content-type': 'application/json' }; }
  let open;
  const gate = new Promise(done => { open = done; });
  const attempts = Array.from({ length: n }, async () => {
    await gate;
    const started = performance.now();
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
      return { status: response.status, body: (await response.text()).slice(0, 300), ms: Math.round(performance.now() - started) };
    } catch (error) { return { status: 0, body: error.cause?.code || error.name, ms: Math.round(performance.now() - started) }; }
  });
  open();
  const results = await Promise.all(attempts);
  const groups = [...Map.groupBy(results, r => `${r.status} ${r.body}`).values()].map(g => ({ count: g.length, status: g[0].status, body: g[0].body })).sort((a, b) => b.count - a.count);
  return { url: url.href, method, sent: n, succeeded: results.filter(r => r.status >= 200 && r.status < 300).length, slowest: Math.max(...results.map(r => r.ms)), groups };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), options = { headers: {} };
    let target = null, json = false;
    for (let i = 0; i < argv.length; i += 1) {
      const arg = argv[i];
      if (arg === '--json') { json = true; continue; }
      if (!arg.startsWith('--')) { if (target) throw new Error('Give one URL'); target = arg; continue; }
      const value = argv[i += 1];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      if (arg === '--n') { options.n = Number(value); if (!Number.isInteger(options.n) || options.n < 2 || options.n > 200) throw new Error('--n takes 2 to 200'); }
      else if (arg === '--method') options.method = value.toUpperCase();
      else if (arg === '--body') options.body = value;
      else if (arg === '--header') { const at = value.indexOf(':'); if (at < 1) throw new Error('--header takes "Name: value"'); options.headers[value.slice(0, at).trim()] = value.slice(at + 1).trim(); }
      else throw new Error(`Unknown option ${arg}`);
    }
    if (!target) throw new Error('No URL given');
    const result = await race(target, options);
    if (json) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`${result.method} ${result.url}: ${result.sent} at once, ${result.succeeded} succeeded, slowest ${result.slowest}ms`);
      for (const g of result.groups) console.log(`  ${String(g.count).padStart(3)} x ${g.status || 'no response'}  ${g.body.replace(/\s+/g, ' ').slice(0, 140)}`);
      console.log('Now read the database: responses can look right while the effect happened twice.');
    }
  } catch (error) { console.error(`race: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
