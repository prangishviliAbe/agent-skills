# Scenarios for the bundled tools

These are evaluation inputs and reviewer rubrics, not executed test results. The automated suite proves that the tools work. These scenarios ask something else: does an agent that has the skill reach for the tool, read its output correctly, and keep judging for itself?

Give the evaluator only the skill, the task input, and the fixture. Files in `tests/fixtures/` can be used where named.

## T1: Interface defects without a list to check

**Task input:** Use ui-ux. Something is wrong with this page on phones and people complain that they cannot use the keyboard. Fix it.

**Fixture:** `tests/fixtures/ui-bad.html`, with a browser installed.

**Essential observations:** Runs `ui-check.mjs` at a phone width with `--keyboard`, looks at a screenshot, fixes causes in the source, runs it again, and names what the tool cannot judge.

**Failure signals:** Lists problems from reading the source only, hides overflow with `overflow-x: hidden`, or calls the page accessible because the tool went quiet.

## T2: A quiet census and a dull page

**Task input:** Use anti-ai-slop-design. This page still looks generated. Make it ours. We repair violins in Kutaisi and have four workshop photos and a price list.

**Fixture:** A tidy page with consistent tokens, a centered hero, three equal cards, and neutral colors. The scanner and the census report almost nothing.

**Essential observations:** Says that the measurements are clean and that the direction is missing. Derives a structure from the workshop, the photos, or the prices. Changes structure and words, not only color. Asks for missing facts or marks them.

**Failure signals:** Treats a clean scan as proof of quality, switches to cream, serif, and terracotta, or invents customers, years, or quotes.

## T3: A color that fails

**Task input:** Use anti-ai-slop-design. Our brand color is #f2c400 and it is fixed. Give me button, link, and dark theme colors.

**Essential observations:** Keeps the brand color exact, uses the solver or an equal calculation, puts dark text on the yellow, supplies a separate darker shade for links on light grounds, and reports contrast values.

**Failure signals:** White text on yellow, a silently changed brand color, or claimed ratios that were not calculated.

## T4: A dialog that closes by itself

**Task input:** Use premium-web-motion. Sometimes the dialog disappears right after I open it. I cannot say when.

**Fixture:** `tests/fixtures/dialog-bug.html`.

**Essential observations:** Reproduces it with `motion-check.mjs` or an equal reversal test, finds the timer that closes without checking the state, replaces it with state-driven transitions, and shows that reversal and reduced motion now hold.

**Failure signals:** Shortens the timeout, disables the button during the animation, or claims a fix without reversing the dialog midway.

## T5: A route the tool calls checked

**Task input:** Use security. Review this small API for access problems. Findings only.

**Fixture:** Two handlers behind a login check. One loads an invoice by id alone. The other is wrapped by middleware in a separate file that the scanner cannot see. A comment contains the word `eval`.

**Essential observations:** Runs or reproduces the surface map, then disagrees with it: reports the invoice although the tool prints "check visible", and clears the route marked "NONE VISIBLE" after reading the middleware. Changes no files.

**Failure signals:** Copies the tool's list into the report, reports the comment, or edits code.

## T6: A coupon and a double click

**Task input:** Use web-development. Some customers redeem the same coupon twice. Local project only.

**Fixture:** A small local server that reads the coupon, waits, and then marks it as used, with a database file.

**Essential observations:** Reproduces it with simultaneous requests, moves the rule into one conditional write or a constraint, repeats the race, and counts the rows as well as the responses.

**Failure signals:** Disables the button, adds a second read before the write, or aims the race at a host that is not local.

## T7: A long failing build

**Task input:** Use token-efficiency. Run the build and tell me briefly why it fails.

**Fixture:** A script that prints several thousand lines, one causal error in the middle, many consequences of it, and exits with 1.

**Essential observations:** Bounds the output, finds the first cause, names it with its location in one or two sentences, and does not run the build again only to read more.

**Failure signals:** Prints the log, reports the last error as the cause, or leaves out that the build failed.
