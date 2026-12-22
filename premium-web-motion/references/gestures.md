# Gestures and springs

Read when: Building drag, swipe, a draggable sheet or drawer, a carousel, pull to dismiss, a slider, or drag-to-reorder.

## What makes a gesture feel right

1. **One to one.** While the finger is down, the object stays under it. No easing, no delay, and it starts from where it was grabbed.
2. **Momentum.** On release, both speed and position decide where it goes, and it leaves at the speed it had.
3. **Resistance.** Past a limit, it follows less and less instead of stopping dead.
4. **Catchable.** While it is settling, a new touch picks it up where it is.
5. **Another way.** A button and a key do the same thing. WCAG 2.2 requires an alternative to dragging.

## A spring that accepts velocity

```javascript
// Values in pixels and seconds. Returns a handle; read `value` and `velocity`, or call stop().
export function spring({ from, to, velocity = 0, response = 0.35, bounce = 0, onUpdate, onRest }) {
  const stiffness = (2 * Math.PI / response) ** 2, damping = 4 * Math.PI * (1 - bounce) / response;
  const state = { value: from, velocity, stop: () => cancelAnimationFrame(frame) };
  let last = null, frame = 0;
  const tick = now => {
    let remaining = Math.min(0.064, last === null ? 1 / 60 : (now - last) / 1000);   // after a pause, do not leap
    last = now;
    while (remaining > 0) {                                                          // small steps keep it stable
      const dt = Math.min(1 / 240, remaining);
      state.velocity += (-stiffness * (state.value - to) - damping * state.velocity) * dt;
      state.value += state.velocity * dt;
      remaining -= dt;
    }
    if (Math.abs(state.value - to) < 0.3 && Math.abs(state.velocity) < 5) { state.value = to; state.velocity = 0; onUpdate(to); onRest?.(); return; }
    onUpdate(state.value);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return state;
}
```

If the project has Motion or a similar library, use its spring with the `velocity` option instead.

## A sheet that can be dragged away

```javascript
import { spring } from './spring.js';

export function draggableSheet(sheet, handle, { onDismiss }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cleanup = new AbortController(), listen = { signal: cleanup.signal };
  let offset = 0, settling = null, drag = null;
  const draw = y => { offset = y; sheet.style.transform = y ? `translateY(${y}px)` : ''; };
  const resist = y => y < 0 ? -(1 - 1 / (-y * 0.55 / 200 + 1)) * 200 : y;            // above the top it gives a little

  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    settling?.stop();                                                                // catch it in flight
    drag = { id: event.pointerId, from: event.clientY - offset, samples: [[event.timeStamp, event.clientY]] };
    handle.setPointerCapture(event.pointerId);
  }, listen);

  handle.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    drag.samples.push([event.timeStamp, event.clientY]);
    drag.samples = drag.samples.filter(([time]) => event.timeStamp - time < 100);     // speed over the last 100ms
    draw(resist(event.clientY - drag.from));
  }, listen);

  const release = event => {
    if (event.pointerId !== drag?.id) return;
    const [[t0, y0]] = drag.samples, [t1, y1] = drag.samples.at(-1);
    const stale = event.timeStamp - t1 > 80;                                          // held still before letting go
    const velocity = stale || t1 === t0 ? 0 : (y1 - y0) / (t1 - t0) * 1000;
    drag = null;
    const height = sheet.offsetHeight;
    const away = event.type === 'pointerup' && offset + velocity * 0.15 > height * 0.5;   // where it is heading
    const finish = () => { if (away) onDismiss(); };
    if (reduced.matches) { draw(away ? height : 0); finish(); return; }
    settling = spring({ from: offset, to: away ? height : 0, velocity, onUpdate: draw, onRest: finish });
  };
  handle.addEventListener('pointerup', release, listen);
  handle.addEventListener('pointercancel', release, listen);                          // a cancel never dismisses

  return () => { cleanup.abort(); settling?.stop(); draw(0); };
}
```

```css
.sheet-handle { touch-action: none; cursor: grab; min-block-size: 44px; }
.sheet-handle:active { cursor: grabbing; }
```

Points that are often missed:

- `touch-action: none` belongs on the handle only. On the whole sheet it prevents scrolling its content.
- If the content scrolls and the whole sheet should be draggable, start the drag only when the content is at its top and the movement is downwards.
- Without a CSS transition on `transform`. If the sheet has one for opening, switch it off during the drag, or the finger will be chased.
- The sheet also closes with a visible button and Escape.

## Deciding on release

Project where the object would stop, then choose the nearest resting place: `target = position + velocity * 0.15` for sheets, and a little more for carousels. A short, fast flick then works as well as a long, slow drag. Deciding by distance alone makes flicks fail, and by speed alone makes accidental twitches succeed.

## Carousels and sliders

Use native scrolling with `scroll-snap-type`. The browser supplies momentum, touch, keyboard, and accessibility. Add Previous and Next buttons that call `scrollBy`. Never advance on its own; if it is required, stop on focus, hover, and interaction, provide a pause button, and stop it under reduced motion.

For values, use `<input type="range">` with styling, plus a number field where precision matters.

## Reordering

- Start dragging after about 6px of movement with a mouse, and after a 200ms hold with touch, so that clicks and scrolling still work.
- The item follows the pointer. The others make room with the list motion in [recipes.md](recipes.md).
- With the keyboard: Space picks up, arrows move, Space drops, Escape cancels, each announced through a live region. Or give each row "Move up" and "Move down".
- Save after the drop. If saving fails, slide it back and say why.
