# Smoothness

Read when: Motion stutters, drops frames, or drains battery, or before animating something other than transform and opacity.

At 60Hz the browser has about 16ms for each frame, at 120Hz about 8ms, and needs part of that itself. Find out where the time goes before changing anything.

## What a property costs

| Property | Work each frame |
| --- | --- |
| `transform`, `opacity` | Compositing only, on its own thread. Stays smooth while script is busy |
| `filter`, `clip-path`, `background-color`, `box-shadow` | Paint. Fine when small, slow over large areas |
| `width`, `height`, `top`, `left`, `margin`, `padding`, `grid-template-*`, `font-size` | Layout, then paint, then compositing |
| `backdrop-filter` | Repaints what is behind it on every change. Expensive on phones |

Transform and opacity can still stutter: too many layers, huge textures, or a script-driven animation (`requestAnimationFrame`, or a library that writes inline styles) on a busy main thread. CSS animations and the Web Animations API run on the compositor; script-driven ones do not.

## Finding the cause

1. Record a trace in the browser's Performance panel with 4x CPU slowdown while performing the interaction.
2. Look at the main thread during the motion:

| In the trace | Cause | Fix |
| --- | --- | --- |
| Long script at the start | Rendering a big tree on the same click | Start the motion first, render the heavy part afterwards or in a transition |
| "Recalculate style" and "Layout" in every frame | An animated layout property | Transform, or measure once and animate the difference |
| Purple bars marked as forced reflow | Reading a size after writing a style, in a loop | Read everything, then write everything |
| Wide "Paint" | Large shadow, blur, gradient, or image being repainted | Remove it, or animate the opacity of a prepared copy |
| Main thread quiet but frames missing | Too many or too large layers | Remove `will-change`, reduce image sizes |
| Garbage collection | Objects created each frame | Reuse them |

3. Change one thing and record again.

## Substitutions

| Instead of animating | Animate |
| --- | --- |
| `height` of a panel | `transform` on the content below it, or accept layout for one small panel |
| `width` of a bar | `transform: scaleX()` with `transform-origin` |
| `top`, `left` | `translate` |
| `box-shadow` | `opacity` of a pseudo-element that has the final shadow |
| `background-position` | A larger child with `translate` |
| Blur going up and down | `opacity` between a sharp and a blurred copy |

## `will-change`

It creates a layer in advance and costs memory for as long as it is set. The browser already does this when an animation begins. Use it only for a stutter you have seen on the first frame, set it just before, and remove it after. Putting it on every card makes phones slower.

## Many elements

Animate the container. If each has to move, stay below about 20, skip those outside the viewport, and use `content-visibility: auto` for long lists. Beyond a few hundred moving objects, use a canvas.

## Measuring in the page

```javascript
export async function measureFrames(run) {
  const gaps = [];
  let last = 0, on = true;
  const tick = now => { if (last) gaps.push(now - last); last = now; if (on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  await run();
  on = false;
  gaps.sort((a, b) => a - b);
  return { frames: gaps.length, median: gaps[Math.floor(gaps.length / 2)], worst: gaps.at(-1), late: gaps.filter(gap => gap > gaps[Math.floor(gaps.length / 2)] * 1.5).length };
}
```

`late` counts frames that took one and a half times the typical one, so it works at any refresh rate. In the field, the `long-animation-frame` performance entry names the script responsible, where the browser supports it.

## Report

```text
Opening the filter panel, Chrome 142, 4x CPU slowdown, five runs
Before: 9 of 14 frames late, worst 118ms (panel height, 340 rows rendered in the same task)
After:  0 to 1 of 14 late, worst 24ms (transform; rows rendered after opening)
Not run: Safari, a real phone
```

A device and conditions belong to every number. "Runs at 60fps" without them says nothing.
