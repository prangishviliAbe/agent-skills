# Secrets, encryption, and personal data

Read when: Handling credentials, choosing cryptography, storing personal or payment data, or reviewing logs and error messages.

## Secrets

| Rule | Check |
| --- | --- |
| Not in the repository, image, or client bundle | `secret-scan.mjs --history`; search the built client files for the key's prefix |
| Never behind a public prefix | `NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`, and `REACT_APP_` values are shipped to every browser |
| One per environment | A preview deployment with production keys is production |
| Least privilege | A key that only sends mail cannot read contacts |
| Rotatable without a release | Accept the old and new value during the change |
| Validated at startup | The app refuses to start without it, rather than failing on the first payment |

Prefer short-lived credentials issued by the platform (workload identity, OIDC from CI) to long-lived keys. A secret that does not exist cannot leak.

## Cryptography

Use the platform's high-level functions. Do not combine primitives yourself.

| Need | Use | Not |
| --- | --- | --- |
| Password storage | argon2id, scrypt, or bcrypt | SHA-256, MD5, any fast hash |
| Random tokens | `crypto.randomBytes`, `getRandomValues`, `secrets`, `random_bytes` | `Math.random`, timestamps, `uniqid` |
| Encrypting data | AES-256-GCM or a library such as libsodium | ECB, CBC without authentication |
| Integrity between services | HMAC-SHA-256 | A hash of secret plus message |
| Comparing secrets | Constant-time comparison | `===` |

Authenticated encryption with room for key rotation:

```javascript
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// keys: { v1: Buffer(32), v2: Buffer(32) }. context ties the value to its row, so it cannot be moved.
export function seal(plain, keys, current, context) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keys[current], iv).setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [current, iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), data.toString('base64url')].join('.');
}

export function open(sealed, keys, context) {
  const [version, iv, tag, data] = sealed.split('.');
  if (!Object.hasOwn(keys, version)) throw new Error('Unknown key version');
  const decipher = createDecipheriv('aes-256-gcm', keys[version], Buffer.from(iv, 'base64url'), { authTagLength: 16 })
    .setAAD(Buffer.from(context)).setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}
```

Never reuse an IV with the same key. Keep the keys away from the data they protect: encryption with the key in the same database stops nobody who has the database.

## Personal data

1. Do not collect what the feature does not need. It is the only control that never fails.
2. Know where it goes: analytics, error trackers, support tools, AI providers, spreadsheets.
3. Set a retention period and a job that enforces it, including backups and exports.
4. Deleting a user covers files, search indexes, caches, and third parties.
5. Mask in the interface by default. Record who viewed or exported sensitive records.

Card numbers belong to the payment provider. If they touch your server, you have taken on obligations you do not want.

## Logs and errors

- Log the event, the actor's id, the object's id, the result, and a request id. Leave out passwords, tokens, cookies, authorization headers, full bodies, and card or identity numbers.
- Redact in the logger, by field name, so that a new call site is covered.
- Clients get a stable error code and the request id. Stack traces, SQL, and paths stay on the server.
- Record sign-ins, failed sign-ins, permission changes, exports, key creation, and refunds. These are what you will need after an incident.
- Encode user values before writing them; a line break in a username can forge a log entry.

**Fail closed.** When the permission service times out, the signature library throws, or the configuration is missing, the answer is no. Look for `catch` blocks that log and continue.
