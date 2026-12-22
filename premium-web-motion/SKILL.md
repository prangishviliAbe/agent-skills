---
name: premium-web-motion
description: >-
  Design, build, tune, and debug motion on the web: hover and press feedback, menus, dialogs,
  drawers, accordions, toasts, tabs, page and view transitions, list reordering, drag and swipe,
  scroll-linked effects, loading, and motion tokens, in CSS, the Web Animations API, React, Motion,
  or GSAP. Use for "add animation", "make it smoother", "make it feel premium", janky, slow, or
  jumpy transitions, a dialog or menu that glitches when toggled quickly, springs and easing,
  reduced motion, or a review of how a site moves. Bundles a checker that performs the interaction
  in a real browser, lists what animates, reverses it halfway to expose interruption bugs, and
  repeats it under reduced motion, plus a tool that turns a spring into CSS linear() easing. Gives
  each motion a purpose, exact timing, safe interruption, and a reduced form, and removes the rest.
---

# Premium web motion

Motion feels expensive when it is quick, connected to what the hand did, and never in the way. People notice it as responsiveness, not as animation. Two things produce that: animating very little, and making what remains physically believable, including when it is interrupted.

## 1. Decide whether it moves

| The motion would | Then |
| --- | --- |
| Confirm that a press or drag was received | Do it, starting within 100ms |
| Show where something came from or went | Do it, small |
| Keep an object recognizable while it changes place | Do it |
| Show that real work is going on | Do it, truthfully |
| Draw the eye to one change that would be missed | Once |
| Respond to something done dozens of times an hour, or by keyboard | Make it instant |
| Make the page feel lively | Leave it out |

The last row covers what most often marks a site as generated: sections fading up on scroll, staggered page entrances, cards that lift on hover without being links, counting numbers, typewriter headlines, marquees, floating shapes, animated gradients and borders, parallax, cursor followers, and replaced scrolling. Do not add them, and remove them from the part you are changing. If the user explicitly asks for one, build it well: finite or pausable, with a reduced form, and never blocking content.

## 2. Specify it

Write the motion down before coding it. If a line is hard to fill in, the motion is not decided yet.

```text
Filter panel
Purpose:   comes from the button that opened it
Open:      opacity 0 to 1, translateY 6px to 0, scale .98 to 1, origin top right, 160ms ease-out
Close:     opacity to 0, 110ms, no movement
Interrupt: pressing again mid-way reverses from where it is
Reduced:   opacity only, 100ms
Keyboard:  same; focus is already inside at the start
```

**Timing, in short.** Feedback 80 to 120ms. Small surfaces 120 to 180ms. Dialogs, sheets, and moving objects 200 to 300ms. Exits about a third shorter. Above 400ms, interface motion feels slow. Entering things use ease-out, things that move across the screen use ease-in-out, and things a finger released use a spring. Move 4 to 16px and scale by 2 to 5 percent. The full tables, tokens, and spring settings: [timing.md](references/timing.md).

## 3. Build it so it cannot break

1. **State decides, motion follows.** The application knows whether the panel is open. The animation draws the difference. Never let a timer or an end event decide the state.
2. **Use CSS transitions for anything with two states.** They reverse from the current position with no code. Keyframes restart from the beginning.
3. **Start from what is on screen.** A new motion begins at the current value, not at the assumed one.
4. **Move `transform` and `opacity`.** Other properties need a measured reason.
5. **Content does not depend on it.** With no script, no support, or an animation that never runs, everything is visible and usable. No `opacity: 0` in the server's HTML.
6. **What is leaving cannot be clicked or focused.**
7. **Clean up** animations, frames, listeners, and observers when the component goes away.

Take the smallest tool that does the job: CSS, then the Web Animations API, then the library the project already has. Tested code for the usual cases: [recipes.md](references/recipes.md). Exit animations, framework integration, and race conditions: [interruption.md](references/interruption.md). Dragging and springs: [gestures.md](references/gestures.md). Page transitions and scroll: [navigation-and-scroll.md](references/navigation-and-scroll.md).

For a spring in plain CSS:

```bash
node scripts/spring.mjs --duration 0.35 --bounce 0
```

It prints a `linear()` curve and the matching duration, and warns when the overshoot is too lively for interface elements.

## 4. Reduced motion is a second design

People turn it on because movement makes them ill or distracted. Replace travel, zoom, and parallax with an instant change or a short fade, and keep feedback, progress, and focus. Handle it in script as well as in CSS. Per-pattern replacements: [reduced-motion.md](references/reduced-motion.md).

## 5. Prove it

```bash
node scripts/motion-check.mjs http://localhost:3000 --trigger "#filters" --dismiss Escape --cpu 4
```

It opens the page in installed Chrome, Edge, or Chromium (Node 22 or newer, nothing to install), performs the interaction, and lists every animation the browser ran with its properties, duration, and curve. Then it closes the thing, reopens it halfway through, and compares the result with a normal opening. An interruption bug means a stale timer or callback won. It repeats all of this with reduced motion on. Script paths are relative to this skill's folder; use the full path.

It cannot judge feel. After it passes, watch the interaction yourself:

- at 10 percent speed in the browser's animation panel, for path, origin, and overlap
- at full speed, ten times in a row. If you are tired of it, shorten or remove it
- on a phone or a slow machine if there is one

When something stutters: [performance.md](references/performance.md).

## Diagnosis

| It feels | Usually | Do |
| --- | --- | --- |
| Slow | Too long, or ease-in at the start | Under 200ms, ease-out |
| Cheap | Bounce, large distance, everything at once | No overshoot; 8px; one container moves |
| Abrupt | No curve, or a jump at the end | Check easing and the final styles |
| Generated | Everything fades up in the same way | Remove the entrances |
| Jumpy when toggled fast | Keyframes, or a timer in charge | Transition, one owner of state |
| Closes by itself after reopening | Old timeout or end handler | Cancel it, or check the current state when it fires |
| Stuck invisible | Waiting for an event that never came | Do not depend on `transitionend` |
| Stuttering | Layout or paint each frame, busy main thread | Transform only; profile |
| Blurry | Text being scaled, fractional position | Fade text; end at whole pixels |

## Report

Say what moves and why, what you removed, the final values, and what you exercised: normal use, reversal, repetition, keyboard, reduced motion, and on which browser. Never promise a frame rate. State what was measured and where, and mark the rest **Not run**.

Skill by **Abe Prangishvili** — [github.com/prangishviliAbe/agent-skills](https://github.com/prangishviliAbe/agent-skills)
