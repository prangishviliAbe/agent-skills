# Timing, curves, springs, and tokens

Read when: Choosing or tuning a duration, curve, spring, distance, or stagger, or defining motion tokens for a project.

## Duration

| Interaction | In | Out |
| --- | --- | --- |
| Press, toggle, checkbox | 80 to 120ms | same |
| Hover | 100 to 150ms | 150ms |
| Tooltip | 100ms, after waiting 300 to 500ms; no wait when moving to a neighbor | 75ms |
| Menu, popover, select | 120 to 180ms | 80 to 120ms |
| Tabs, segmented control | 150 to 200ms for the indicator; content changes at once | |
| Accordion | 200 to 260ms | 150 to 200ms |
| Toast | 200 to 250ms | 150ms |
| Dialog | 180 to 240ms | 120 to 160ms |
| Drawer, full sheet | 250 to 320ms | 200 to 240ms |
| Reorder, shared element | 200 to 300ms | |
| Page transition | 200 to 300ms in total | |

Adjust from there:

- **Distance and size** lengthen. A sheet crossing the screen in 150ms looks broken.
- **Frequency** shortens. Something used all day gets the bottom of its range, or none.
- **Keyboard** shortens to zero for navigation. Arrowing through a list must not trail behind the keys.
- **Leaving** is shorter, because the person has already moved on.

## Curves

| Motion | Curve |
| --- | --- |
| Arrives | `cubic-bezier(0.2, 0.7, 0.2, 1)` |
| Arrives, large surface | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Travels between two places | `cubic-bezier(0.45, 0, 0.15, 1)` |
| Leaves | `cubic-bezier(0.4, 0, 1, 1)`, or just fades |
| Color, opacity | `linear` or `ease-out` |
| Progress | `linear` |

Ease-in on something arriving is the most common cause of "it feels slow": for the first third of the time nothing seems to happen. The keyword `ease` is acceptable and characterless. Two or three curves are enough for a product.

## Tokens

```css
:root {
  --motion-instant: 90ms;
  --motion-quick: 140ms;
  --motion-base: 200ms;
  --motion-large: 280ms;
  --ease-enter: cubic-bezier(0.2, 0.7, 0.2, 1);
  --ease-enter-large: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-move: cubic-bezier(0.45, 0, 0.15, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
}
```

If the project has tokens, extend those. In script, read them once: `getComputedStyle(document.documentElement).getPropertyValue('--motion-base')`.

## Springs

A spring has no duration. It has a start, a target, and a velocity, so it can be redirected at any moment without a visible seam. Use one wherever a finger or pointer was in control: drawers, sheets, sliders, cards, reordering. For a menu that opens on click, a curve is simpler and looks the same.

Think in two numbers:

| | Response (seconds) | Bounce |
| --- | --- | --- |
| Interface default | 0.3 to 0.4 | 0 |
| Settling after a drag | 0.35 to 0.5 | 0 to 0.15 |
| Playful product, small object | 0.4 to 0.5 | 0.2 to 0.3 |
| Text, data, dialogs | any | 0, always |

Libraries name these differently: Motion takes `{ type: 'spring', duration, bounce }` or stiffness and damping. The conversion, with mass 1: `stiffness = (2π / response)²` and `damping = 4π(1 - bounce) / response`. A damping ratio of 1 does not overshoot. Copying stiffness values between libraries works only if both use the same units.

`linear()` can draw a spring in CSS:

```css
:root {
  --spring: linear(0, 0.019 2.5%, 0.08 5.5%, 0.162 8.5%, 0.362 15%, 0.542 21.5%, 0.694 28.5%, 0.801 35.5%, 0.886 44%, 0.944 54.5%, 0.978 67.5%, 1);
  --spring-duration: 471ms;
}
```

This is the shortened output of `spring.mjs --duration 0.35 --bounce 0`. It fixes the duration and does not know the finger's velocity, so it is for clicks and not for releases. The settling time is longer than the response because the tail is slow; people perceive the first part.

## Distance and scale

| Element | From |
| --- | --- |
| Menu, tooltip | 4 to 8px from the trigger, or scale 0.96 to 0.98 |
| Dialog | 8 to 12px, or scale 0.97 |
| Toast | 16px from its edge, or its own height |
| Sheet, drawer | Its full size: it is attached to that edge |
| Page content | 8 to 24px in the direction of travel |
| Press | Scale 0.97 to 0.98 on buttons, none on wide rows |

Never scale from 0. Nothing in the world appears from a point. Set `transform-origin` to the side of the trigger, and update it when the menu flips.

## Several things at once

- Move the container, not its children. One movement is calmer than ten.
- Stagger only when the order says something. Use 20 to 40ms between items, for the first five or six, and at most 200ms in total.
- When one thing replaces another, overlap them. Waiting for the exit doubles the time.
- Things that belong together share duration and curve.
- Opacity can finish earlier than movement, so text is readable before it stops.
- Input works from the first frame.
