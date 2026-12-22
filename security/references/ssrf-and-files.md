# Server-side requests, uploads, and parsers

Read when: The server fetches a URL someone else influenced (webhooks, previews, imports, image proxies, PDF rendering), or accepts files, archives, XML, or images.

## SSRF: the server as someone else's browser

Your server can reach things the attacker cannot: cloud metadata, internal admin panels, databases, `localhost`. Choose the first option that fits.

| Option | When |
| --- | --- |
| Do not fetch a user's URL at all; accept an upload or an id | Often possible, always safest |
| Exact allowlist of hosts | You know the providers in advance |
| Outbound proxy that only allows public addresses | Several services need it, or a browser renders the page |
| Checked connection in code, as below | Arbitrary public URLs are the feature |

Filters on the URL text fail. `http://2130706433/`, `http://0x7f.1/`, and `http://[::ffff:127.0.0.1]/` are all this machine, and a hostname can resolve to a public address during the check and a private one during the request. The check has to happen on the address the socket will use:

```javascript
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { lookup } from 'node:dns';
import { BlockList, isIP } from 'node:net';

const blocked = new BlockList();
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
]) blocked.addSubnet(net, bits, 'ipv4');

const publicV6 = new BlockList();                 // global unicast only, minus the ranges below
publicV6.addSubnet('2000::', 3, 'ipv6');
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) blocked.addSubnet(net, bits, 'ipv6');

export function isPublic(address) {
  if (isIP(address) === 4) return !blocked.check(address, 'ipv4');
  if (isIP(address) === 6) return publicV6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
  return false;
}

// The socket connects to exactly the addresses checked here, so a second DNS answer cannot swap them.
function publicLookup(hostname, options, callback) {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || !addresses.every(a => isPublic(a.address))) return callback(new Error('Address not allowed'));
    return options.all ? callback(null, addresses) : callback(null, addresses[0].address, addresses[0].family);
  });
}

export function safeGet(input, { maxBytes = 5_000_000, timeout = 10_000 } = {}) {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('URL not allowed');
  if (url.port && !['80', '443'].includes(url.port)) throw new Error('Port not allowed');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host) && !isPublic(host)) throw new Error('Address not allowed');   // literals skip DNS lookup
  return new Promise((resolve, reject) => {
    const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
    const req = send(url, { lookup: publicLookup, agent: false, signal: AbortSignal.timeout(timeout) }, res => {
      const chunks = [];
      let size = 0;
      res.on('data', chunk => {
        size += chunk.length;
        if (size > maxBytes) req.destroy(new Error('Response too large'));
        else chunks.push(chunk);
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}
```

This version was run against decimal, hexadecimal, IPv6, mapped, and metadata addresses, and refused them all. Its limits:

- Redirects are not followed. To follow them, pass each `Location` through `safeGet` again, at most three times.
- Compressed bodies are returned as sent. If you decompress, bound the output size too.
- It protects this function only. A PDF renderer or headless browser makes its own connections and needs a network rule.
- `fetch` ignores a `lookup` option; do not paste the policy into it and assume it works.
- Block the metadata address at the network level as well, and require the cloud provider's token-based metadata version.

Never return the upstream error or body verbatim to the user who gave the URL. Timing and error text let them map the internal network.

## Uploads

1. Cap the size while streaming, before the body is in memory. Cap the count and rate per user.
2. Decide the type from the content, against a short allowlist. The extension and `Content-Type` are chosen by the sender.
3. Generate the stored name. Keep the original only as a display string, and encode it when shown.
4. Store in object storage or outside the web root, where nothing executes.
5. Serve from a separate domain where possible, with a fixed `Content-Type`, `X-Content-Type-Options: nosniff`, and `Content-Disposition: attachment` for anything that is not a plain image.
6. Authorize every download. An unguessable URL is a password that gets pasted into chats.
7. Re-encode images. It removes embedded scripts and location metadata.

| File | Particular danger |
| --- | --- |
| SVG | It is a document with scripts. Serve as a download, sanitize, or convert to PNG |
| HTML, XML, PDF | Can run script or fetch resources when opened from your origin |
| Office files, CSV | Cells beginning with `=`, `+`, `-`, or `@` run as formulas when an export is opened. Prefix them with an apostrophe |
| ZIP, TAR | Paths such as `../../app/config`, symlinks, and small files that expand to gigabytes |
| Very large images | A few kilobytes can decode to billions of pixels. Check dimensions before decoding |

## Paths

Join, resolve, then compare. Checking for `..` in the text misses encodings and absolute paths.

```javascript
import { realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';

export async function insideRoot(root, name) {
  const base = await realpath(root);
  const target = await realpath(resolve(base, name));   // follows symlinks; throws if missing
  const path = relative(base, target);
  if (!path || path.startsWith('..') || isAbsolute(path)) throw new Error('Path not allowed');
  return target;
}
```

A lookup by database id with a stored path avoids the question entirely.

## Parsers

- XML: turn off external entities and DTDs.
- YAML: the safe loader only.
- `pickle`, PHP `unserialize`, and Java native serialization on untrusted data are code execution. Use JSON and validate it.
- Run document and media converters in a container with no network, a time limit, and a memory limit. Keep them patched; they parse hostile input for a living.
- Regular expressions with nested repetition can hang on crafted input. Bound the input length first.
