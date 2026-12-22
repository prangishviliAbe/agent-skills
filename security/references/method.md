# Review method, threat models, and severity

Read when: Reviewing a codebase or pull request, deciding where to look first, modeling a feature that is not built yet, or assigning severity.

## Reviewing a codebase in limited time

Spend the time in this order. Each step feeds the next.

1. **Learn the model of the world.** Which roles exist, what separates one customer from another, where money moves, who the administrators are. Find the one function that returns the current user.
2. **List the entry points** with the scanner. Add what it cannot know: queue consumers, cron jobs, mobile-only endpoints, admin panels, preview deployments, old API versions.
3. **Sample for the pattern.** Read three handlers of the same kind. If all three check ownership the same way, look for the ones that differ. If none do, you have found the main problem.
4. **Follow the sinks backward.** For each query, command, or fetch built from a variable, walk back to where the variable was born. Stop when it is a constant or validated.
5. **Attack the seams.** Places where two systems trust each other: webhook to database, login provider to local account, job queue to worker, model to tool.
6. **Check the exits.** Exports, PDFs, emails, logs, error pages, and search results often skip the checks the main screen has.

## Reviewing a change

Read the diff, then the parts the diff does not show:

- A new route or action: compare its checks with its neighbors.
- A new field on a model: can the client set it? Is it returned to people who should not see it?
- A removed line: was it a check?
- A changed query: did the tenant filter survive?
- A new dependency or workflow file: see [supply-chain.md](supply-chain.md).
- A caught exception: does the request go on as if the check had passed?

## Threat model before building

One page, before the code. Fill in each line with specifics from this feature.

```text
Feature:      share a report by link
Assets:       report contents, customer names, the owner's identity
Actors:       owner, person with the link, person who guesses links, former employee
Entry points: create link, open link, revoke link, link preview bots

What could go wrong                       Decision
Link is guessed                           128-bit random token, stored hashed
Link outlives its purpose                 expires in 7 days by default, owner can revoke
Link leaks through the Referer header     Referrer-Policy: no-referrer on the shared page
Report contains rows added after sharing  link pins a snapshot
Search engines index it                   noindex header, not linked from any page
Accepted:     anyone holding the link can forward it. Stated in the share dialog.
```

Ask of each step: can someone pretend to be someone else, change data in transit or at rest, deny having done it, read what they should not, make it unavailable, or gain more rights than they had?

## Severity

| Level | Means | Examples |
| --- | --- | --- |
| Critical | No account or a trivial one, and the result is code execution, everyone's data, any account, or money | SQL injection on a public form; password reset that accepts any token |
| High | Needs an account or a condition, and crosses a user, tenant, or role boundary | Reading another tenant's invoices; stored XSS seen by administrators |
| Medium | Limited impact, unusual conditions, or a missing layer that turns another bug into a serious one | CSRF on a profile field; reset tokens that never expire |
| Low | Small information leak, or a weakness with no known path to harm | Version disclosure; a verbose error with a table name |
| Note | Good practice, no demonstrated risk | A missing header on a static page |

Adjust with reasons, not by feel. Raise it when the flaw can be used silently, at scale, or without the victim's involvement. Lower it when the attacker already needs the access it would give. A chain of two mediums that yields account takeover is reported once, as high.

## Before reporting

| Check | Because |
| --- | --- |
| Is this code reachable in production? | Dead code and test fixtures are not findings |
| Does the framework already stop it in this version? | Read the installed version's behavior, not memory |
| Who loses what? | "Uses MD5" is a fact. "Password hashes can be reversed in hours if the table leaks" is a finding |
| Is the fix buildable from the report? | The developer should not need to rediscover the problem |
| Would you defend the severity to the person who wrote the code? | Inflated severity teaches people to ignore reports |

## Coverage statement

End every review with what it covered, because silence reads as approval.

```text
Examined:     all 34 route handlers and server actions, auth configuration, two webhooks
Sampled:      6 of 19 admin pages
Not examined: mobile app, infrastructure configuration, third-party plugins
Not run:      no dynamic testing; no running environment was available
```
