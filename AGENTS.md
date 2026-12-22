# Repository conventions

This repository contains portable agent skills. A skill must be useful in any runtime that can read Markdown: Codex, Claude Code, Antigravity, editor rules, or a custom harness.

## Layout and portability

```text
<skill-name>/
├── SKILL.md            # required entrypoint and routing
├── agents/openai.yaml  # required Codex UI metadata; other runtimes ignore it
├── references/         # optional conditional depth
└── scripts/            # zero-dependency tools the skill tells the agent to run
```

- Keep each skill folder self-contained. Installation is folder-by-folder, so do not link to another skill or to repository-level files from `SKILL.md` or its references.
- The folder name and frontmatter `name` must match. Use lowercase hyphenated names of at most 64 characters.
- Use only `name` and `description` in `SKILL.md` frontmatter. Write the description after the skill exists; it should identify the real requests and artifacts that should trigger it.
- End every `SKILL.md` with this exact attribution, after its content:

  ```markdown
  Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
  ```

## Write for decisions, not ceremony

- State non-obvious outcomes, constraints, and decision criteria. Do not explain capabilities an agent already has.
- Preserve the user's product, authorization, scope, and existing stack. Do not turn a focused request into a redesign, audit, migration, or deployment.
- Match specificity to risk. Use firm rules for real invariants; leave implementation choices open where several approaches are sound.
- Put conditional or format-specific detail in a routed reference. Keep an entrypoint under 220 body lines because it must be useful before the agent knows which branch applies.
- Use examples only when they clarify a decision or a failure mode. Label examples and starting ranges as examples; do not misrepresent them as universal standards.
- Quantify a requirement only when the number changes a decision, and cite or contextualize version-sensitive thresholds.
- State what evidence supports completion. Let agents mark irrelevant checks as not applicable and unavailable checks as unverified; do not require fabricated testing or boilerplate reports.
- Keep a completed skill readable: direct prose, tables for genuinely repeated decisions, and no ritual headings or duplicate checklists.

## Content standard

- Write instructions as positive, imperative decisions with the reason in a short clause. Put corrections of common mistakes in "belief, reality" or "failure, correct move" tables instead of long hedged paragraphs.
- Every reference opens with a "Read when" line and contains at least one concrete artifact: code, a command, a template, or a decision table. Prefer a worked example to a description.
- Check code before committing it. Run the snippets that can run, and syntax-check the rest. Fence every block with a language; add `partial` after the language (for example `bash partial`) for an illustrative fragment with placeholders. The validator parses JSON, YAML, JavaScript, and TypeScript blocks that are not `partial`.
- Write `description` as a folded scalar (`description: >-`): a plain scalar breaks on `: `. Include the real requests that should trigger the skill, including near-miss phrasing, within 1024 characters and without angle brackets.
- Time-sensitive facts (versions, browser support, defaults) say how to verify them against the installed version or current documentation.
- Keep the evidence vocabulary consistent: Verified, Inferred, Assumed, Not run.
- Design-facing skills name the generated-looking patterns they forbid and pair each with a replacement that requires a decision. A ban without a replacement produces a blank default.
- A script in a skill is there because the agent cannot get the same answer as reliably by reading. It measures, runs, or calculates.

## Bundled scripts

- Plain Node 22 or newer, no dependencies, and imports only from `node:` or its own folder. Skills are installed one folder at a time.
- Print a short usage line and exit with 2 on bad input. Exit with 1 only where the skill says so, such as `--strict` or found secrets.
- Describe output as measurements or leads, never as a verdict, and say in the skill what the script cannot see.
- Export the working functions and guard the command-line part, so that tests can import them.
- Never print a secret. Tools that send requests refuse hosts other than this machine.
- `browser.mjs` exists in three skills as identical copies. Change one, copy it to the others; a test compares them.
- Add a case to `tests/tools.test.mjs`, or to `tests/browser.test.mjs` if it renders a page. Test keys are assembled at run time so that the repository contains nothing that looks like a leak.
- If a reference prints a function whose mistakes would be costly, run it in `tests/snippets.test.mjs`. That suite extracts the code from the Markdown, so the page and the test cannot drift apart.

## References and metadata

- Link every reference from the entrypoint or another reachable reference. Keep references task-specific and maintained.
- `agents/openai.yaml` needs nonempty `interface.display_name`, `interface.short_description`, and `interface.default_prompt`. The default prompt must invoke the matching `$skill-name`.
- Preserve existing metadata or policy fields unless the change requires them. Do not disable implicit invocation unless the user explicitly asks for an explicit-only skill.

## Validation and evaluation

Run this before committing:

```bash
npm run check
```

It runs the structural validator and the tests for the validator, both installers, the bundled scripts, and selected code from the references. Browser tests are skipped where no Chrome, Edge, or Chromium is found; set `CHROME_PATH` to point to one. The validator checks YAML, metadata, reachable local resources, self-containment, mentioned scripts, the syntax of JSON, YAML, JavaScript, and TypeScript blocks, and attribution. None of this proves that an agent follows a skill well.

For substantial instruction changes, use the manual scenarios in `tests/evals/` with an independent evaluator. Give the evaluator the skill, its task input, and only the necessary fixture. Keep the rubric until after the response; record what actually ran. Do not call a scenario an executed test merely because it was added to the repository.

## Installation changes

Validate the matching skill folder before changing installation behavior. Both installers stage and content-check every source folder before replacing any matching destination folder, retain prior versions in `.agent-skills-backups`, and restore the destination after an error. Keep that behavior covered by tests on Bash and PowerShell.
