---
name: anti-ai-slop-design
description: >-
  Give websites, landing pages, apps, dashboards, and components a look that was decided instead of
  defaulted. Use when something "looks AI", generic, templated, or cheap, for "make it premium",
  "make it beautiful", "make it unique", a redesign, art direction, visual identity, a page designed
  from scratch, or a critique of how a design looks, including Georgian and multilingual pages.
  Bundles a source scanner for generated-looking patterns, a census that opens the page and measures
  the fonts, colors, spacing, and repetition really used and produces blur and grayscale views, and
  a palette solver that builds light and dark color roles to WCAG contrast from one color. Derives
  structure, type, color, image, and words from the subject, compares real alternatives, finishes
  every detail, and judges the rendered result. Keeps approved brands and accessibility intact.
---

# Anti AI slop design

Slop is what appears when nobody decides. Ask any model for a landing page and the most likely one arrives: centered headline, two buttons, three cards, violet. Each part is defensible, and the whole belongs to no one. Banning violet does not help, because the next most likely page is cream paper, a serif headline, and terracotta. That is slop too.

So the goal is not to avoid a list of motifs. It is to make every visible choice **answer to this subject**, and then to **finish** it so well that nothing looks accidental. A page needs both. Decided but unfinished looks amateur, and finished but undecided looks like a template.

## Fit the effort to the request

| Request | Do |
| --- | --- |
| New page or product | All steps below |
| "Looks AI", "make it premium", redesign | Measure first (step 6), then all steps, structure before styling |
| Critique | Measure and look, then ranked findings with fixes. Change nothing |
| One component, or a fix | Match the system around it and finish it well. No new direction |

The approved brand, logo, colors, typefaces, and layouts are given facts. Work within them and improve how they are used. If an approved element is itself a cliché, mention it once and keep it.

## 1. Learn the subject

Read the real content, assets, and code before having ideas. Then write:

```text
What it is, plainly:
Who arrives, from where, wanting what:
The one thing they must do or understand:
What truly exists: photos, data, text, product, people, documents
What is fixed:
Three words for the tone that each rule something out:
```

"Modern, clean, professional" rules nothing out. "Blunt, archival, quick" does.

## 2. Name the default

Describe in one line the page you would produce without thinking. That is now a list of things that need a reason. Anything on it may stay if you can give one that comes from step 1.

## 3. Choose a direction

Find three directions that differ in **structure**, not in color, each grown from something real in the subject: its documents, tools, places, data, vocabulary, or the way it is used. Say each in one sentence. Discard those that need material nobody has. Then pick the one that serves the visitor's task best, which is often not the first you thought of. Write down:

```text
Direction:  because <fact about the subject>, the page <structural decision>
Type:       <faces and scale>, because
Color:      <source>, and what the accent is for
Signature:  the one thing a visitor would describe to someone else
Refused:    the defaults this rules out
```

One signature, carried out with conviction. Everything else is quiet, so that it can be heard. How to find directions, a repertoire of structures, and worked examples: [direction.md](references/direction.md).

If the user should choose, show the options as short descriptions or rough renders and recommend one. Otherwise decide, say why in a sentence, and build.

## 4. Build the system, then the page

1. **Words first.** Real headings and real text decide the layout. Specific, true sentences remove more slop than any styling: [copy.md](references/copy.md).
2. **Type.** Families, scale, measure: [typography.md](references/typography.md). For Georgian: [georgian.md](references/georgian.md).
3. **Color.** Roles from one source, solved for contrast:

   ```bash
   node scripts/palette.mjs "#7a2e1d" --tint 0.01
   ```

   It prints light and dark roles as CSS and checks 36 pairs. Choosing the source color is your job: [color.md](references/color.md).
4. **Composition.** Give each part the form its content has: [composition.md](references/composition.md).
5. **Surface and image.** Edges, depth, icons, photographs: [surface-and-image.md](references/surface-and-image.md).
6. **Tokens.** Replace the framework's defaults before using its components: [framework-defaults.md](references/framework-defaults.md).

## 5. What to leave out

These appear by default and say nothing. Do not add them, and take them out of the part you are changing, unless the user asked for that exact thing.

| Layer | Leave out |
| --- | --- |
| Structure | Badge, huge centered headline, two buttons, and logo row. Three identical icon cards. The sequence logos, features, numbers, quotes, prices, questions, final banner. Cards in cards. Bento by habit |
| Type | Gradient text. One italic serif word in a sans headline. A small spaced uppercase label over each heading. Centered paragraphs. Pale, tiny text |
| Color | Violet to blue or pink. Neon on black. A different pastel per card. The framework's palette untouched |
| Surface | Glass, glows, blurred blobs, mesh and aurora, dot grids, grain, gradient or animated borders, colored strips on edges, the same big radius and shadow on every box |
| Parts | Icons in tinted squares, "New" pills, dots that report nothing, fake browser frames, sparkles for AI, emoji as icons |
| Proof | Invented numbers, customers, quotes, ratings, and people |
| Words | Unlock, seamless, supercharge, effortless, elevate, "not just X but Y", "Get started" with "Learn more" |
| Motion | Everything fading up on scroll, lifting on hover, counting, typing, floating |

**Keep what informs:** labeled status, chart colors, selection, focus rings, progress, table rules, a border that separates. The test is removal. If taking it away loses information, grouping, control, or an approved brand element, it stays.

Each pattern with its reason and a replacement: [patterns.md](references/patterns.md).

## 6. Look at it

Design happens in the loop of rendering and correcting, and the first render is never the last.

```bash
node scripts/design-census.mjs http://localhost:3000 --out .design
node scripts/slop-scan.mjs --changed src
```

The census needs Node 22 and an installed Chrome, Edge, or Chromium. It reports which fonts really drew the text, how many sizes, colors, radii, and spacings are in use, and repeated structures, and it saves normal, blurred, and grayscale screenshots. The scanner reads source and lists candidates. Mark a deliberate use with a comment such as `slop-ok: live connection status`. Script paths are relative to this skill's folder; use the full path. Neither tool can tell whether the page is good. You have to look:

| Test | Question | It fails when |
| --- | --- | --- |
| Swap | Could a competitor use this page by changing the name? | Nothing else would have to change |
| Blur | What is seen first, second, third? | Everything weighs the same, or the wrong thing wins |
| Gray | Does order survive without color? | Hierarchy or state disappears |
| Why | Can you say why for any choice you point at? | "It looked nice" |
| Remove | Does anything get worse without it? | No, and it is still there |
| Truth | Is every claim, name, number, and image real or marked as a sample? | No |
| Stress | Longest title, name, and translation, at 320px? | It breaks |

Then zoom in and correct details until a full pass finds nothing: [review.md](references/review.md).

## 7. Deliver

Say in a few lines what the direction is and why it fits, what you removed, which widths, themes, and languages you looked at, and what is open, including images or facts the owner must supply. Mark placeholders clearly. Do not claim "pixel-perfect" or "fully responsive", and mark anything you did not render **Not run**.

Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
