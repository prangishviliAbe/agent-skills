#!/usr/bin/env node
// Map a codebase for review: where requests enter, whether an identity check is visible nearby,
// and where data reaches an interpreter. Static and local; it sends nothing anywhere.
// Usage: node attack-surface.mjs [--json] [--sinks-only | --entries-only] <directory>
import { readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node attack-surface.mjs [--json] [--sinks-only | --entries-only] <directory>';
const EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts', '.vue', '.svelte', '.astro', '.py', '.php', '.rb', '.go', '.java', '.kt', '.cs', '.html', '.twig', '.yml', '.yaml']);
const SKIP = new Set(['node_modules', 'dist', 'build', 'out', 'vendor', 'coverage', '__pycache__', 'venv', 'site-packages', 'target']);
const TEST = /(?:^|\/)(?:tests?|__tests__|e2e|fixtures?|mocks?|stories)\/|\.(?:test|spec|stories)\./i;
const JS = /\.[mc]?[jt]sx?$/, PY = /\.py$/, PHP = /\.php$/;

const AUTH = /\b(?:auth|getSession|getServerSession|requireUser|requireAuth|requireRole|currentUser|getUser|verifyToken|verifySession|jwtVerify|jwt\.verify|protect(?:ed)?Procedure|withAuth|isAuthenticated|ensureLoggedIn|authenticate|authorize|can\(|ability|login_required|permission_required|permission_classes|Depends\(\s*(?:get_)?current|current_user_can|check_admin_referer|check_ajax_referer|wp_verify_nonce|is_user_logged_in|before_action\s+:authenticate|\[Authorize|@PreAuthorize)/i;
const SIGNED = /constructEvent|verifySignature|timingSafeEqual|compare_digest|hash_equals|createHmac|x-hub-signature|svix|webhooks?\.verify/i;

// [kind, file test, pattern, label from match]
const ENTRIES = [
  ['route handler', f => /(?:^|\/)route\.[mc]?[jt]s$/.test(f), /export\s+(?:async\s+function|function|const)\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS)\b/g, (m, f) => `${m[1]} ${routeOf(f)}`],
  ['api route', f => /(?:^|\/)pages\/api\/.+\.[jt]sx?$/.test(f), /export\s+default\b/g, (_, f) => routeOf(f)],
  ['http route', f => JS.test(f), /\b(?:app|router|server|fastify|api|routes?|hono)\.(get|post|put|patch|delete|all|use)\(\s*(['"`])(\/[^'"`]*)\2/g, m => `${m[1].toUpperCase()} ${m[3]}`],
  ['rpc procedure', f => JS.test(f), /(\w+)\s*:\s*(\w*[pP]rocedure)\b/g, m => `${m[1]} (${m[2]})`],
  ['http route', f => PY.test(f), /@(?:\w+)\.(get|post|put|patch|delete|route|websocket)\(\s*['"]([^'"]*)['"]/g, m => `${m[1].toUpperCase()} ${m[2]}`],
  ['django url', f => /urls\.py$/.test(f), /\b(?:re_)?path\(\s*r?['"]([^'"]*)['"]\s*,\s*([\w.]+)/g, m => `/${m[1]} -> ${m[2]}`],
  ['wp ajax PUBLIC', f => PHP.test(f), /add_action\(\s*['"]wp_ajax_nopriv_(\w+)['"]/g, m => m[1]],
  ['wp ajax', f => PHP.test(f), /add_action\(\s*['"]wp_ajax_(?!nopriv_)(\w+)['"]/g, m => m[1]],
  ['wp rest route', f => PHP.test(f), /register_rest_route\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/g, m => `/${m[1]}${m[2]}`],
  ['php route', f => PHP.test(f), /Route::(get|post|put|patch|delete|any)\(\s*['"]([^'"]+)['"]/g, m => `${m[1].toUpperCase()} ${m[2]}`],
  ['agent tool', f => JS.test(f) || PY.test(f), /\b(?:server\.(?:tool|registerTool)|betaZodTool|defineTool)\(\s*(?:\{\s*name:\s*)?['"`]([\w-]+)['"`]|@(?:\w+\.)?tool\b[^\n]*\n(?:@[^\n]*\n)*\s*(?:async\s+)?def\s+(\w+)/g, m => m[1] || m[2]],
];

const SINKS = [
  ['sql', JS, /(?:\$queryRawUnsafe|\$executeRawUnsafe|sql\.unsafe|sql\.raw)\s*\(|\b(?:query|execute|raw)\(\s*(?:`[^`]*\$\{|['"][^'"]*['"]\s*\+)/, 'Bind values; allowlist identifiers'],
  ['sql', PY, /\.(?:execute|executemany|raw|text)\(\s*(?:f['"]|['"][^'"]*['"]\s*(?:%|\+|\.format))/, 'Bind values; allowlist identifiers'],
  ['sql', PHP, /\$wpdb->(?:query|get_results|get_var|get_row|get_col)\(\s*(?!\s*\$wpdb->prepare)["'][^"']*\$(?!wpdb)|(?:mysqli_query|->query)\([^;]*(?:\.\s*\$|["'][^"']*\$_)/, 'wpdb->prepare or bound parameters'],
  ['command', JS, /\b(?:exec|execSync)\(\s*(?:`[^`]*\$\{|['"][^'"]*['"]\s*\+|\w+\s*[,)])|shell:\s*true/, 'Argument array, no shell'],
  ['command', PY, /os\.system\(|subprocess\.\w+\([^)]*shell\s*=\s*True|os\.popen\(/, 'Argument list, shell=False'],
  ['command', PHP, /\b(?:shell_exec|passthru|system|proc_open|popen)\s*\(|(?<![>\w])exec\s*\(/, 'Avoid; escapeshellarg at least'],
  ['code eval', /\.(?:[mc]?[jt]sx?|py|php)$/, /(?<![.\w])eval\s*\(|new Function\s*\(|vm\.runIn\w+\(|\bpickle\.loads?\(|yaml\.load\((?![^)]*Safe)|\bunserialize\s*\(|\bcreate_function\s*\(/, 'Data-only formats; no evaluation'],
  ['raw html', /\.(?:[mc]?[jt]sx?|vue|svelte|astro|html|twig|php|py)$/, /dangerouslySetInnerHTML|\.(?:inner|outer)HTML\s*=(?!=)|insertAdjacentHTML\(|document\.write\(|\bv-html=|\{@html\b|\bset:html=|\|\s*(?:raw|safe)\b|\bmark_safe\(|\{!!/, 'Text output, or a maintained sanitizer'],
  ['unescaped echo', PHP, /(?:echo|print|<\?=)\s*[^;]*\$_(?:GET|POST|REQUEST|COOKIE|SERVER)\b(?![^;]*(?:esc_|htmlspecialchars|absint|intval|wp_kses))/, 'esc_html, esc_attr, esc_url at output'],
  ['outbound url', JS, /\b(?:fetch|axios(?:\.\w+)?|got|request|undici\.request)\(\s*(?:req\.|request\.|body\.|params\.|input\.|query\.|data\.|`\$\{|url\b|\w+Url\b|target\b)/, 'Allowlist, or a resolved-address policy with redirects off'],
  ['outbound url', PY, /\b(?:requests|httpx)\.\w+\(\s*(?!['"])|urlopen\(\s*(?!['"])/, 'Allowlist, or a resolved-address policy with redirects off'],
  ['outbound url', PHP, /(?:wp_remote_\w+|file_get_contents|curl_init)\(\s*\$/, 'wp_safe_remote_get or an allowlist'],
  ['file path', JS, /\b(?:readFile|writeFile|createReadStream|createWriteStream|unlink|rm|sendFile|download)(?:Sync)?\([^)]*(?:req\.|params\.|query\.|body\.|input\.|\$\{)/, 'Resolve, then confirm it stays inside the root'],
  ['file path', PHP, /\b(?:include|require)(?:_once)?\s*\(?[^;]*\$_|move_uploaded_file\(/, 'Allowlist includes; wp_handle_upload for files'],
  ['redirect', /\.(?:[mc]?[jt]sx?|py|php)$/, /\b(?:redirect|location\.(?:href|assign|replace)|wp_redirect)\s*(?:\(|=(?!=))\s*[^;\n]*(?:req\.|params|query|searchParams|next\b|returnTo|callbackUrl|redirectTo|\$_)/i, 'Relative path or exact origin allowlist'],
  ['mass assignment', JS, /\b(?:create|update|insert|upsert|values|set)\(\s*(?:\{\s*data:\s*)?(?:req\.body|await\s+(?:req|request)\.json\(\)|\.\.\.(?:req\.)?body)/, 'Pick allowed fields explicitly'],
  ['weak crypto', /\.(?:[mc]?[jt]sx?|py|php)$/, /createHash\(\s*['"](?:md5|sha1)['"]|hashlib\.(?:md5|sha1)\(|(?:token|secret|password|otp|code|nonce)\w*\s*[:=][^;\n]*Math\.random\(|\bmd5\(\s*\$\w*pass|createCipher\(|alg(?:orithms?)?['"]?\s*[:=]\s*\[?\s*['"]none['"]/i, 'CSPRNG; argon2, scrypt, or bcrypt for passwords'],
  ['tls disabled', /\.(?:[mc]?[jt]sx?|py|php|ya?ml)$/, /rejectUnauthorized:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|verify\s*=\s*False|CURLOPT_SSL_VERIFYPEER\s*,\s*(?:false|0)|['"]sslverify['"]\s*=>\s*false/, 'Keep certificate checks on'],
  ['open cors', /\.(?:[mc]?[jt]sx?|py|php)$/, /Access-Control-Allow-Origin['"]?\s*[,:]\s*(?:req|request|origin|\$_SERVER)|origin:\s*true\b|allow_origins\s*=\s*\[\s*['"]\*['"]/, 'Exact origin allowlist when credentials are used'],
  ['public env secret', /\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/, /\b(?:NEXT_PUBLIC|VITE|PUBLIC|REACT_APP)_\w*(?:SECRET|PRIVATE|PASSWORD|SERVICE_ROLE|TOKEN)\w*/, 'This prefix ships the value to every browser'],
  ['ci trust', /(?:^|\/)\.github\/workflows\/.+\.ya?ml$/, /pull_request_target|\$\{\{\s*github\.(?:event\.(?:issue|pull_request|comment|review|head_commit)\.(?:title|body|head\.ref|message|user)|head_ref)|permissions:\s*write-all|uses:\s*(?!actions\/|\.\/)[\w.-]+\/[\w./-]+@(?![0-9a-f]{40}\b)\S+/, 'Untrusted text via env, minimal permissions, pinned SHAs'],
];

function routeOf(file) {
  const m = /(?:^|\/)(?:app|pages)\/(.*?)(?:\/route)?\.[mc]?[jt]sx?$/.exec(file);
  return m ? `/${m[1].split('/').filter(s => !/^\(.*\)$/.test(s)).join('/')}` : file;
}
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// The text belonging to one entry point: up to the next entry of the same kind, at most 60 lines.
const bodyFrom = (text, start, next) => text.slice(start, Math.min(next ?? text.length, start + 6000)).split('\n').slice(0, 60).join('\n');

export function analyze(file, text) {
  text = text.replace(/\r\n?/g, '\n');
  const entries = [], sinks = [];
  if (TEST.test(file)) return { entries, sinks };
  const add = (kind, index, label, body) => {
    const checked = AUTH.test(body), signed = SIGNED.test(body);
    entries.push({ kind, label, file, line: lineOf(text, index), identity: signed ? 'signature check' : checked ? 'check visible' : 'NONE VISIBLE' });
  };
  for (const [kind, applies, pattern, label] of ENTRIES) {
    if (!applies(file)) continue;
    const matches = [...text.matchAll(pattern)].filter(m => !(kind === 'http route' && /^USE /.test(label(m, file))));
    matches.forEach((m, i) => {
      let body = bodyFrom(text, m.index, matches[i + 1]?.index);
      if (kind.startsWith('wp ajax')) { const handler = /,\s*(?:array\(\s*\S+,\s*|\[\s*\S+,\s*)?['"](\w+)['"]/.exec(text.slice(m.index + m[0].length, m.index + m[0].length + 200))?.[1]; const at = handler ? text.search(new RegExp(`function\\s+${handler}\\b`)) : -1; if (at >= 0) body = bodyFrom(text, at); }
      if (kind === 'wp rest route') { add(kind, m.index, label(m, file), /permission_callback/.test(body) && !/__return_true/.test(body) ? 'current_user_can' : ''); return; }
      if (kind === 'django url') { add(kind, m.index, label(m, file), ''); entries.at(-1).identity = 'see view'; return; }
      add(kind, m.index, label(m, file), body);
    });
  }
  const head = text.slice(0, 300);
  if (JS.test(file) && /['"]use server['"]/.test(text)) {
    const whole = /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/|\s)*['"]use server['"]/.test(head);
    const matches = [...text.matchAll(whole ? /export\s+(?:async\s+function\s+(\w+)|const\s+(\w+)\s*=\s*async)/g : /(?:async\s+function\s+(\w+)|const\s+(\w+)\s*=\s*async)[^{]*\{\s*['"]use server['"]/g)];
    matches.forEach((m, i) => add('server action', m.index, m[1] || m[2], bodyFrom(text, m.index, matches[i + 1]?.index)));
  }
  text.split('\n').forEach((line, i) => {
    if (line.length > 2000 || /^\s*(?:\/\/|\*|#(?!\[))/.test(line)) return;
    for (const [kind, applies, pattern, fix] of SINKS) if (applies.test(file) && pattern.test(line)) sinks.push({ kind, file, line: i + 1, fix, text: line.trim().slice(0, 130) });
  });
  return { entries, sinks };
}

export function walk(root) {
  const files = [];
  (function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) { if (!SKIP.has(entry.name) && (!entry.name.startsWith('.') || entry.name === '.github')) visit(path); }
      else if (EXTENSIONS.has(extname(entry.name)) && !/\.min\.|\.d\.ts$/.test(entry.name) && statSync(path).size < 1_000_000) files.push(path);
    }
  })(root);
  return files;
}

export function mapSurface(root) {
  const result = { files: 0, entries: [], sinks: [] };
  for (const path of walk(resolve(root))) {
    result.files += 1;
    const found = analyze(relative(resolve(root), path).replace(/\\/g, '/'), readFileSync(path, 'utf8'));
    result.entries.push(...found.entries); result.sinks.push(...found.sinks);
  }
  result.entries.sort((a, b) => Number(b.identity === 'NONE VISIBLE') - Number(a.identity === 'NONE VISIBLE') || a.kind.localeCompare(b.kind));
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), flags = argv.filter(a => a.startsWith('--')), dirs = argv.filter(a => !a.startsWith('--'));
    if (dirs.length !== 1 || flags.some(f => !['--json', '--sinks-only', '--entries-only'].includes(f))) throw new Error('Expected one directory');
    if (!statSync(dirs[0]).isDirectory()) throw new Error(`${dirs[0]} is not a directory`);
    const map = mapSurface(dirs[0]);
    if (flags.includes('--json')) console.log(JSON.stringify(map, null, 2));
    else {
      if (!flags.includes('--sinks-only')) {
        console.log(`ENTRY POINTS (${map.entries.length})`);
        for (const e of map.entries.slice(0, 80)) console.log(`  ${e.identity.padEnd(16)} ${e.kind.padEnd(15)} ${e.label}  ${e.file}:${e.line}`);
        if (map.entries.length > 80) console.log(`  and ${map.entries.length - 80} more; use --json for all`);
      }
      if (!flags.includes('--entries-only')) {
        console.log(`\nSINKS TO TRACE (${map.sinks.length})`);
        for (const [kind, group] of Map.groupBy(map.sinks, s => s.kind)) {
          console.log(`\n  ${kind} (${group.length})  fix: ${group[0].fix}`);
          for (const s of group.slice(0, 10)) console.log(`    ${s.file}:${s.line}  ${s.text}`);
          if (group.length > 10) console.log(`    and ${group.length - 10} more`);
        }
      }
      console.log(`\n${map.files} files read. These are leads. "NONE VISIBLE" can mean the check is in middleware or a wrapper; "check visible" does not mean it checks the right object. Trace each one.`);
    }
  } catch (error) { console.error(`attack-surface: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
