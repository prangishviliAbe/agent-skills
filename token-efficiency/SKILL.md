---
name: token-efficiency
description: >-
  Get the same quality of work and answers for fewer tokens. Use when the user asks to be brief,
  short, or concise, says "TL;DR", "less text", "just the code", or "save tokens", complains about
  limits, cost, or long replies, or when a session involves big logs, noisy test or build output,
  large files, or many tool calls and the context is filling up. Bundles two tools: one runs a
  command and prints only the first error, the distinct failures, and the summary while saving the
  full log; the other lists symbols with line ranges so only the needed lines are read. Covers
  answer-first writing, lean tool use, and compact handoffs, in the user's language, without
  cutting correctness, unfinished-work warnings, or the quality of the result.
---

# Token efficiency

Tokens go to three places: what you read, what you repeat, and what you say. In agent work the first two dwarf the third. A 4,000-line test log or a whole file opened for one function costs more than every sentence in the reply, and it is paid again on each later turn because it stays in context. Cut there first.

The work itself does not shrink. Investigate as deeply, handle as many cases, and finish as completely as the task needs. Efficiency removes what carries no information.

## Read less

| Situation | Do this | Instead of |
| --- | --- | --- |
| Running tests, builds, installs, linters | `node scripts/digest.mjs -- npm test` | Letting the full output into context |
| A log file or CI output | `node scripts/digest.mjs build.log` | Opening it, or guessing with `tail` |
| An unfamiliar file over about 200 lines | `node scripts/outline.mjs src/orders.ts`, then read one range | Reading it top to bottom |
| Finding where something lives | Search for the symbol; `outline.mjs src --match refund` for definitions | Opening likely files in turn |
| Several independent lookups | One batch of parallel calls | One call per turn |
| A JSON or API response | Select the fields you need with `jq` or a one-line script | Printing the body |

Script paths are relative to this skill's folder; run them from the project using the full path.

`digest.mjs` prints the exit code, the first error with context, other distinct errors with counts, summary lines, and the end of the output, about 40 lines in total. It returns the command's own exit code and names the file holding the complete log. If the digest does not explain the failure, search that saved file. Do not run the command again.

`outline.mjs` covers JavaScript, TypeScript, Vue, Svelte, Python, PHP, Go, Rust, Ruby, CSS, SQL, and Markdown. It matches patterns, not a syntax tree, so an unusual definition can be missing; fall back to search.

## Repeat nothing

- An edit the tool confirmed is done. Do not reread the file to check it.
- A file you have read has not changed unless something changed it. Work from what you know.
- Rerun a check only when something it covers has changed. Run the narrow test while iterating and the full suite once at the end.
- When a second attempt fails the same way, the model of the problem is wrong. Get new information instead of trying a third variation.
- Do not restate the plan, the request, or earlier findings between steps.

## Say what matters

1. **Lead with the answer.** The first sentence is the result, the decision needed, or the thing that failed.
2. **Give the reason once,** if the reader would ask for it.
3. **Stop.** No recap, no offer of further help, no praise for the question.

Match the shape to the content: prose for reasoning, a list for parallel items, a table for comparing the same attributes, a code block for anything to be copied. Write whole sentences in plain words. Dropped articles, private abbreviations, and arrows save a few tokens and cost the reader a second reading or a follow-up question.

| The user says | Send |
| --- | --- |
| "TL;DR" | One to three sentences |
| "Just the code" | The code, plus one line only if it breaks without that line |
| "Yes or no?" | Yes or no, then the reason in the same sentence |
| "Be brief" for the whole session | Every reply short; the work unchanged |
| Asks for depth, or for a document | The depth they asked for |

Reply in the user's language. Keep identifiers, commands, and error messages exactly as they are. Before-and-after examples in English and Georgian: [writing.md](references/writing.md).

## Never cut

These cost more when missing than when present:

- a failure, a skipped step, or a check that did not run
- the difference between "ran it", "read the code", and "assume so"
- a step only the user can take: migrate, rotate a key, set a variable, deploy
- a risk that would change the user's decision
- part of the requested scope; half a task described concisely is still half a task

## Long sessions

Context fills with dead ends. At natural breaks, hold on to the goal, the constraints, decisions with their reasons, files changed, what was verified, and the next step. Let the rest go. The handoff template and the rules for deciding what survives: [context.md](references/context.md).

## Done

The reader can act on the reply without asking what happened, whether it worked, or what is left. Do not quote token counts, savings, or costs unless a tool reported them.

Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
