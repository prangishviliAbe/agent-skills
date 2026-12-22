# Page transitions and scroll

Read when: Animating navigation between views or pages, carrying an element from one view to another, or building anything linked to scrolling.

Browser support changes quickly here. As of late 2026, same-document view transitions work in current Chrome, Edge, Safari, and Firefox, and scroll-driven animations reached Firefox in October 2026. Cross-document transitions still differ between browsers. Check the project's targets, and use each of these so that nothing is lost where it is missing.

## View transitions within a page

```javascript
export function transitionTo(update, { type } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition) { update(); return Promise.resolve(); }
  const root = document.documentElement;
  if (type) root.dataset.transition = type;                      // "forward" or "back"
  const transition = document.startViewTransition(update);       // update may be async; it runs exactly once
  transition.ready.catch(() => {});                              // skipped transitions reject here; the update still ran
  transition.finished.catch(() => {}).then(() => { if (root.dataset.transition === type) delete root.dataset.transition; });
  return transition.updateCallbackDone;
}
```

```css
::view-transition-group(*) { animation-duration: 240ms; animation-timing-function: cubic-bezier(0.45, 0, 0.15, 1); }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 160ms; }

@keyframes from-right { from { opacity: 0; transform: translateX(16px); } }
@keyframes from-left { from { opacity: 0; transform: translateX(-16px); } }
[data-transition="forward"]::view-transition-new(root) { animation-name: from-right; }
[data-transition="back"]::view-transition-new(root) { animation-name: from-left; }
```

- The page takes no input while it runs. Keep it under 300ms.
- Load the data first and start the transition when it is ready. The old view is frozen while `update` runs, and the browser gives up after a few seconds.
- Use the framework's own support where there is any, since it knows when rendering has finished.

## Carrying one element across

Give the thing the person pressed and the thing it becomes the same `view-transition-name`. A name may appear only once in the page at each moment, or the whole transition is skipped.

```javascript partial
card.style.viewTransitionName = 'active-item';
await transitionTo(() => {
  card.style.viewTransitionName = '';
  showDetail(id);                                // the detail image has the name in its CSS
});
```

If the two have different proportions, the image stretches on the way. Set `object-fit: cover` with full width and height on `::view-transition-old(active-item)` and `::view-transition-new(active-item)`. Carry one element, not six.

## Between documents

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}
```

Both pages need it and must have the same origin. Browsers that do not support it simply navigate.

## What navigation must still do

Update the URL and title, move focus to the new heading, restore the scroll position on Back, and work when pressed again during the transition. The direction of movement must match the hierarchy: into something comes from the end side, and back reverses it. Between peers such as tabs, a fade is enough.

## Scroll

Three uses justify linking motion to scroll:

| Use | How |
| --- | --- |
| Showing the position in a long text | A thin progress bar |
| Changing a header once content passes under it | A border or background, not a disappearing act |
| A diagram whose steps are explained by the text beside it | Sticky figure, steps driven by position |

```css
.progress {
  position: fixed; inset: 0 0 auto; block-size: 3px;
  background: var(--accent); transform: scaleX(0); transform-origin: 0 50%;
}
@supports (animation-timeline: scroll()) {
  .progress { animation: grow linear both; animation-timeline: scroll(root block); }
}
@keyframes grow { to { transform: scaleX(1); } }
```

Put `animation-timeline` after the `animation` shorthand, because the shorthand resets it. Position follows the scroll exactly, so this one may stay under reduced motion. Parallax may not.

For a diagram, an `IntersectionObserver` that sets the current step is sturdier than mapping pixels to a timeline. Each step also reads correctly without motion, and on a phone the figures sit between the paragraphs.

## Never

- Replace the browser's scrolling, change its speed, or lock it to steps. It breaks trackpads, keyboards, find-in-page, and people's expectations.
- Hide text until it is scrolled to. It disappears for fast scrollers, printing, search, and anyone whose script failed.
- Write styles in a `scroll` listener without `requestAnimationFrame`, or read layout after writing.
- Pin a section for several screens to show off one sentence.
