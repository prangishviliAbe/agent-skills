# Patterns that read as generated

Read when: Auditing a design, explaining why it looks generic, or replacing a specific cliché.

Each entry is a default, wrong because nobody chose it. Do not replace one with another from this page.

## Audit

List what is on the screen, including pseudo-elements, backgrounds, shadows, and hover styles. For each: does it inform, and what happens to it? Work from structure to detail, because the shadow of a card that should not exist does not matter.

```text
Purple logo                    approved            keep
"New: AI-powered" pill         says nothing        remove
Three feature cards            unequal ideas       one with evidence, two in a line of text
Dot on each card               reports nothing     remove, also ::before
Dot beside "Delayed"           labeled status      keep, add a shape
"10,000+ teams"                no source           remove, ask the owner for a real figure
Lines between table rows       help reading        keep, lighter
```

## Structure

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Badge, giant centered headline, gray sentence, two buttons, logos | It is everyone's first screen | Open with the thing itself: product, tool, object, offer. Each of the five parts has to earn its place |
| Logos, features, numbers, quotes, prices, questions, banner | A form that was filled in | List what the visitor must believe to act, in order. That is the outline |
| Three or four equal cards with icon, title, two lines | Equal boxes say equal importance | Rank them. The first gets space and proof, the rest a list, or nothing |
| Text left, image right, then reversed, repeated | Rhythm without cause | Change form when the content changes form |
| Bento grid | A layout looking for content | Only when tiles differ in kind and one leads |
| Everything in cards, cards in cards | Boxes do the work of hierarchy | Space, alignment, one divider |
| Each section 96px above and below, centered | No emphasis anywhere | Tight for related parts, open for the one that matters |
| Row of four big numbers | Usually invented, always interchangeable | One true number inside the sentence it supports |
| Three prices with the middle one raised | Reflex | The real plans. Recommend one only with a reason, in words |
| Accordion of questions nobody asked | Hides or repeats content | Answer the doubt where it arises |
| Final banner repeating the headline | Filler | The next step, with what is needed to take it |
| Four-column footer with "Product, Company, Resources" | Links to pages that do not exist | The links that exist, address, hours, legal |

## Type

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Inter, Geist, Poppins, or the system font by default | Sound fonts that say nothing here | Choose for a reason. A plain face that is set perfectly is a choice too |
| Display serif with one italic word | The second most likely page | Whole headlines in one voice; italics for meaning |
| Space Grotesk and mono labels for "tech" | Costume | Real commands, output, numbers |
| Gradient text | Decoration where legibility is needed | One solid color, larger or heavier |
| Small spaced capitals over each heading | Says what the heading says | Only for a date, category, or step that orients |
| Many sizes close together | No levels | Five to seven sizes with clear steps |
| Pale gray body text | Mistaken for refinement | Full contrast, less weight or size |
| Title Case In Headings | Reads as machine English | Sentence case |
| One word alone on the last line | Nobody looked | `text-wrap: balance`, a different measure, or an edit |

## Color

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Violet, indigo, blue-to-pink | The signature of generated pages | A color from the subject. If the brand is violet, flat and rare |
| Cream, serif, terracotta or forest | The fashionable escape, now a template | The same question: why this, here? |
| Black with neon | Pretends to be technical | Tinted dark neutrals, one restrained accent |
| A pastel for each card | Color without meaning | One accent. Categories get names |
| Untouched framework grays | Lifeless beside an accent | Neutrals tinted slightly toward one hue |
| Colored shadows and glows | Light from nowhere | Neutral shadow from above, or none |

## Surface

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Glass panels | Lower contrast, cost, no function | Opaque. Blur only under a bar that content scrolls behind |
| Blobs, aurora, mesh, spotlight, grain, dots, orbits, beams | Atmosphere in place of a subject | The subject, or a plain ground |
| Gradient or moving border | Ornament on a box | One quiet line, or none |
| Colored strip on a card's edge | The generated callout | Tone, a label, or placement |
| Large radius, large shadow, and border on everything | One recipe for all | Radius by size, shadow for what floats, one means of containment |
| Wavy or slanted dividers | A template's idea of flow | Space or a change of tone |

## Parts

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Icon in a tinted rounded square | An ornament dressed as information | No icon, or a plain one at text size where it helps recognition |
| "New", "Beta", "AI-powered" pills | Nobody asked | A sentence with a date, if there is news |
| Pulsing dot without a live source | A false signal | Remove. Real status has a word beside it |
| Browser frame with three dots, tilted laptop | Packaging | The screenshot, cropped to what matters, with a caption |
| Invented dashboard as the opening image | Not the product | A real capture |
| Overlapping avatars with "+2k", five stars | Invented proof | A named person who agreed, or nothing |
| Sparkle, wand, robot, brain | "AI" is not a benefit | A verb that says what it does |
| Emoji as icons or bullets | A chat habit | Words, or the icon set |
| Filled and outlined button pair in each section | Reflex | One action, named by its result |
| Colored toast, modal, and tooltip for everything | Reflex | Tell people where it happened |

## Motion

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| Blocks fading up on scroll | Delays reading, identical everywhere | Visible at once |
| Cards that rise or grow on hover | Promises a click that is not there | Tone change, on links and buttons only |
| Counting numbers, typing headlines, marquees | Withhold what people came for | Show it |
| Endless floating, pulsing, shimmering | A distraction beside every sentence | Motion that ends |
| Replaced scrolling, cursor followers, tilt, magnets | Takes away control | The browser's own |

## Image

| Pattern | Why it fails | Instead |
| --- | --- | --- |
| 3D shapes, gradient spheres | Depict nothing | Product, place, person, object, data |
| Flat people with laptops, isometric offices | Stock | A photograph, a drawing made for this, or none |
| Handshake, headset, team pointing at a screen | Stock | The real people, even in an ordinary photo |
| Generated photos of "our team" or "our work" | A lie that people notice | Never. Mark the slot as waiting for a real one |
| All images the same shape | Grid filler | Crop for the subject, size by importance |
