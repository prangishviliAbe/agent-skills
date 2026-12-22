# Performance

Read when: A page, interaction, endpoint, or build is slow, or before adding something heavy.

Measure, find the largest part, change that, measure again in the same way. Improvements that are not measured are often zero.

## Which kind of slow

| Complaint | Measure | Target at the 75th percentile of real visits |
| --- | --- | --- |
| "Takes long to appear" | Largest Contentful Paint | 2.5s or less |
| "Feels sluggish when I click" | Interaction to Next Paint | 200ms or less |
| "Things jump around" | Cumulative Layout Shift | 0.1 or less |
| "The server is slow" | Time to first byte, query timings | Under about 800ms to first byte |

Field data shows what users have. Lab tools (Lighthouse, a performance trace) show why. A good score on a fast laptop proves little. Test with 4x CPU slowdown and a slow network profile.

## Slow to appear

Break LCP into its four parts and fix the largest:

| Part | If it dominates |
| --- | --- |
| Time to first byte | Cache, a region closer to users, slow queries, sequential awaits, redirects |
| Delay before the main image or text starts loading | It is found late. Put it in the HTML, not in CSS or script; `fetchpriority="high"`; never `loading="lazy"` on it |
| Its download time | Right size with `srcset` and `sizes`, AVIF or WebP, CDN |
| Delay before it is drawn | Render-blocking CSS and script, fonts, content hidden until an animation or hydration |

Fonts: self-host, subset to the scripts used, preload only what the first view needs, `font-display: swap` with a metric-matched fallback. A Georgian page that loads only a Latin subset downloads a font it cannot use.

## Slow to respond

Find the long task in a performance trace, then:

- Do less: smaller lists, fewer re-renders, no layout reads after writes in a loop.
- Do it later: update the visible part first and yield before the rest (`scheduler.yield()` where supported, otherwise a zero timeout).
- Do it elsewhere: a worker, or the server.
- Ship less: third-party tags are often the largest cost. List them and ask which are used.

In React, profile first. Usual fixes are moving state down to the component that uses it, passing slow children through as `children`, and splitting a context. If the React Compiler is on, manual `memo` and `useMemo` are mostly unnecessary.

## Moving layout

Reserve space for images, ads, embeds, and late banners. Insert new content below what is being read, or on user action. Animate `transform`, not `height` or `top`. Match fallback font metrics with `size-adjust`.

## Slow server

1. Log the time and the queries for one request.
2. Many similar queries: N+1. Load them together.
3. One slow query: look at its plan. See [database.md](database.md).
4. Slow external call: a timeout, a cache, or after the response.
5. Awaits that do not depend on each other: start them together.
6. Only then add a cache. Write down who may see the entry, how old it may be, and what clears it. Per-user data under a shared key is a data leak.

## Large bundles

Run the bundle analyzer. Look for whole-library imports, moment-style date libraries, duplicate versions, server code or large JSON in client files, polyfills for browsers nobody uses, and an editor or chart library loaded on every page. Load heavy, rarely used parts on demand.

## Report

```text
Product page, 4x CPU, Slow 4G, median of 5 runs
LCP   4.1s -> 2.2s   hero image was lazy-loaded and 1.8MB; now eager, 140KB AVIF
INP   not measured   needs field data
Bundle 412KB -> 298KB gzip   date library replaced by Intl
```

Give the conditions and the number of runs. One run is noise.
