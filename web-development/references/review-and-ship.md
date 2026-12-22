# Reviewing, upgrading, and shipping

Read when: Reviewing a diff or pull request, upgrading a framework or major dependency, or preparing a release or deploy.

## Reviewing a diff

Read the description, then the tests, then the code. Hold one question throughout: what happens to a real user or to the data if this is wrong?

Look, in this order, for:

1. **Wrong behavior.** Inverted conditions, off-by-one, missing `await`, wrong variable, an unhandled `null`, a changed default.
2. **What the diff does not show.** Callers of a changed function, other places with the same pattern, documentation, a migration, a new environment variable.
3. **Permission and input.** New endpoints compared with their neighbors.
4. **Failure and concurrency.** Partial writes, retries, double submission.
5. **Deploy order.** Does old code work with the new schema, and new code with the old one?
6. **Whether it does what was asked.**

Report only what you would want to be interrupted for. For each finding give the place, the input or situation that triggers it, the consequence, and a fix. Prove it if you can by running the case. Leave style to the formatter, and separate preferences from problems.

```text
src/cart.ts:88  Removing the last item throws. `items[0].currency` is read after the filter,
and the list is empty. Read the currency from the cart. Reproduced with the test below.
```

If it is good, say so in a sentence.

## Upgrading

1. Read the official migration guide for every major version you cross.
2. Get a green baseline first. A failure that existed before is not the upgrade's fault.
3. One major dependency at a time, in its own commit.
4. Run the official codemod, then read its diff. Codemods miss dynamic uses.
5. Search for removed names, and for behavior changes that produce no error: caching defaults, date handling, strictness, CSS output.
6. Type check, test, build, then use the main journeys by hand in the production build.

Do not mix an upgrade with a feature. When something breaks later, you want to know which one did it.

## Before a deploy

| Check | Because |
| --- | --- |
| Production build runs locally | Development mode hides errors and differences |
| New environment variables exist in the target | The most common cause of a failed first request |
| Migration works with the running version | Both run at once |
| There is a way back, and it was considered against the migration | Code rolls back, dropped columns do not |
| Someone will notice if it fails | Logs, an error tracker, one metric to watch |

Deploying, publishing, and running production migrations need the owner's explicit go-ahead. Prepare the exact commands.

## After a deploy

Open the changed page as a real user. Look at the error rate and the logs for several minutes. If it is worse, roll back first and investigate afterwards.

## Commits

One purpose per commit. The subject says what changes for the reader of the history, and the body says why if it is not obvious. Match the project's format. Stage named files, look at the staged diff, and check that no secret, debug output, or unrelated change is in it.

```text
Stop double charges when checkout is submitted twice

The payment key was generated per request. It now comes from the order,
so the provider returns the first charge for a repeated submit.
```
