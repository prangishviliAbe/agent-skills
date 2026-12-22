# APIs, jobs, webhooks, and payments

Read when: Building or changing an endpoint, server action, background job, webhook, third-party integration, or payment flow.

## Order inside a handler

1. Identify the caller.
2. Parse the input with a schema that limits size, length, and range. Reject unknown fields on writes.
3. Load the record with the caller's scope in the query.
4. Check the rule for this action.
5. Change state in one transaction.
6. Do external work after the commit, or through an outbox.
7. Return the fields the client needs.

## Errors

Expected failures are part of the interface. Give them stable codes that the client can act on.

```json
{
  "error": {
    "code": "coupon_expired",
    "message": "This coupon expired on 1 December.",
    "field": "coupon",
    "requestId": "req_8fk2"
  }
}
```

| Status | Meaning |
| --- | --- |
| 400 or 422 | The input is wrong; say which field |
| 401 | Not signed in |
| 403 | Signed in, not allowed, and may know that it exists |
| 404 | Missing, or not theirs |
| 409 | Conflicts with current state: already used, edited by someone else |
| 429 | Too many requests; send `Retry-After` |
| 500 | Our fault. Log everything, tell the client only the request id |
| 502, 503, 504 | A dependency failed; may be retried |

Never return 200 with an error inside. Never forward a database or provider message to the client.

## Lists

Always limit. Sort by something unique, adding the id as the last key, or rows repeat and vanish between pages. Use a cursor for data that changes while people page through it: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 51`, where the extra row tells you whether there is a next page. An exact total over a big table is expensive; ask whether anyone needs it.

## Calling other services

| Decide | Default |
| --- | --- |
| Timeout | Always set. 5 to 10 seconds, shorter inside a page render |
| Retry | Only for network errors, 429, and 5xx, and only if repeating is safe. Two or three times with growing, randomized delays, respecting `Retry-After` |
| Result unknown | A timeout on a write means it may have happened. Repeat with the same idempotency key or query the state |
| Down for a while | A queue, a cached value, or an honest message |
| Response shape | Parse it with a schema. Their API will change |

```javascript
export async function callWithRetry(send, { attempts = 3, base = 300, timeout = 8000 } = {}) {
  for (let attempt = 1; ; attempt += 1) {
    let wait = base * 2 ** (attempt - 1) * (0.5 + Math.random());
    try {
      const response = await send(AbortSignal.timeout(timeout));
      if (response.status !== 429 && response.status < 500) return response;
      if (attempt === attempts) return response;
      const after = Number(response.headers.get('retry-after'));
      if (after > 0) wait = Math.min(after * 1000, 30_000);
      await response.body?.cancel();
    } catch (error) {
      if (attempt === attempts) throw error;
    }
    await new Promise(done => setTimeout(done, wait));
  }
}
```

Use it for reads, and for writes that carry an idempotency key created once, outside the function.

## Idempotency

The client creates a key per intention, not per request. The server stores the key under a unique constraint together with a hash of the request and the response.

```sql
CREATE TABLE idempotency_key (
  account_id   uuid        NOT NULL,
  key          text        NOT NULL,
  request_hash text        NOT NULL,
  status       int,
  response     jsonb,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, key)
);
```

Insert first with `ON CONFLICT DO NOTHING`. If the row was inserted, do the work and save the response in the same transaction. If not, return the stored response, answer 409 when it is still in progress, and 422 when the hash differs. Remove old keys on a schedule.

## Webhooks

1. Read the raw body, verify the provider's signature with its library, then parse.
2. In one transaction: insert the event id into a table with a unique constraint, apply the change, and add follow-up work to an outbox.
3. Answer 2xx quickly. Slow work goes to a job. If your processing failed, answer 5xx so the provider tries again.
4. Handle repeated and out-of-order events. The event says something changed; when order matters, fetch the current state from the provider.

Marking an event as processed before the change commits loses it forever when the change fails.

## Jobs and email

Assume every job runs at least twice and sometimes much later. Make it safe to repeat, pass ids and not whole records, recheck that the work is still wanted, limit attempts, and put what keeps failing somewhere a person will see. Never call an external service inside an open database transaction.

The outbox: write a row describing the message in the same transaction as the change, and let a worker send it. This removes the case where the order is saved and the email lost, or the email sent and the order rolled back.

## Payments

Money is an integer in minor units with its currency. The server computes the amount. Fulfil on the verified provider event, not on the success page. Test the declined card, the abandoned payment, the double click, the late webhook, the refund, and the partial refund with the provider's test mode.

## Changing an API people use

Adding an optional field is safe. Renaming, removing, narrowing, or changing a default is not. Add the new form, move the callers, watch the use of the old one drop to zero, and then remove it.
