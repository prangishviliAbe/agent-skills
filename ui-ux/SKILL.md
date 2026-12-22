---
name: ui-ux
description: >-
  Design, build, review, and fix interfaces people have to use: screens, flows, forms, tables,
  dashboards, navigation, search, onboarding, settings, checkout, and AI features. Use for UI or UX
  work, "make this easier to use", "this screen is confusing", a redesign, a usability or
  accessibility review, responsive problems, missing loading, empty, or error states, unclear
  labels, a component or token system, or a developer handoff, including when only a screenshot is
  given. Bundles a checker that opens the page at several widths, saves screenshots, walks it with
  the keyboard, and measures overflow, contrast, target size, clipped text, labels, focus, and
  alignment. Works from the user's task to structure, states, and exact execution to WCAG 2.2 AA,
  covers Georgian and multilingual interfaces, and verifies by using the result.
---

# UI/UX

People come to an interface with something to finish. The design is good when they finish it, notice what they needed to notice, and recover when something goes wrong. How it looks serves that, and it has to be done precisely, because carelessness reads as unreliability.

Work from the top. A problem on one level cannot be fixed on a lower one.

**task → structure → states → words → execution → proof**

## 1. Task

Write these six lines before designing. Take the answers from the product, the code, and the conversation. Mark guesses as assumed and go on.

```text
Who, and where they are:  a warehouse worker, one hand free, phone, bad light
Trying to:                confirm that this parcel arrived
Comes from:               scanning a label
Must decide or enter:     only whether it is damaged
Done looks like:          the next scan is ready within a second
Costly mistake:           confirming the wrong parcel
```

Then remove. For each step, field, and choice ask what breaks without it. Whatever can be known, defaulted, or asked later goes. This usually improves an interface more than anything added to it. Flows, navigation, and onboarding: [flows.md](references/flows.md).

## 2. Structure

- Give each screen one job and say it in a sentence. If the sentence needs "and", rank the two.
- Order by what the person needs first, not by how the database is organized.
- One primary action per view, named for its result.
- Put information where the decision is made: the fee beside the pay button, the rule beside the field.
- Use the familiar control. Novelty costs every user time and usually costs some users access.
- Choose the pattern by the task: compare in a table, choose from few in radio buttons, find among many with search. The table of choices: [patterns.md](references/patterns.md).

## 3. States

The normal case is the easy one. List what else can happen here, then design it: first use, loading, nothing found, one item, a thousand items, a very long name, partial failure, full failure, offline, no permission, saved, changed by someone else.

Four rules hold everywhere:

1. Nothing the person typed is ever lost.
2. Every failure says what happened and what to do next.
3. State changes do not move what the person is about to press.
4. What is hard to undo is hard to do by accident. What is easy to undo asks no questions.

Details for async, optimistic, and destructive actions: [states.md](references/states.md). For input: [forms.md](references/forms.md).

## 4. Words

Words are the interface. Buttons say what will happen ("Send invoice"), errors say how to fix it, and empty screens say what belongs there. Use the person's vocabulary, and one word for one thing. English and Georgian: [content.md](references/content.md).

## 5. Execution

| Area | Standard |
| --- | --- |
| Hierarchy | Blur the screen and the most important thing is still obvious |
| Type | One scale. Body text 16px or more, 13 to 15px only in dense tools. Lines under about 75 characters |
| Space | One scale. Gaps inside a group are smaller than gaps between groups, at every level |
| Alignment | Few edges, all exact. Controls in one row share a height |
| Color | Neutrals carry the screen, one accent marks action, and no meaning depends on color alone |
| Contrast | Text 4.5:1, or 3:1 from 24px (from about 19px in bold). Control borders, icons, and focus 3:1 |
| Targets | At least 24 by 24px, and 44 by 44px where people use fingers |
| Width | Works from 320px up and at 200% text size, with no sideways scrolling of the page |
| Motion | Only to explain a change; short; honors reduced motion |

Use the project's design system and approved brand as they are. If there is none, decide a small token set first. How to do each of these well: [execution.md](references/execution.md) and [responsive.md](references/responsive.md).

Leave out generic decoration: gradient text, purple gradients, glass, glows, strips on card edges, icons in tinted squares, badges and dots that report nothing, hover lift on things that do not click, everything fading in on scroll, invented numbers and quotes. Marks that carry information stay.

## 6. Proof

Run the checker against the page. It needs Node 22 and an installed Chrome, Edge, or Chromium, and nothing else.

```bash
node scripts/ui-check.mjs http://localhost:3000/orders --widths 320,768,1280 --keyboard --out .ui-check
node scripts/ui-check.mjs page.html --click "#open-filters" --dark
```

Script paths are relative to this skill's folder; use the full path. If you already control a browser through another tool, evaluate `scripts/ui-probe.js` in the page instead; it returns the same measurements.

Then do what a script cannot:

1. **Look at the screenshots** at every width. Hierarchy, rhythm, awkward wrapping, and ugliness are not measurable.
2. **Finish the task** yourself, once with the keyboard only.
3. **Force the other states** and look at them too.
4. Fix, run again, and stop when a complete pass finds nothing that matters.

Review method, severity, and handoff format: [review.md](references/review.md). Accessible patterns with code: [accessibility.md](references/accessibility.md).

Report what you built or found, which widths, states, and input methods you actually used, and what remains. Say **Not run** for anything not done. Automated checks find a minority of accessibility problems, so do not call a page "accessible" or "WCAG compliant" because a tool was quiet.

## Matching the request

| Asked for | Give |
| --- | --- |
| A new screen or flow | The whole sequence above, built in the project's stack |
| "Make it better" | The highest broken level first. Do not polish a confusing flow |
| A review | Ranked problems with evidence and fixes. Do not redesign unasked |
| One fix | That fix, and whatever it visibly breaks |
| A screenshot only | Findings marked as visual. Say that behavior was not tested |
| A handoff | Structure, all states, tokens, copy, behavior, and acceptance checks |

For AI features such as chat, generation, and agents, also read [ai-interfaces.md](references/ai-interfaces.md).

Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
