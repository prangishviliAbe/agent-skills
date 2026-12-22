# Keeping context useful

Read when: A session is long, output is large, context is about to be compacted, or work must be handed to another session, agent, or person.

## What costs what

Everything that enters the context is sent again with each following request, although caching may discount it. So an early 30,000-token log is paid for on every turn that follows. The practical consequences:

- Filter at the source. Output that never enters costs nothing.
- Put big reads late and narrow. Locate first, then read the range.
- Prefer a script that prints a conclusion over data you will scan by eye.
- Delegate a wide search to a subagent only if the runtime has them and the user allows it. The benefit is that raw material stays outside and only the answer returns. Ask for the conclusion with file and line, not for excerpts.

## Finding the cause in a large log

1. Digest it. The first error is usually the cause; later ones are usually consequences.
2. If the first error is itself a symptom ("connection refused", "worker exited"), search backward from it for the process that should have been there.
3. Take the exact message and search the code for its fixed part, without the variable values.

```bash partial
node <skill>/scripts/digest.mjs ci.log
grep -n "relation \"users\"" ci.log | head -5
grep -rn "does not exist" src/db --include=*.ts
```

A CI summary such as "Process completed with exit code 1" names no cause. Do not stop there.

## Choosing what to keep

| Keep | Drop |
| --- | --- |
| The goal in the user's words, and every constraint they gave | Your paraphrases of them |
| Decisions and why | The discussion that led there |
| Paths, function names, and exact commands that worked | Listings and file contents you can reopen |
| What was verified and how | Passing output |
| A dead end, if someone would try it again | All other dead ends |
| Open questions and blockers | Questions already answered |

## Handoff

Write it for a reader who has none of this conversation.

```text
Goal:         what done looks like, in one or two sentences
Constraints:  what the user ruled in or out, and any permission limits
State:        branch, files changed, what works now
Verified:     command or check, and its result
Not verified: what, and why
Decided:      choice, because reason
Next:         the first concrete action
Traps:        what looks right but fails
```

Example of the two lines people most often leave out:

```text
Not verified: the migration on a copy of production data; only an empty database was used.
Traps:        `pnpm test` passes without the database because those suites skip silently.
              Set DATABASE_URL or the result means nothing.
```

## False economies

| Looks efficient | Costs more because |
| --- | --- |
| Skipping the read of a file you are about to edit | The edit is wrong and has to be redone |
| Quiet flags that also hide warnings and skipped tests | A silent skip gets reported as a pass |
| Answering from memory about a library version | One lookup is cheaper than debugging a removed API |
| Asking the user something the repository answers | It costs them a turn and their attention |
| Stopping to ask whether to continue | The user already asked for the result |
