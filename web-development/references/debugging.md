# Debugging

Read when: Something is broken, intermittent, slow for unclear reasons, or behaves differently between machines, or when a first fix did not work.

Debugging is narrowing. Each step should cut the space of possible causes, ideally in half. A step whose result would not change your mind is not worth taking.

## The loop

1. **Reproduce.** Find the shortest sequence that shows it. Write it as a command or a failing test, because you will run it many times.
2. **State what you expected, and why.** Often the expectation is the bug.
3. **Locate the boundary.** Find a point where the data is still right and a later one where it is wrong. Check the middle. Repeat until the two are adjacent lines.
4. **Say the cause in one sentence** that explains every symptom, including why it worked before and why only for some people. If the sentence does not cover a symptom, it is not the cause.
5. **Predict.** "If this is right, then changing X gives Y." Test the prediction before writing the fix.
6. **Fix the cause.** Then ask where else the same mistake exists.
7. **Keep the reproduction** as a regression test. Confirm that it fails without the fix.

After two failed fixes, stop editing. The assumption both fixes shared is probably false. List what you know from observation and what you only believe, and test the beliefs.

## Reading errors

- The first error in the log is the cause more often than the last.
- Read the whole message. The useful part is often in the `cause`, the second line, or the response body, not the status text.
- In a stack trace, find the highest line in the project's own code, then ask who passed it that value.
- Search the exact message, minus variable parts, in the project first, then in the dependency's source.

## Finding the boundary

| Tool | Use |
| --- | --- |
| Network panel or `curl -i` | Splits client from server in one step. Is the response right? |
| `git bisect run <command>` | It worked in an older commit and you have a command that fails |
| Swap one part for a constant | Is it the data or the code? |
| Same request, different user | Is it permissions or data? |
| Logging at both sides of a call | Values, types, and a request id. Remove it afterwards |
| The query, run directly in the database | Splits the ORM from the data |

```bash partial
git bisect start HEAD <last-good-commit>
git bisect run npm test -- --run src/cart.test.ts
git bisect reset
```

## Symptoms and usual causes

| Symptom | Look at |
| --- | --- |
| Works locally, fails in production | Environment variables, build-time versus runtime values, case-sensitive file names, a cache, a different Node or PHP version, missing migration |
| Fails the first time, works on refresh | Race on load, cold cache, uninitialized client |
| Works alone, fails in the test suite | Shared state, leaked mocks, test order, real time |
| Fails one run in twenty | Missing `await`, unordered query results, timeouts, time zones, random ids |
| Fails at midnight, or for users abroad | Dates stored or compared without a zone; DST |
| Old data after a save | Cache not invalidated, stale closure, replica lag, the wrong query key |
| Hydration mismatch | `Date`, `Math.random`, `window`, locale formatting, invalid HTML nesting, a browser extension |
| Infinite loop of renders or requests | An effect that sets its own dependency; a new object or function on every render |
| 401 or 403 only sometimes | Token expiry, clock skew, a cookie's `SameSite` or domain, several instances with different keys |
| CORS error | Usually a server error or redirect behind it. Look at the actual response first |
| Works in Chrome, not Safari | Date parsing, `100vh`, cookies in cross-site contexts, regex features, autoplay |
| Out of connections or memory over time | Client created per request, listeners not removed, unbounded cache |
| "undefined is not a function" after an upgrade | Changed exports. Read the changelog for that major version |

## Intermittent failures

Do not add a retry or a sleep. Make it fail more often instead: run it 100 times, run it in parallel, slow the network or CPU, add a delay on one side of the suspected race. Once it fails reliably, it is an ordinary bug. For timing in tests, wait for the condition, not for a duration.

## Only in production

Read-only first: logs around one failing request, a recent deploy, configuration changes, dependency status pages. Correlate by request id and time. If a release caused it, rolling back is usually faster and safer than fixing forward; say so and let the owner decide. Add the log line that would have answered the question, so that the next occurrence does.

## When it cannot be reproduced

Say that. Give the evidence, the most likely cause with the reasoning, and a change that is right in any case, such as a constraint, a timeout, or a log line. Label it as unconfirmed.
