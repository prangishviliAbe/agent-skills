# Interruption, exits, and ownership

Read when: Something glitches when toggled quickly, closes by itself, gets stuck, or runs twice, or when adding exit animations or integrating motion with a framework.

Nearly every animation bug is a state bug. Find out who decides whether the thing is open. If the answer includes a timer, an end event, or a class name, that is the bug.

## The classic failure

```javascript partial
function close() {
  dialog.classList.remove('visible');
  setTimeout(() => dialog.close(), 300);   // still scheduled if the user reopens within 300ms
}
```

Open, close, and open again within 300ms, and the old timer closes the new dialog. Making the delay longer or shorter only changes how often it happens. The fixes, best first:

1. Let CSS handle the exit (`@starting-style` with `allow-discrete`), so that `close()` is called immediately. See the dialog in [recipes.md](recipes.md).
2. Use the framework's presence component, with a stable key.
3. By hand: wait for the actual animations, then check the current state before acting.

```javascript
export function createPresence(element) {
  let open = !element.hidden;
  return {
    get open() { return open; },
    set(next) {
      if (next === open) return;
      open = next;
      if (open) {
        element.hidden = false;
        element.inert = false;
        element.getBoundingClientRect();            // the closed style must be computed before it changes
        element.dataset.state = 'open';
        return;
      }
      element.inert = true;                         // leaving things take no clicks and no focus
      element.dataset.state = 'closed';
      Promise.allSettled(element.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished))
        .then(() => { if (!open) element.hidden = true; });   // the state now, not the state then
    },
  };
}
```

Reopening cancels the exit transition, which rejects its `finished` promise. `allSettled` absorbs that, and the check of `open` does the rest. With no transition at all, the list is empty and the element hides at once.

## Why not `transitionend`

It does not fire when the duration is zero, the element is hidden, the value did not change, or the transition is cancelled. It fires once for each property, and it bubbles up from children. Code waiting for it gets stuck under reduced motion. If you must use it, filter by `event.target` and `propertyName`, handle `transitioncancel`, and check the state.

A global rule that sets every duration to `0.01ms` is a workaround for such code. Fix the code instead.

## How each mechanism takes a reversal

| Mechanism | On reversal | Good for |
| --- | --- | --- |
| CSS transition | Continues from the current value, and shortens the way back | Any two-state change |
| CSS keyframes | Starts over | Things that run once |
| Web Animations API | You decide: `reverse()`, or read the current value and start there | Measured motion, sequences |
| Spring | Continues with its speed | Whatever was dragged |
| Timeline (GSAP) | `reverse()` on the same instance | Composed sequences |

For the Web Animations API, set the end state on the element itself and animate towards it from a first keyframe. `fill: 'forwards'` leaves an invisible animation that overrides later styles. `finished` rejects on cancel, so always handle the rejection.

## One owner per property

Two systems that write the same property on the same element will fight. Common pairs: a CSS transition on `transform` and a library that sets inline `transform` each frame; a parent's layout animation and a child's own; Tailwind's `transition` class on an element Motion controls. Remove one of them, or put the second on a wrapper.

## In frameworks

| Stack | Do |
| --- | --- |
| React, CSS only | Keep it mounted and switch `data-state`. Or use native `dialog` and `popover` |
| React with Motion | `AnimatePresence` around the conditional child, a stable `key`, `initial={false}` to skip the first entrance, `MotionConfig reducedMotion="user"` at the root. Import from `motion/react` in current versions |
| React with GSAP | `useGSAP` with a scope, or `gsap.context()` reverted in cleanup |
| Radix and similar | Style `data-state="open"` and `"closed"`. It waits for CSS animations on exit |
| Vue, Svelte | The built-in transition features. In Svelte, `in:` and `out:` do not reverse, `transition:` does |
| Server rendering | The HTML shows the final state. Do not render `opacity: 0` and wait for hydration |

React's development mode mounts twice. If motion runs twice, cleanup is missing:

```javascript partial
useEffect(() => {
  const animation = ref.current.animate(keyframes, options);
  animation.finished.catch(() => {});
  return () => animation.cancel();
}, []);
```

## Overlays while they move

- Opening: focus goes inside in the first frame, and Escape already works.
- Leaving: `inert`, or handled by the native top layer. Focus has returned to the trigger.
- The page behind does not shift. `scrollbar-gutter: stable` prevents the jump when scrolling is locked.
- Two overlays at once stack in the order they were opened, and Escape closes only the top one.

## Test by abuse

Press five times quickly. Reverse at the start, in the middle, and near the end. Navigate away while it moves. Unplug the pointer and do it with the keyboard. Turn on reduced motion and do it all again. `motion-check.mjs` covers the reversal and reduced-motion cases.
