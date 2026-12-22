# Color

Read when: Choosing a palette, building light and dark themes, or repairing a page that looks washed out, garish, or like a starter kit.

## Find the source

A palette needs an origin you can point to. Otherwise the most frequent one arrives.

| Source | Example |
| --- | --- |
| Material of the trade | Wine must, wet slate, copper, undyed wool |
| The place | Tbilisi plaster in the evening, the Black Sea in November |
| Existing objects | Container paint, warning labels, old packaging |
| The photographs that will be used | Neutrals sampled from their shadows |
| Convention in the field that carries meaning | Chart colors sailors know, blood-type labels |

Sample from the real thing. Then ask whether a competitor would have arrived at the same color. If so, go one step further into the subject.

## Choose a strategy

| Strategy | Effect | Suits |
| --- | --- | --- |
| Neutrals and one accent | Calm; the accent has authority | Tools, services, long reading |
| Two inks, as in printing | Character with discipline | Culture, food, local business |
| One strong field color with black or white text | Memorable at once | One message, short pages |
| Neutrals only; photographs bring the color | The product is the hero | Shops, portfolios, architecture |
| Color as code, with names | Information | Transport, categories that really exist |

Give each a proportion before starting, such as 85 percent neutral, 12 percent dark, 3 percent accent. Equal shares look restless.

The accent has one job, usually "you can act here". If it is also used for headings, icons, and backgrounds, it no longer says anything.

## Build the roles

```bash
node scripts/palette.mjs "#7a2e1d"
node scripts/palette.mjs "#7a2e1d" --neutral-hue 80 --tint 0.012
node scripts/palette.mjs check "#6b6b6b" "#f4f1ea"
```

The solver works in OKLCH, where equal steps of lightness look equal. It keeps your color exactly as it is for the light theme, picks readable text for it, and moves the others until they reach their contrast on every ground they can appear on. It supplies `page`, `surface`, `sunk`, `border`, `border-control`, `text`, `text-muted`, `accent`, `accent-hover`, `on-accent`, `accent-soft`, `accent-text`, `focus`, and soft and text pairs for danger, warning, and success.

It guarantees legibility, not beauty. Look at the result and adjust:

- `--neutral-hue` warms or cools the grays independently of the accent. Opposite temperatures give tension, the same hue gives calm.
- `--tint` from 0 to about 0.015. Above that, the grays become a color of their own.
- If the accent is close to red, make danger differ in more than color.

## Rules that hold

- Body text on its ground: at least 4.5:1, and better above 7:1. Large text, control borders, icons, and focus: 3:1.
- Text on a tinted ground takes a darker shade of that hue, not gray.
- Pure black on pure white is harsh in long text, and near-black on off-white is not automatically warmer. Decide by the subject.
- A gradient needs a reason: a sky, a depth, a brand mark. Then it appears once, between neighboring hues.
- Meaning is never carried by color alone.

## Dark theme

Offer one if people will use the product at night or for hours. It is a second design, not an inversion.

| Light | Dark |
| --- | --- |
| Depth from shadow | Depth from lighter surfaces |
| Saturated accent | Lighter and less saturated |
| Weight 400 | The same can look bolder; check |
| White surface | Near-black with a slight tint, about 17 to 22 percent lightness in OKLCH |
| Photographs as they are | Slightly dimmed if they glare |

`light-dark()` with `color-scheme: light dark` follows the system. For a manual switch, set `color-scheme` on the root element and store the choice.

## Check

View it in grayscale: is the order intact? Count the saturated hues in the census: more than three or four needs a reason. Look at the whole page small: is the accent where the action is, and nowhere else?
