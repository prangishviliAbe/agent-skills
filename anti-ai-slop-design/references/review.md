# Judging and finishing

Read when: A version is rendered and has to be judged, or before delivering any visual work.

## The loop

1. Render with real content and loaded fonts.
2. Look at the whole. Write down the three things that are most wrong, in order.
3. Correct the first at its source. Often the others change with it.
4. Render again. Compare with the previous version, not with your intention.
5. Stop when a full pass finds only things you would not mention to anyone.

Expect several rounds. If the third correction to the same element does not help, the problem is one level higher: in the structure, or in the idea.

```bash partial
node <skill>/scripts/design-census.mjs http://localhost:3000 --out .design
node <skill>/scripts/design-census.mjs http://localhost:3000 --width 375 --out .design/phone
node <skill>/scripts/design-census.mjs http://localhost:3000 --dark --out .design/dark
node <skill>/scripts/slop-scan.mjs --changed src
```

If you have another way to see the page, such as a browser tool, use it for the looking. The census still helps with the counting. If the images cannot be viewed at all, say that the visual review was not done.

## Reading the census

| Line | Look for |
| --- | --- |
| Drawn with | Your fonts, not Arial, Times, or a system font. Georgian in one family |
| Font sizes | Five to eight, with clear steps |
| Fills by area | One or two grounds dominating, the accent at a few percent |
| Radii, spacing | A few values that repeat |
| Observations | Each needs an answer: fix it, or say why it is right |

A quiet census with a dull page means that the system is consistent and the direction is missing.

## Looking, in this order

**From across the room** (the blurred image). What is first? Is it the right thing? Are there bands of equal weight? Is there one point of tension?

**As a visitor.** What is this, for whom, and what can I do? Is there a sentence or image that could only be here? Where do I stop reading?

**As a rival.** Which part would you mock? Fix that part.

**With a magnifier** (300 percent):

```text
Edges       same left edge for text, images, and controls; nothing off by 1 to 3px
Headings    no lone last word; lines broken by meaning; closer to their own text
Padding     looks equal on all sides, which for text needs slightly less on top
Lines       not doubled, one weight; none at the end of a list
Icons       one weight; aligned with the text's middle
Images      sharp; subject kept; no stretched or missing ones
Numbers     aligned; units attached; correct signs
Text        real quotation marks and dashes; no placeholder; one name for each thing
States      hover, focus, pressed, disabled, empty, error; nothing shifts
Widths      320, 768, 1280, and one in between; also very wide
```

## Comparing versions

When choosing between two, look at them side by side and small. Decide which one belongs more to this subject, then which is clearer, then which is more beautiful, in that order. Do not blend them. Blends lose what made each of them good.

## Critique for someone else

Begin with the most important problem, not the first on the page. For each: what is there, what it does to the visitor, and a change that can be built. Say what is good and should survive. Distinguish a problem from a preference.

```text
1. The page does not say what the company does until the fourth screen.
   The opening is a slogan and an abstract shape. Open with the tracking field and the
   sentence "Parcels from Germany to Tbilisi in 9 to 12 days", which is now in the FAQ.

2. Six equal cards hide the one service most people want.
   Give air freight the width of the page with its price table. List the other five.

3. Inter is declared but not loaded, and Georgian falls back to Sylfaen.
   Load one family for both scripts. This alone will change the impression.

Keep: the warehouse photographs and the plain tariff table.
```

## Before delivering

- The seven tests in the main file pass.
- No invented fact or person. Open items are marked and listed for the owner.
- Focus is visible, contrast holds, and everything works without a mouse.
- The report names what was looked at. The rest is **Not run**.
