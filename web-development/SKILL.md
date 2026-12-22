---
name: web-development
description: >-
  Build, fix, review, and ship web software in the project's own stack: React, Next.js, Vue, Svelte,
  TypeScript, Node, Python, PHP, WordPress and WooCommerce, REST and GraphQL APIs, SQL and
  migrations, payments, webhooks, integrations, tests, CI, and deploys. Use to implement a feature,
  find why something is broken or flaky, speed up a slow page or query, review a diff, upgrade a
  framework, or for loose requests such as "make this work", "why does this fail", or "finish this".
  Bundles a project brief that prints installed versions, commands, conventions, and environment
  names in one step, and a local race tester that shows whether an action is safe when it is sent
  twice. Reads before writing, reproduces before fixing, uses the installed version's real API, keeps
  rules on the server and in the database, and proves the result by running it.
---

# Web development

The request is finished when the behavior the user wanted has been seen working in their project, including the ways it can fail. Written code that has not run is a guess with good formatting.

## 1. Get oriented

```bash
node scripts/project-brief.mjs .
```

Run it from the project, using this skill's full path. In one step it prints the installed versions (not the ranges in `package.json`), scripts, instruction files, layout, data layer, environment variable names, CI commands, and uncommitted work. Then read, in this order: the instruction files it lists, the code on the path you will change, and the nearest existing example of the same kind of thing. That example is the specification for style, error handling, and file placement.

Uncommitted changes you did not make belong to the user. Work around them.

## 2. Pin down the target

- **Bug:** reproduce it first and keep the reproduction. If you cannot, collect evidence until you can. The method is in [debugging.md](references/debugging.md).
- **Feature:** write one sentence for what a user can do afterwards, and one for each way it can fail. If the request leaves room, take the reading that fits the existing product, say which one you took, and continue. Ask only when the readings lead to different work and the repository cannot settle it.
- **Slow:** measure before touching anything. See [performance.md](references/performance.md).
- **Review:** see [review-and-ship.md](references/review-and-ship.md).

## 3. Build it whole and nothing else

Whole means input validation, permission, failure handling, the empty, loading, and error states, and the migration are part of the change. Nothing else means no refactor on the way past, no dependency for ten lines of code, and no framework migration inside a bug fix. Mention what you noticed; do not do it unasked.

**Use the API that is installed.** Frameworks change faster than memory. For routing, caching, ORM, or SDK calls, read the types in `node_modules` or the documentation for that exact version. If a name does not autocomplete, it does not exist.

**Put each rule where it cannot be skipped:**

| Rule | Belongs in | Not only in |
| --- | --- | --- |
| Who may do this, and to which record | The handler or action, and its query | Page redirects, middleware, hidden buttons |
| What shape the input has | A runtime schema at the entry point | TypeScript types |
| Uniqueness, limits, balances | Database constraints and conditional writes | A check before the write |
| Totals and prices | Server calculation from stored data | Values sent by the client |
| Secrets | Server environment | Anything prefixed `NEXT_PUBLIC_` or `VITE_` |
| "Only once" | An idempotency key with a unique constraint | A disabled button |

**Decide what happens on failure** for every call that leaves the process: its timeout, whether it may be retried, what the user sees, and what state is left behind. An empty `catch` is a decision to lie to the user.

## 4. Run it

| Changed | Prove it by |
| --- | --- |
| Any code | Type check, lint, and the tests that cover it |
| An endpoint or action | A real request: valid, invalid, signed out, and someone else's record |
| Something that must happen once | `node scripts/race.mjs http://localhost:3000/api/redeem --n 20 --body '{"code":"X"}'`, then count the rows |
| A migration | Running it on a copy with data, and running the old code against the new schema |
| Anything visible | Opening it at phone and desktop width with long and missing content |
| A bug fix | The reproduction passing now, and a test that failed before |

`race.mjs` sends simultaneous requests and refuses any host that is not this machine.

If a check fails, read the first error and fix the cause. Do not edit a test to match broken behavior, and do not silence a type error with a cast.

## 5. Finish what is visible

An interface that works but looks unfinished is unfinished. Use the project's components and tokens, cover every state, keep keyboard use and focus intact, and check it rendered. Rules and code: [interface.md](references/interface.md).

## 6. Report

State what now works, what you ran and its result, what you did not run, and what the user has to do (migrate, set a variable, redeploy). A failing or skipped check goes at the top. Commit, push, or deploy only when asked.

## Traps

| Tempting | Better |
| --- | --- |
| Fixing the line in the stack trace | Asking how the bad value got there |
| Adding `?.` or a default until the error stops | Finding why it is missing |
| `useEffect` to keep two pieces of state in sync | Deriving one from the other |
| `any`, `@ts-ignore`, `eslint-disable` | Fixing the type or the code |
| Retrying everything on error | Retrying only what is safe to repeat |
| "It should work now" | Running it |
| Rewriting a file to change three lines | A diff someone can review |
| Three failed variations of one idea | Stopping, and testing the assumption underneath |

## References

| Task | Read |
| --- | --- |
| Something is broken, flaky, or works only on one machine | [debugging.md](references/debugging.md) |
| React, Next.js, Vue, or Svelte code: state, effects, forms, server rendering, caching | [frontend.md](references/frontend.md) |
| Endpoints, validation, errors, pagination, jobs, webhooks, payments | [api.md](references/api.md) |
| Schema, queries, indexes, transactions, migrations | [database.md](references/database.md) |
| Building or styling interface code | [interface.md](references/interface.md) |
| Slow pages, slow endpoints, bundle size | [performance.md](references/performance.md) |
| Themes, plugins, blocks, WooCommerce | [wordpress.md](references/wordpress.md) |
| What to test and how | [testing.md](references/testing.md) |
| Reviewing a diff, upgrading, deploying | [review-and-ship.md](references/review-and-ship.md) |

Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
