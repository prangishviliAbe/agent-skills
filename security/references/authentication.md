# Authentication and sessions

Read when: Building or reviewing sign-in, sign-up, password reset, email change, MFA, passkeys, OAuth, session handling, JWTs, or API keys.

Use the framework's maintained authentication library if there is one. Most serious flaws are in the flows around the login form: reset, email change, account linking, and "remember me".

## Flows

| Flow | What must hold |
| --- | --- |
| Sign-in | Limits per account and per source address. The same message and similar timing for an unknown user and a wrong password. A new session id after success |
| Sign-up | Email ownership proven before it grants anything, including access by email domain |
| Password reset | Random token of at least 128 bits, stored hashed, single use, about 30 minutes, tied to one account. The response never reveals whether the account exists. Success ends other sessions |
| Reset link | Built from configured site URL. If it is built from the `Host` header, an attacker can have the victim's token sent to their own domain |
| Email change | Password or recent sign-in required. New address confirms, old address is told and can undo |
| MFA | Enforced by the server on every path that creates a session, including reset, OAuth, and recovery. Codes limited in attempts and used once |
| Passkeys | Challenge from the server, single use; origin and relying-party id verified by a maintained library |
| Sign-out | Session ended on the server. Clearing the cookie leaves a stolen copy working |
| Deactivation | Takes effect on the next request, not when the token expires |

## Passwords

Hash with argon2id, scrypt, or bcrypt through a maintained library, at its current recommended cost. bcrypt ignores input past 72 bytes. Allow long passwords and paste, require at least 8 characters (more without MFA), and check against known-breached lists. Composition rules and scheduled expiry make passwords worse.

## Sessions and cookies

```http
Set-Cookie: __Host-session=<random>; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=1209600
```

The `__Host-` prefix makes the browser refuse the cookie unless it is Secure, has `Path=/`, and has no `Domain`. That stops a compromised subdomain from planting one. Store sessions on the server so they can be revoked. Give them both an idle limit and an absolute one. Ask for recent authentication before changing credentials, payout details, or roles.

Do not keep session tokens in `localStorage`: any script on the page can read them.

## JWT

Use one when several services must verify identity without a shared store. For one web application, a server-side session is simpler and revocable.

- Fix the accepted algorithm in the verifier. Never take it from the token header.
- Check signature, `exp`, `iss`, and `aud`. A token for another service of the same issuer must fail here.
- Short life for access tokens. Refresh tokens rotate on each use, and reuse of an old one revokes the family.
- Decoding is not verifying. Look for `jwt.decode` where `verify` was meant.
- The payload is readable by anyone who holds it.

## OAuth and sign-in with a provider

| Check | Attack it stops |
| --- | --- |
| Authorization code flow with PKCE | Stolen code |
| `state` bound to the browser session | Victim logged into the attacker's account |
| `nonce` checked in the ID token | Replay |
| Exact match for `redirect_uri` | Code sent to an open redirect |
| Account keyed on the provider's subject id, not the email | Email reused or changed at the provider |
| Linking by email only if the provider says it is verified, and only after proving control of the existing account | Account takeover by registering the victim's email elsewhere |

## API keys and machine access

Show once. Store a hash and a short visible prefix so the owner can tell keys apart. Scope them, let them expire, record last use, and make revocation immediate. Compare in constant time:

```javascript
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function createApiKey() {
  const secret = randomBytes(32).toString('base64url');
  return { key: `app_${secret}`, prefix: secret.slice(0, 6), hash: createHash('sha256').update(secret).digest('hex') };
}

export function matches(presented, storedHash) {
  const actual = createHash('sha256').update(presented.replace(/^app_/, '')).digest();
  return timingSafeEqual(actual, Buffer.from(storedHash, 'hex'));   // both are always 32 bytes
}
```

A fast hash is right here because the key itself is random. It is wrong for passwords.

## Verify

```text
Reset token used twice                     second use fails
Reset requested for an unknown email       same response as for a known one
Session cookie copied, then user signs out copied cookie fails
Password changed on device A               device B is signed out
20 wrong codes in a row                    locked or slowed, on the server
OAuth callback with a missing state        refused
Host header set to another domain          reset link still points at the real site
MFA user signs in through the reset flow   still asked for the second factor
```
