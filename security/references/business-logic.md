# Business logic, races, and webhooks

Read when: Reviewing payments, credits, coupons, inventory, invitations, usage limits, approvals, or anything a user would profit from doing twice, out of order, or with a strange number.

Scanners do not find these because each request is valid. Read the rules of the business, then try to break them with ordinary requests.

## Questions to ask

| Ask | Example of the flaw |
| --- | --- |
| Who decides the price? | The client sends `amount`, or a `currency` with a weaker unit |
| What if the number is negative, zero, fractional, or huge? | Quantity of -1 creates a credit |
| What if two requests arrive together? | One coupon redeemed ten times |
| What if a step is skipped? | Confirm endpoint called without payment |
| What if the order is reversed? | Refund before capture; downgrade after using the quota |
| What if it happens again later? | The return link of a finished payment is reopened |
| What if the account changes in the middle? | Trial restarted by deleting and signing up again |
| Who approves their own request? | The requester is also the approver |
| What does a failure leave behind? | Charge succeeded, order not created |

## Races

A check followed by a write is two steps, and another request fits between them. Move the decision into the write.

```sql partial
-- Broken: both requests read 1, both continue.
SELECT uses_left FROM coupon WHERE code = $1;
UPDATE coupon SET uses_left = uses_left - 1 WHERE code = $1;

-- Sound: the database picks one winner. No returned row means it was already used.
UPDATE coupon SET uses_left = uses_left - 1
WHERE code = $1 AND uses_left > 0
RETURNING id;
```

| Rule to protect | Mechanism |
| --- | --- |
| At most N | Conditional `UPDATE ... WHERE remaining > 0 RETURNING` |
| At most one per user | Unique constraint on `(user_id, offer_id)` and handle the violation |
| Balance never negative | `CHECK (balance >= 0)` plus a conditional update in one transaction |
| Valid state changes only | `UPDATE ... WHERE id = $1 AND status = 'pending'` |
| Same request sent twice | Idempotency key with a unique constraint; return the first result |
| Read several rows, then write | `SELECT ... FOR UPDATE`, or serializable isolation with a retry |

In-memory locks and disabled buttons do not hold across tabs, retries, or a second server.

Prove it on a local server by sending the same request many times at once, then counting rows in the database. Responses can look right while the effect happened twice.

## Payments

- The server computes the total from its own catalog at the moment of charging.
- Store money as integer minor units with the currency beside it.
- Fulfil on the provider's signed event or a direct server query, never on the customer reaching the success page.
- Compare amount, currency, and order id in the event with your order.
- A timeout is an unknown result, not a failure. Retry with the same idempotency key or ask the provider what happened.
- Refunds and payouts need their own permission, a limit, and a record of who did it.

## Webhooks

```javascript
import { createHmac, timingSafeEqual } from 'node:crypto';

// Generic timestamped HMAC. Use the provider's own library when it has one: formats differ.
export function verifyWebhook({ rawBody, timestamp, signature, secret, now = Date.now(), tolerance = 300 }) {
  const age = Math.abs(now / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > tolerance) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(rawBody).digest();
  const given = Buffer.from(String(signature), 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
```

1. Read the raw bytes before any JSON parsing. Re-serialized JSON will not match the signature.
2. Verify, then parse.
3. In one transaction, insert the event id under a unique constraint and apply the effect. If the insert conflicts, answer 200 and do nothing.
4. Expect events late, repeated, and out of order. Compare versions or timestamps before overwriting newer state.
5. Return an error when your processing failed, so the provider retries.

## Abuse and cost

Limit anything that sends messages, runs a model, renders a document, or reveals whether an account exists. Count by account and by source. Bound page sizes, array lengths, string lengths, and query depth. Where a request costs you money per call, set a budget that stops it, not only an alert.
