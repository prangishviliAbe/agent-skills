# Testing

Read when: Deciding what to test, writing tests, fixing flaky ones, or judging whether existing coverage means anything.

A test is worth keeping if it fails when the behavior breaks and stays green when only the code changes. Judge it by that, not by the coverage percentage.

## What to test

| Risk | Kind of test |
| --- | --- |
| Money, permissions, data loss | Always, including the refusals |
| A bug that happened | A regression test that failed before the fix |
| Rules with many cases: prices, dates, parsing | Fast unit tests in a table |
| Code and database together: queries, constraints | Integration tests on a real database, not a mock |
| The few journeys the business lives on: sign up, buy, pay | End to end in a browser |
| Layout, copy, a one-line wrapper | Usually look at it instead |

Do not test that the framework works, that a mock returns what you told it to, or that private function A calls private function B.

## A good test

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';

const price = ({ cents, quantity, coupon }) => {
  if (!Number.isInteger(quantity) || quantity < 1) throw new RangeError('quantity');
  return Math.round(cents * quantity * (1 - (coupon?.percent ?? 0) / 100));
};

for (const [name, input, expected] of [
  ['one item', { cents: 1999, quantity: 1 }, 1999],
  ['rounds half cents up', { cents: 1999, quantity: 1, coupon: { percent: 50 } }, 1000],
  ['full discount is free, not negative', { cents: 1999, quantity: 3, coupon: { percent: 100 } }, 0],
]) test(`price: ${name}`, () => assert.equal(price(input), expected));

test('price: refuses a zero or fractional quantity', () => {
  for (const quantity of [0, -1, 1.5]) assert.throws(() => price({ cents: 100, quantity }), RangeError);
});
```

The names read as rules. A failure says which rule broke. Inputs show only what matters to the case.

## Finding elements

Look for what a user would: role and name, label, text. `getByRole('button', { name: 'Find shipment' })` survives a restyle and fails if the accessible name disappears, which you want to know. Use a test id only when nothing visible identifies the element.

## Doubles

Replace what you do not own or cannot control: payment provider, email, clock, randomness. Fake them at the network boundary so your own client code still runs. Keep the database real. A test that mocks the thing it claims to test proves only that the mock works.

## Flaky tests

A flaky test is a bug in the test or in the product. Find out which before touching it.

| Cause | Fix |
| --- | --- |
| Waiting for time | Wait for the condition: `await expect(row).toBeVisible()` |
| Shared data | Each test creates its own records with unique keys |
| Order dependence | Run in random order until it fails, then isolate |
| Real clock or time zone | Fixed clock; run once with `TZ=Asia/Tbilisi` and once with `TZ=UTC` |
| Animations | Emulate reduced motion |
| Results without `ORDER BY` | Sort them, in the product too |
| Real network | Stub it |

Retries hide the product's race conditions. Use them only for known infrastructure noise, and count them.

## Prove the test

Break the code on purpose and see the test fail for the right reason. A test that has never failed has not been tested. Watch for tests that pass because an `await` is missing, an assertion never runs, or the suite is skipped without a database.

## Reporting

"42 passed, 3 skipped because `DATABASE_URL` is not set" is a result. "Tests pass" is not.
