# Reduced motion

Read when: Implementing or reviewing motion for people who asked their system to reduce it, or anything that moves on its own.

The setting means "less movement", not "no feedback". Large movement, zooming, parallax, and spinning can cause nausea and dizziness lasting hours. Small fades do not.

## What replaces what

| Normal | Reduced |
| --- | --- |
| Slide or scale in | Fade of about 100ms, or instant |
| Drawer slides from the edge | Fade in place |
| Element travels across the page | Appears in the new place; highlight it briefly by color |
| List reorders with movement | Instant |
| Page transition | Instant, or a short cross-fade |
| Drag | Still follows the finger; settles at once |
| Parallax, zoom on scroll | Static |
| Autoplaying video or animation | Still image with a play button |
| Spinner | A slow opacity change, or the text "Loading" |
| Progress bar | Same |
| Color change on hover or press | Same |
| Smooth scrolling to a section | Jump |

## CSS

Write the still version as the base and add movement for those who accept it:

```css
.panel { transition: opacity 100ms linear; }

@media (prefers-reduced-motion: no-preference) {
  .panel { transition: opacity 160ms linear, transform 160ms var(--ease-enter); }
  .panel[data-state="closed"] { transform: translateY(6px); }
  html { scroll-behavior: smooth; }
}
```

This way forgetting a case leaves something still, not something moving.

If a codebase has too much motion to redesign now, a global stop is a safe temporary measure, as long as no code waits for end events:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}
```

It also removes helpful fades and freezes spinners after one turn, so replace it with real alternatives.

## Script

CSS rules do not reach `element.animate()`, canvas, video, GSAP, or a library's inline styles.

```javascript
const query = matchMedia('(prefers-reduced-motion: reduce)');

export const reducedMotion = () => query.matches;

export function onMotionPreference(listener) {
  const handle = () => listener(query.matches);
  query.addEventListener('change', handle);
  handle();
  return () => query.removeEventListener('change', handle);
}
```

Read it when the motion starts, not once at load, since people switch it while the page is open. In Motion, `<MotionConfig reducedMotion="user">` removes transform and layout motion and keeps opacity. In GSAP, use `gsap.matchMedia()`. On the server the preference is unknown, so render the still version.

## Things that move by themselves

Under WCAG 2.2.2, anything that starts on its own, lasts more than five seconds, and appears next to other content needs a way to pause, stop, or hide it, for everyone. Nothing may flash more than three times in a second.

## Check

Turn the setting on (the browser's developer tools can emulate it) and go through the same tasks. Everything still opens, closes, and completes; nothing waits; feedback is visible; nothing large moves. `motion-check.mjs` performs its interaction a second time with the setting on and lists what still moves.
