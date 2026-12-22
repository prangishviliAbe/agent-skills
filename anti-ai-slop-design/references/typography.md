# Typography

Read when: Choosing typefaces, building a scale, or setting text that looks flat, crowded, or unconsidered.

Most pages are mostly text. If only one thing is done well, it should be this.

## Choosing

Write down the job before opening a font catalog: how much is read, at what size, in which scripts, with how many numbers, and what tone.

| Question | Why it decides |
| --- | --- |
| Does it have every script and weight the content needs, including ₾, €, №, and figures that align? | Otherwise the browser mixes fonts, visibly |
| How does it look at the real body size on an ordinary screen? | Beauty at 80px says little about 16px |
| Can `1lI`, `0O`, and `rn` be told apart? | Codes, names, addresses |
| Is its tone right with your actual headline? | Judge with real words, never "Hamburgefonstiv" |
| May it be used on the web, and how heavy is it? | License, and under about 100KB per family after subsetting |

One family with a good range of weights is enough for most sites. Take a second only for a role the first cannot fill: display at large sizes, long reading, or code. Two faces that resemble each other look like an error, so pair by clear contrast.

A common face is fine when it is right. Say why in a sentence. If the sentence would fit any project, keep looking.

## Scale

Decide the body size and the largest size by looking at the content, then place the few steps between them.

| Page | Body | Ratio | Largest |
| --- | --- | --- | --- |
| Tool, dashboard | 14 to 16px | 1.15 to 1.2 | 24 to 32px |
| Service, shop | 16 to 18px | 1.2 to 1.3 | 40 to 64px |
| Long reading | 18 to 21px | 1.2 to 1.25 | 40 to 56px |
| One statement, poster-like | 16 to 18px | 1.4 or more, with a leap | 80px and up |

A steady ratio is neat and forgettable. For a page with a strong voice, leave a gap: small, body, and then something four or more times larger, with nothing between them.

```css
:root {
  --text-small: 0.875rem;
  --text-body: 1.0625rem;
  --text-lead: 1.375rem;
  --text-title: 1.75rem;
  --text-display: clamp(2.5rem, 1.25rem + 5.5vw, 5.5rem);
}
```

## Setting

| Property | Text | Large headings |
| --- | --- | --- |
| Line height | 1.5 to 1.65 | 1 to 1.15 |
| Line length | 45 to 75 characters | 15 to 30 |
| Tracking | 0 | -0.01 to -0.03em from about 40px, for Latin only |
| Weight | 400, up to 450 on dark grounds | 500 to 700, or light if it is large enough |
| Wrapping | `text-wrap: pretty` | `text-wrap: balance` |

- Longer lines need more line height, and shorter ones less.
- Distinguish levels by two properties, such as size and weight. One is often too subtle, and three is shouting.
- Headings sit closer to what follows than to what came before, by about half.
- Align running text to the start. Center only a few lines that stand alone.
- Use real typographic characters: quotes and apostrophes for the language, en dashes for ranges, a true minus, a no-break space between number and unit.
- `font-variant-numeric: tabular-nums` in tables, prices, and counters.
- Never fake bold, italics, or small capitals. `font-synthesis: none` makes a missing style visible during development.

## Large type

At display size, type is an image. Look at the space between individual letters and adjust pairs. Break lines by meaning, not by width. Pull the first letter to the left so that its stem, not its margin, meets the edge of the text below. Check it at the widths in between, where one long word overflows first.

## Loading

```css
@font-face {
  font-family: "Brand";
  src: url("/fonts/brand-latin.woff2") format("woff2");
  font-weight: 400 700;
  font-display: swap;
  unicode-range: U+0000-00FF, U+2010-2027, U+2030-205E, U+20AC, U+2212;
}
@font-face {
  font-family: "Brand Fallback";
  src: local("Arial");
  size-adjust: 104%;
  ascent-override: 92%;
}
:root { --font-text: "Brand", "Brand Fallback", sans-serif; }
```

The `size-adjust` and `ascent-override` values here are examples. Set them so that the fallback occupies the same lines as the real font; Next.js and similar tools calculate them. Preload only the file used in the first view. If visitors read Georgian or Cyrillic, load that subset too.

`design-census.mjs` prints which fonts really drew the text. A declared font that failed to load is one of the most common reasons why a page looks generic.

## Check

- Read a full paragraph on the page. Did you lose your line?
- Is there a heading with a single word on its last line, at any width?
- Do numbers in columns align?
- Are there more than seven sizes or three weights?
- Is any text set below 13px, or gray on gray?
