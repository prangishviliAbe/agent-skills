# Injection and browser attacks

Read when: Input reaches SQL, a shell, a template, or HTML, or when checking XSS, CSRF, CORS, redirects, clickjacking, or security headers.

One rule covers this whole file: data must never be able to become instructions. Keep the two in separate channels. Where no separate channel exists, choose from a fixed list.

## Server interpreters

| Target | Separate channel | When there is none |
| --- | --- | --- |
| SQL values | Bound parameters | |
| SQL names, sort order | None: parameters cannot bind a column | Map input to a fixed set |
| `LIKE` patterns | Bind, and escape `%` and `_` in the input | |
| Shell | Argument array with no shell: `execFile`, `spawn`, `subprocess.run([...])` | Put `--` before user values so they cannot become flags |
| NoSQL | Typed values: reject objects where a string is expected, or `{"$ne": null}` becomes a query | |
| Templates | Pass input as a variable, never as template source | |
| HTTP headers, log lines, emails | Library APIs that reject line breaks | Strip CR and LF |
| `eval`, `new Function`, dynamic import | Nothing makes this safe | Remove it |

```typescript partial
const SORT = { newest: 'created_at DESC', oldest: 'created_at ASC', amount: 'amount_cents DESC' } as const;
const order = Object.hasOwn(SORT, input.sort) ? SORT[input.sort as keyof typeof SORT] : SORT.newest;

const rows = await db.query(
  `SELECT id, status FROM shipment WHERE organization_id = $1 AND code ILIKE $2 ORDER BY ${order} LIMIT 50`,
  [session.organizationId, `%${input.search.replace(/[\\%_]/g, '\\$&')}%`],
);
```

`Object.hasOwn` matters: `SORT['constructor']` is truthy.

Second-order injection: a value stored safely and later concatenated by a report, export, or admin script. Trace where stored data goes, not only where it arrives.

## Cross-site scripting

Frameworks escape text by default, so look at the places that opt out:

| Sink | Safe form |
| --- | --- |
| `dangerouslySetInnerHTML`, `v-html`, `{@html}`, `innerHTML`, template `raw` or `safe` | Sanitize with a maintained library, at output, with an explicit tag list |
| `href`, `src`, `action`, `formaction` from data | Parse the URL; allow `https:`, `http:`, `mailto:`, and relative. React does not reliably block `javascript:` for you in every version |
| Data inside an inline script | Serialize as JSON with `<` written as `\u003c` |
| Markdown | Render, then sanitize the HTML |
| `postMessage` handlers | Compare `event.origin` exactly, validate the data |
| DOM code using `location.hash` or `search` | Treat as input, write with `textContent` |

Check every place the value is displayed, including the admin panel, emails, PDFs, and exports. Stored XSS that only an administrator sees is the worst kind.

**CSP** contains the damage when one is missed. Use a nonce per response with `strict-dynamic`, add `object-src 'none'` and `base-uri 'none'`, and start in report-only mode. A policy with `unsafe-inline` for scripts and no nonce does not stop XSS.

## Cross-site request forgery

Applies when the browser attaches credentials by itself, which means cookies. Bearer tokens set by script are not affected.

- No state change on `GET`.
- `SameSite=Lax` or `Strict` on the session cookie. This does not cover a hostile or compromised subdomain, which counts as the same site.
- One explicit check on every mutation: the framework's token, or comparison of `Origin` with the expected origin. Reject when `Sec-Fetch-Site` is `cross-site`.
- Frameworks often protect their own form or action mechanism and leave custom route handlers open. Check which applies in the installed version.
- A JSON endpoint that also accepts `text/plain` or form bodies can be reached by a plain HTML form.

## CORS

CORS relaxes a protection; it never adds one. The dangerous combination is reflecting the caller's `Origin` with `Access-Control-Allow-Credentials: true`, which lets any site read a signed-in user's data. Compare against an exact list. Suffix checks accept `evil-example.com`, and `null` is an origin attackers can produce.

## Redirects

```javascript
export function safeRedirect(input, fallback = '/') {
  if (typeof input !== 'string') return fallback;
  const base = 'https://internal.invalid';
  try {
    const url = new URL(input, base);
    const path = url.pathname + url.search + url.hash;
    return url.origin === base && input.startsWith('/') && !path.startsWith('//') ? path : fallback;
  } catch { return fallback; }
}
```

Parsing first is what handles `//evil.example`, `/\evil.example`, and tabs inside the string, all of which browsers accept as absolute URLs. The last check is needed because parsing can also create one: `/.//evil.example` is on your origin, and its normalized path is `//evil.example`.

## Headers worth setting

| Header | Value | Purpose |
| --- | --- | --- |
| `Content-Security-Policy` | Nonce-based, plus `frame-ancestors 'none'` or a list | XSS containment, clickjacking |
| `Strict-Transport-Security` | `max-age=31536000`; add `includeSubDomains` once every subdomain has HTTPS | No downgrade |
| `X-Content-Type-Options` | `nosniff` | No type guessing |
| `Referrer-Policy` | `strict-origin-when-cross-origin`; `no-referrer` on pages with tokens in the URL | No leaked URLs |
| `Cross-Origin-Opener-Policy` | `same-origin` where no popup sign-in needs otherwise | Window isolation |

Report a missing header as hardening. It is a vulnerability only with a path that depends on it.

## Payloads for local verification

```text
SQL        ' OR '1'='1     1; SELECT 1     sort=constructor
HTML       <img src=x onerror=alert(1)>     "><svg onload=alert(1)>
URL        javascript:alert(1)     //evil.example     /\evil.example
Shell      ; id     $(id)     --output=/tmp/x
Template   {{7*7}}     ${7*7}
CSRF       plain HTML form on another origin, submitted with the victim's cookie
```

Pass means the payload comes back as literal text, the row count does not change, and nothing executes.
