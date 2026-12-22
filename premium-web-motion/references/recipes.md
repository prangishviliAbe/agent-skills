# Recipes

Read when: Implementing press feedback, a menu, dialog, drawer, accordion, toast, tabs indicator, list change, or loading state.

Tokens come from [timing.md](timing.md). Newer CSS features used here degrade to an instant change where they are missing, which is acceptable. The dialog and menu were run through `motion-check.mjs`, including reversal and reduced motion. The accordion was checked by sampling its height, because Chrome does not list `::details-content` transitions among the page's animations.

## Press and hover

```css
.button {
  transition: background-color var(--motion-instant) linear, transform var(--motion-instant) var(--ease-enter);
}
@media (hover: hover) { .button:hover { background-color: var(--accent-hover); } }
.button:active { transform: scale(0.98); }
@media (prefers-reduced-motion: reduce) { .button:active { transform: none; } }
```

`(hover: hover)` prevents the hover color from sticking after a tap. Links and rows change tone only.

## Menu and popover

Uses the `popover` attribute, which brings light dismiss, Escape, and the top layer.

```css
.menu {
  transform-origin: top left;
  opacity: 0;
  transform: scale(0.97) translateY(-4px);
  transition:
    opacity 100ms linear, transform 100ms var(--ease-exit),
    overlay 100ms allow-discrete, display 100ms allow-discrete;
}
.menu:popover-open {
  opacity: 1;
  transform: none;
  transition-duration: var(--motion-quick);
  transition-timing-function: var(--ease-enter);
}
@starting-style {
  .menu:popover-open { opacity: 0; transform: scale(0.97) translateY(-4px); }
}
@media (prefers-reduced-motion: reduce) {
  .menu, .menu:popover-open { transform: none; }
}
```

Timing written on the open state applies to opening, and timing on the base state to closing. `@starting-style` has the specificity of its selector, so it must come after the open rule.

## Dialog

```css
.dialog {
  opacity: 0;
  transform: translateY(8px) scale(0.985);
  transition:
    opacity 140ms linear, transform 140ms var(--ease-exit),
    overlay 140ms allow-discrete, display 140ms allow-discrete;
}
.dialog::backdrop {
  background: rgb(0 0 0 / 0);
  transition: background-color 140ms linear, overlay 140ms allow-discrete, display 140ms allow-discrete;
}
.dialog[open] {
  opacity: 1;
  transform: none;
  transition-duration: var(--motion-base);
  transition-timing-function: var(--ease-enter);
}
.dialog[open]::backdrop { background: rgb(0 0 0 / 0.45); }
@starting-style {
  .dialog[open] { opacity: 0; transform: translateY(8px) scale(0.985); }
  .dialog[open]::backdrop { background: rgb(0 0 0 / 0); }
}
@media (prefers-reduced-motion: reduce) {
  .dialog, .dialog[open] { transform: none; }
}
```

Open with `showModal()`, close with `close()`, and nothing else. There is no timer and no closing state, so there is nothing to go wrong when it is reopened halfway. A drawer is the same with `transform: translateX(100%)`, 280ms in and 220ms out, attached to its edge.

## Accordion

```css
.disclosure { interpolate-size: allow-keywords; }
.disclosure::details-content {
  block-size: 0;
  overflow: clip;
  transition: block-size var(--motion-base) var(--ease-move), content-visibility var(--motion-base) allow-discrete;
}
.disclosure[open]::details-content { block-size: auto; }
@media (prefers-reduced-motion: reduce) { .disclosure::details-content { transition: none; } }
```

For `<details class="disclosure">`. Where `interpolate-size` is not supported it opens at once and still works. If the animation is required everywhere, animate `grid-template-rows` from `0fr` to `1fr` on a wrapper, with `overflow: hidden` and `min-block-size: 0` on the child, and `visibility: hidden` when closed so that its links leave the tab order. Both run layout on every frame, which is fine for one short panel and not for ten.

## Toast

```css
.toast { transition: opacity 200ms linear, transform 200ms var(--ease-enter); }
.toast[data-leaving] {
  opacity: 0;
  transform: translateY(12px);
  transition: opacity 150ms linear, transform 150ms var(--ease-exit);
}
@starting-style { .toast { opacity: 0; transform: translateY(12px); } }
@media (prefers-reduced-motion: reduce) {
  .toast, .toast[data-leaving] { transition-property: opacity; transform: none; }
  @starting-style { .toast { transform: none; } }
}
```

```javascript
export function dismiss(toast) {
  if (toast.hasAttribute('data-leaving')) return;
  toast.setAttribute('data-leaving', '');
  Promise.allSettled(toast.getAnimations().map(animation => animation.finished)).then(() => toast.remove());
}
```

`getAnimations()` flushes styles, so it includes the transition that was just triggered. If there is none, the list is empty and the toast is removed at once. That is why this never gets stuck. Pause the timer on hover and focus, and put toasts in a `role="status"` region that is there from the start.

## List changes

```javascript
// Runs `change`, then lets each surviving item slide from its old place to its new one.
export function animateLayout(items, change, { duration = 240, easing = 'cubic-bezier(0.45, 0, 0.15, 1)' } = {}) {
  const before = new Map([...items].map(item => [item, item.getBoundingClientRect()]));
  for (const item of before.keys()) for (const running of item.getAnimations()) if (running.id === 'layout') running.cancel();
  change();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const moves = [];
  for (const [item, old] of before) {
    if (!item.isConnected) continue;
    const now = item.getBoundingClientRect(), x = old.left - now.left, y = old.top - now.top;
    if (Math.abs(x) + Math.abs(y) > 1) moves.push([item, x, y]);
  }
  for (const [item, x, y] of moves) item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration, easing, id: 'layout' });
}
```

The first measurement includes any motion in progress, so calling it again halfway continues smoothly. The measurements are all taken before the first animation starts, so the browser lays out once. Keep the DOM order correct, since that is what the keyboard and screen readers follow. In a project that already uses Motion, use its `layout` prop instead.

## Sliding tab indicator

Move one element under the tabs with `transform: translateX(...) scaleX(...)` over 180ms, measured from the selected tab. Change the panel's content at once. Recalculate on resize and after fonts load. Under reduced motion it jumps.

## Loading

| Wait | Show |
| --- | --- |
| Under 300ms | Nothing |
| Unknown | A spinner in the control or region, faded in after 300ms |
| A region of content | A still skeleton in the final shape, then a 150ms fade |
| Known length | A bar that only moves forward, eased between updates |

Shimmer is not needed. If the brand wants it, make it slow and faint and stop it under reduced motion.

## Requests that need a better answer

| Asked for | Offer |
| --- | --- |
| "Animate sections as you scroll" | Everything visible at once; one figure that explains itself through motion, if there is such a figure |
| "Hover effects on the cards" | If they are links: tone, border, and an underlined title. If not: none |
| "Count the numbers up" | The number, with a comparison that gives it meaning |
| "Make the hero dynamic" | A real, pausable demonstration of the product, or a stronger still image |
| "Smooth scrolling" | Native scrolling; `scroll-behavior: smooth` for in-page links when motion is allowed |
| "A page loader" | Make the page faster; stream or show a skeleton |
