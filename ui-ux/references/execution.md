# Visual execution and tokens

Read when: Styling or polishing a screen, choosing spacing, type, or color, or defining tokens and components.

Good execution comes from few decisions applied without exception. Do these in order. Each one makes the next easier.

## 1. Rank

Write down what should be seen first, second, and third. Then make the screen agree.

- Raise the first with size, position, and space around it, in that order of strength.
- Lower the rest rather than raising the first further. Quieter labels, lighter dividers, and fewer bold words do more than a bigger headline.
- Values matter more than their labels. "12.4 kg" is strong and "Weight" is quiet.
- Different importance looks clearly different. Equal importance looks identical. Avoid the slightly different.
- One filled button per view. The second action is outlined or plain text. Destructive ones become red only at the moment of confirming.

## 2. Space

Use one scale, for example 4, 8, 12, 16, 24, 32, 48, 64, 96.

- **Nearer means related.** The gap between a label and its field is smaller than the gap between fields, which is smaller than the gap between sections. Check it at every level; this is the most common flaw in otherwise decent screens.
- Neighboring levels differ by at least half again: 8 and 12, or 16 and 24, not 16 and 18.
- Padding inside a container is at least as large as the gaps between its contents.
- Space above a heading is larger than below it. It belongs to what follows.
- Use `gap` on the parent instead of margins on the children.

Try removing a border and doing the job with space. If the grouping is still clear, leave it out.

## 3. Type

```css
:root {
  --text-s: 0.8125rem;   --text-m: 1rem;   --text-l: 1.25rem;   --text-xl: 1.625rem;   --text-2xl: 2.125rem;
  --weight-text: 400;    --weight-strong: 600;
}
body { font-size: var(--text-m); line-height: 1.55; }
h1, h2, h3 { line-height: 1.2; text-wrap: balance; font-weight: var(--weight-strong); }
```

- Five or six sizes and two weights are enough for most products. Neighboring sizes differ by about 1.2 times or more.
- Line height falls as size rises: about 1.5 for text, 1.1 to 1.25 for headings.
- Long text is start-aligned. Center only a few short lines.
- Tabular figures wherever numbers are compared or change.
- Sentence case for headings and buttons.

## 4. Align

Draw a line down each left edge in the screenshot. A calm screen has few lines. Remove edges that sit a few pixels from another one.

- Controls in a row share one height. Set `--control: 2.5rem` and use it for buttons, inputs, and selects.
- Icons align to the text's optical middle, at 16 or 20px, with one stroke weight throughout.
- A triangle or an arrow looks centered when it is slightly off mathematically. Trust the eye over the number, then write the offset down.
- When a rounded box sits inside another, the inner radius is the outer one minus the padding.

## 5. Color

Define roles, then use only roles: page, surface, text, muted text, border, accent, text on accent, danger, warning, success, focus.

- Neutrals cover nearly everything. The accent marks what can be done or what is selected, and nothing else.
- Muted text still needs 4.5:1. If it looks too strong at that contrast, make it smaller or lighter in weight, not fainter.
- Status needs a word or an icon as well as color.
- Dark themes are designed, not inverted: near-black instead of black, raised surfaces lighter, colors less saturated, shadows nearly useless. Check contrast again.

## 6. Surfaces

- A box exists because it separates something. Everything in boxes means nothing is grouped.
- Pick one means of containment for resting content: border, tone, or shadow. Keep shadows for what floats: menus, dialogs, dragged items.
- Corners: small on controls, medium on containers, consistent across the product.
- No cards inside cards. Use space or a divider.

## 7. States of a control

Default, hover, focus, pressed, selected, disabled, loading, error. The sizes stay the same in all of them. Hover is a small tone change. Pressed is immediate. Disabled is still legible.

## Tokens and components

Two layers cover most products: raw values, and roles that point at them. Components use only roles. A raw value inside a component is either a mistake or a missing role.

```css
:root {
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem; --space-6: 1.5rem; --space-8: 2rem; --space-12: 3rem;
  --radius-control: 6px; --radius-box: 10px;
  --control: 2.5rem;
}
.button {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2);
  min-block-size: var(--control); padding-inline: var(--space-4);
  border: 1px solid transparent; border-radius: var(--radius-control);
  font: inherit; font-weight: var(--weight-strong);
  color: var(--on-accent); background: var(--accent);
}
@media (hover: hover) { .button:hover { background: var(--accent-hover); } }
.button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.button[aria-disabled="true"] { background: var(--sunk); color: var(--text-muted); cursor: default; }
```

Make something a component on its third use. Give it variants for meaning (`primary`, `danger`), not for appearance (`blue`, `large-rounded`). Document when to use it and when not to, with every state shown.

## The last pass

Look at the screen at full size, then zoomed to 300%:

- a heading with one word on its last line
- uneven padding around text of different heights
- a border doubled where two boxes meet
- icons of different weights
- a row that shifts by one pixel on hover, focus, or loading
- a scrollbar that moves the page when a dialog opens (`scrollbar-gutter: stable`)
- an image cropped through a face
- numbers that do not line up
