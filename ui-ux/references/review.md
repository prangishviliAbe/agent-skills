# Reviewing and handing off

Read when: Reviewing an existing interface, checking your own work before delivery, or writing a specification for a developer.

## Review in four passes

One pass for each kind of attention. Do not fix while looking, or you will polish the first problem and miss the worst.

1. **Use it.** Complete the main task with realistic data. Note each hesitation, wrong turn, and surprise.
2. **Look at it.** Screenshots at each width. Blur them: is the right thing first? Then normal: alignment, spacing, wrapping, crops.
3. **Break it.** Long text, no data, much data, errors, slow network, back button, double press, refresh in the middle.
4. **Measure it.** `ui-check.mjs` with `--keyboard`, in both themes.

```bash partial
node <skill>/scripts/ui-check.mjs http://localhost:3000/checkout --keyboard --out .ui-check
node <skill>/scripts/ui-check.mjs http://localhost:3000/checkout --click "[data-test=edit-address]" --widths 375,1280
node <skill>/scripts/ui-check.mjs http://localhost:3000/checkout --dark --strict
```

"FAIL" lines were measured and are nearly always real. "CHECK" lines need a look. Contrast is not measured over images or layered backgrounds; judge those from the screenshot. `--strict` returns a failing exit code, which is useful in CI. Keep the output folder out of version control.

Other routes to the same measurements: evaluate the contents of `ui-probe.js` in a browser tool's JavaScript console, or, in a project that has Playwright, `page.evaluate(source)`. Behind a sign-in, use the browser where you are already signed in and the probe, not the script.

## Severity

| Level | Means | Example |
| --- | --- | --- |
| Blocker | The task cannot be finished by some people, or it causes loss | Submit cannot be reached by keyboard; a retry charges twice |
| Major | People get confused, make mistakes, or give up | Error with no way forward; the main action is below a promotion |
| Minor | It works, with friction or visible carelessness | Uneven spacing; a label wraps badly at 375px |
| Suggestion | An improvement with no present harm | |

## Writing a finding

Problem, effect on the person, evidence, and a fix that can be built. In order of severity.

```text
[Major] The delivery fee appears only on the last step.
People choose a delivery option without knowing its price and go back to change it.
Seen at 375 and 1280px, step 4 of 4.
Fix: show the price in each delivery option on step 2, and a running total beside Continue.
```

Name what works too, briefly, so that it survives the redesign. Do not report personal taste as a problem. If there are more than about ten findings, say which three to do first.

## From a screenshot only

You can judge hierarchy, spacing, wording, visible contrast, and missing information. You cannot judge focus, behavior, responsiveness, or other states. Say so, and list what should be checked.

## Your own work

Apply the same passes to what you built. Fix blockers and majors before delivering, and list minors you leave with the reason. If you could not open it in a browser, say that visual and interaction checks were not run.

## Handoff

A developer should not have to invent anything. For each screen:

```text
Purpose:      one sentence
Entry, exit:  where people come from and go
Structure:    regions in reading order, and what each contains
Content:      real text for every string, with the longest expected values
States:       each state from the state table, with its text and actions
Behavior:     what each control does, focus movement, keyboard, timing
Rules:        validation, permission, limits, sorting, formatting
Layout:       tokens, not pixels; what changes at which width
Accessibility: names, roles, headings, announcements
Accept when:  checks that anyone can perform
```

```text
Accept when:
- With the keyboard only, a shipment can be found and its details opened.
- After a failed search the code is still in the field and the error is read aloud.
- At 320px nothing scrolls sideways, and the arrival date is visible without scrolling.
- With 200 results, sorting takes under a second and keeps the selection.
```
