# Interface code

Read when: Building or changing anything a person sees: components, pages, forms, tables, or styles.

## Before writing

Find the project's button, field, dialog, and spacing scale, and use them. If the design system lacks something, extend it in its own style. If there is no system, define a small set of tokens first (type sizes, spacing, color roles, radius) and use only those.

## Every state

Before calling a view finished, look at it in each state that can occur:

| State | Needs |
| --- | --- |
| Loading | Nothing for fast responses; then a skeleton in the final layout's shape, so nothing jumps |
| Empty | What belongs here and the action that creates it. "No results" after a filter offers to clear the filter |
| Error | What failed, what to do, and a retry. The user's input still there |
| Partial | The parts that loaded, with the failure shown in place |
| Too much | 200 rows, a 60-character name, a seven-figure amount |
| Too little | One row, no image, no last name |
| Not allowed | Hide what they will never have; explain what they could get |

## HTML first

- `button` for actions, `a href` for navigation. A `div` with a click handler has no keyboard, focus, or role.
- `dialog` with `showModal()` for modals, `popover` for menus and tooltips, `details` for disclosure. The browser supplies focus, Escape, and layering.
- Visible `label` for every field, plus `autocomplete`, `inputmode`, and the right `type`.
- One `h1`; headings in order; `main`, `nav`, and `header` landmarks.
- Width, height, and `alt` on images. Decorative ones take `alt=""`.
- `lang` on the page, and on passages in another language.

## Layout that survives real content

```css
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}
@media (min-width: 60rem) {
  .layout { grid-template-columns: minmax(0, 1fr) 20rem; }
}
.toolbar { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.toolbar > * { min-inline-size: 0; }
.cell-name { overflow-wrap: anywhere; }
.amount { font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; }
.screen { min-block-size: 100vh; min-block-size: 100svh; }
```

`minmax(0, 1fr)` and `min-inline-size: 0` are what stop one long word or a wide table from pushing the page sideways. Use container queries for components that appear in both wide and narrow places. Check at 320px: that is also what a desktop user sees at 400% zoom.

## Feedback

- Respond to a press within 100ms, even if the result takes longer.
- Update optimistically when the action nearly always succeeds and is easy to undo. On failure restore the old value and say so. Do not do it for payments.
- Destructive actions: undo if possible, otherwise a confirmation whose button names the action ("Delete 3 files").
- Toasts confirm; they do not carry errors that need action. Those stay where the problem is.
- Transitions name their properties, last about 120 to 250ms, and respect `prefers-reduced-motion`.

## Looks finished

- Space inside a group is smaller than space between groups, everywhere.
- Edges line up. Controls in one row have one height.
- Body text is 16px or more and lines stay under about 75 characters.
- One accent color with one job, and one primary action per view.
- Focus is visible on every control.
- Contrast is at least 4.5:1 for text and 3:1 for control borders and icons.

Leave out what makes interfaces look machine-made: gradient text, purple gradients, glass panels, glows, colored strips on cards, icons in tinted squares, pills as decoration, hover effects on things that do not click, sections that fade in on scroll, emoji as icons, and invented numbers or testimonials. Real, specific words do more for a page than any of them.

## Check it

Open it. Then resize to 320px, tab through it, use the longest real content, switch the theme if there is one, and force the error. If there is no way to run a browser, say that the visual check was not done.
