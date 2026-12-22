# Writing short without losing meaning

Read when: Drafting a final message, status update, review, or commit text, or when a reply feels long and it is unclear what to cut.

## Cutting order

Cut from the top of this list and stop when the message is short enough. Never reach the last row.

| Order | Cut | Example |
| --- | --- | --- |
| 1 | Openers and closers | "Great question", "Let me know if" |
| 2 | Restating the request or the plan | "You asked me to fix the login" |
| 3 | Narration of the process | "First I looked at, then I checked" |
| 4 | The same fact said twice | A list, then a paragraph summarizing the list |
| 5 | Detail the reader can see in the diff | "Changed line 12 from x to y" |
| 6 | Options that will not be pursued | Two rejected approaches, unless the user must choose |
| Keep | Failures, limits, required actions, decisions | |

## Before and after

A finished fix, about 70 words:

```text
I've taken a look at the issue you mentioned with the checkout form. After investigating
several files, I found that the problem was in the submit handler. I've updated the code
so that it now works correctly! I also ran the tests and everything seems to be passing.
There were a few that I couldn't run, but they should be fine. Let me know if you need
anything else!
```

The same fix in about 40 words, and it says more:

```text
Checkout no longer charges twice on a double click. The submit handler created a new
payment key per click; it now reuses the order's key.

18 checkout tests pass. The 3 Stripe integration tests did not run: STRIPE_TEST_KEY is
not set here.
```

The first version hid the important sentence. "Should be fine" concealed three tests that never ran.

A question, answered and finished:

```text
Q: Can I drop the index on orders.created_at?
A: No. The monthly report filters on it, and without it that query scans all 4 million
   rows. idx_orders_legacy is unused and safe to drop.
```

## Georgian

The same rules apply. Two habits make Georgian replies longer than they need to be: verbal nouns where a verb would do, and calques of English filler.

| ნაცვლად | დაწერე |
| --- | --- |
| განვახორციელე ფაილის განახლება | ფაილი განვაახლე |
| მოხდა შეცდომის გამოსწორება | შეცდომა გასწორდა |
| აღნიშნული პრობლემის გადაჭრის მიზნით | ამის გასასწორებლად |
| გთხოვთ, გაითვალისწინოთ, რომ | (პირდაპირ ფაქტი) |
| იმედი მაქვს, ეს დაგეხმარებათ | (არაფერი) |

```text
ორმაგი ჩამოჭრა გასწორდა: ღილაკზე ორჯერ დაჭერა ახლა ერთ გადახდას ქმნის.
18 ტესტი გადის. Stripe-ის 3 ტესტი არ გაშვებულა, რადგან STRIPE_TEST_KEY აქ არ არის.
```

Keep one form of address, თქვენ or შენ, matching the user. Leave code, commands, and error text in the original language.

## Progress updates

Send one when something changed for the reader: a finding, a completed part, a blocker, a change of direction.

```text
Good:  The leak is in the image cache, not the socket code. Fixing the eviction now.
Noise: Now let me look at the next file.
```

## Reviews and findings

One finding is one short paragraph: where, what goes wrong and when, what to do. Order by consequence. If there is nothing serious, say that in the first line instead of padding the list with trivia.

```text
api/refund.ts:41  A refund retried after a timeout is issued twice, because the idempotency
key includes Date.now(). Use the refund id.
```

## Check before sending

Read only the first sentence. If the user stopped there, would they know the outcome? Then read only the last. If it is a summary or an offer, delete it.
