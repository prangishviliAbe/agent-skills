#!/usr/bin/env node
// Find committed credentials. Values are never printed: only the kind, the place, and a short fingerprint.
// Usage: node secret-scan.mjs [--history] [--json] <directory>
// --history also reads every line ever added in git, where deleted secrets still live.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node secret-scan.mjs [--history] [--json] <directory>';
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'vendor', 'coverage', '.next', '.venv', 'venv', '__pycache__']);
const NOISE = /(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|composer\.lock|Cargo\.lock|poetry\.lock|\.(?:png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|zip|gz|mp4|webm|map|svg|min\.js|min\.css))$/i;

export const PATTERNS = [
  ['private key', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z2-7]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/],
  ['GitLab token', /\bglpat-[\w-]{20,}/],
  ['Stripe live key', /\b[sr]k_live_[A-Za-z0-9]{16,}\b/],
  ['Stripe webhook secret', /\bwhsec_[A-Za-z0-9+/=]{24,}/],
  ['Anthropic key', /\bsk-ant-[\w-]{20,}/],
  ['OpenAI key', /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}\b/],
  ['Google API key', /\bAIza[\w-]{35}\b/],
  ['Slack token', /\bxox[abeoprs]-[\w-]{10,}/],
  ['Slack webhook', /hooks\.slack\.com\/services\/T\w+\/B\w+\/\w{16,}/],
  ['Telegram bot token', /\b\d{8,10}:AA[\w-]{33}\b/],
  ['SendGrid key', /\bSG\.[\w-]{20,}\.[\w-]{30,}/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['database URL with password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp)s?:\/\/[^\s:@/'"`]+:([^\s@/'"`]{4,})@/],
  ['hard-coded secret', /\b\w*(?:secret|passw(?:or)?d|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key)\w*['"]?\s*(?:=>|[:=])\s*['"`]([^'"`\s]{8,})['"`]/i],
];
const PLACEHOLDER = /example|placeholder|changeme|change_me|your[_-]|xxx|\*\*\*|dummy|sample|redacted|<[^>]+>|\$\{|\{\{|process\.env|getenv|^(?:password|secret|test\w*|localhost|postgres|root|admin|user)$|^(.)\1+$/i;

const entropy = value => { const counts = new Map(); for (const c of value) counts.set(c, (counts.get(c) || 0) + 1); return -[...counts.values()].reduce((sum, n) => sum + n / value.length * Math.log2(n / value.length), 0); };

export function findSecrets(line) {
  const found = [];
  if (line.length > 5000) return found;
  for (const [kind, pattern] of PATTERNS) {
    const match = pattern.exec(line);
    if (!match) continue;
    const value = match[1] || match[0];
    if (PLACEHOLDER.test(value)) continue;
    if (kind === 'hard-coded secret' && (entropy(value) < 3 || !/\d/.test(value) || found.length)) continue;
    if (kind === 'OpenAI key' && found.some(f => f.kind === 'Anthropic key')) continue;
    found.push({ kind, fingerprint: createHash('sha256').update(value).digest('hex').slice(0, 10) });
  }
  return found;
}

export function scanTree(root) {
  const hits = [], base = resolve(root);
  (function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) { if (!SKIP.has(entry.name)) visit(path); continue; }
      if (NOISE.test(entry.name) || statSync(path).size > 2_000_000) continue;
      const text = readFileSync(path, 'utf8');
      if (text.includes('\0')) continue;
      text.split('\n').forEach((line, i) => { for (const f of findSecrets(line)) hits.push({ ...f, where: `${relative(base, path).replace(/\\/g, '/')}:${i + 1}` }); });
    }
  })(base);
  return hits;
}

export async function scanHistory(root) {
  const child = spawn('git', ['-C', resolve(root), 'log', '--all', '-p', '--no-color', '--no-ext-diff', '--unified=0', '--format=%x01%h %as'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let errors = '';
  child.stderr.on('data', chunk => { errors += chunk; });
  const closed = new Promise((done, failed) => { child.on('error', failed); child.on('close', done); });
  const seen = new Map();
  let commit = '', file = '';
  for await (const line of createInterface({ input: child.stdout })) {
    if (line.startsWith('\x01')) commit = line.slice(1);
    else if (line.startsWith('+++ ')) file = line.slice(4).replace(/^b\//, '');
    else if (line.startsWith('+') && !NOISE.test(file)) for (const f of findSecrets(line.slice(1))) seen.set(f.fingerprint, { ...f, where: `${file} in ${commit}` }); // git log is newest first, so this keeps the first appearance
  }
  if (await closed) throw new Error(errors.trim().split('\n')[0] || 'git log failed');
  return [...seen.values()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), flags = argv.filter(a => a.startsWith('--')), dirs = argv.filter(a => !a.startsWith('--'));
    if (dirs.length !== 1 || flags.some(f => !['--history', '--json'].includes(f))) throw new Error('Expected one directory');
    const current = scanTree(dirs[0]), live = new Set(current.map(h => h.fingerprint));
    const past = flags.includes('--history') ? (await scanHistory(dirs[0])).filter(h => !live.has(h.fingerprint)) : null;
    if (flags.includes('--json')) console.log(JSON.stringify({ current, past }, null, 2));
    else {
      const print = (title, hits) => { console.log(`${title} (${hits.length})`); for (const h of hits.slice(0, 60)) console.log(`  ${h.kind.padEnd(27)} ${h.where}  [${h.fingerprint}]`); };
      print('IN THE FILES NOW', current);
      if (past) print('\nONLY IN GIT HISTORY', past);
      console.log(current.length || past?.length ? '\nTreat each real one as leaked: rotate it at the provider first, then remove it. Deleting the line or rewriting history does not revoke a key.' : `\nNothing matched the known formats${past ? '' : ' (history not scanned; add --history)'}. Custom credentials can still be present.`);
    }
    process.exitCode = current.length || past?.length ? 1 : 0;
  } catch (error) { console.error(`secret-scan: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
