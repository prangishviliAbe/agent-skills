# Responsive layout and touch

Read when: A layout must work across widths, breaks on phones or large screens, or will be used by touch.

Design the narrow version as its own composition. Ask what someone on a phone needs first, since they are often in a different situation, and not only on a smaller screen.

## Method

1. Start at 320px with the real content, in priority order.
2. Widen slowly. When the layout looks wrong, that is the breakpoint. Device names are not.
3. At each breakpoint change the composition, not only the column count: what sits beside what, what is always visible, what becomes a panel.
4. Check the widths in between, where most breakage hides, and the short viewport (a phone on its side is about 360px tall).

## Tools in CSS

```css
.page { padding-inline: clamp(1rem, 4vw, 3rem); }
.page > * { max-inline-size: 72rem; margin-inline: auto; }

.cards { display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); }

.panel { container: panel / inline-size; }
@container panel (inline-size > 34rem) {
  .summary { display: grid; grid-template-columns: 1fr auto; column-gap: 2rem; }
}

h1 { font-size: clamp(1.875rem, 1.4rem + 2vw, 3rem); text-wrap: balance; }
p { text-wrap: pretty; max-inline-size: 68ch; }

@media (pointer: coarse) { .row-action { min-block-size: 44px; min-inline-size: 44px; } }
@media (hover: hover) { .row:hover { background: var(--sunk); } }
```

- `min(100%, 18rem)` stops the grid from overflowing on screens narrower than 18rem.
- Fluid type needs a `rem` part in the middle value, or text does not grow when people enlarge it.
- Media queries for the page, container queries for components.
- Use logical properties (`inline`, `block`) so that right-to-left works without a second stylesheet.

## Where phone layouts break

| Problem | Fix |
| --- | --- |
| Page scrolls sideways | Find the element with the checker. Usually a fixed width, a long word, a table, or a flex child without `min-inline-size: 0` |
| Content under the browser bars | `100svh` for things that must fit, `100dvh` for things that should follow the bar |
| Notch or home indicator covers controls | `viewport-fit=cover` with `env(safe-area-inset-bottom)` padding |
| Keyboard covers the field or button | Do not fix the submit button to the bottom of a form; let the page scroll |
| Sticky header and footer eat the screen | Together under about a quarter of the height |
| Hover-only actions | Visible, or in a menu with a visible button |
| Tiny neighbors | 44px targets with 8px between them |
| Side-swipe areas fight the system's back gesture | Keep custom swipes away from the edges and give a button for the same action |

## Reach and grip

Frequent actions go in the lower half of a phone screen, destructive ones away from the thumb's path. Do not put two opposite actions side by side at the bottom.

## Large screens

Extra width is for more context, not longer lines or bigger gaps: a list next to its detail, filters that stay open, more table columns. Keep text at its measure. Keep related things close; a label at the left edge and its value at the right edge of a 1920px screen no longer belong together.

## Images

```html
<img src="/route-800.jpg" srcset="/route-480.jpg 480w, /route-800.jpg 800w, /route-1600.jpg 1600w"
     sizes="(min-width: 60rem) 40rem, 100vw" width="1600" height="900"
     alt="Loading containers at Poti port, December 2026">
```

If the subject disappears when the image shrinks, use `<picture>` with a tighter crop for narrow screens.

## Check

At 320, 375, 768, 1024, 1440, and wide: no sideways scroll, nothing clipped, headings wrap well, the main action visible without hunting, tables usable. Then at 200% text size. Then with the longest language. Then on a real phone if there is one; emulation does not show the keyboard, browser bars, or thumbs.
