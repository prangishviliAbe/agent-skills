# Surfaces, icons, and images

Read when: Deciding corners, borders, shadows, and depth, or choosing icons, photographs, illustrations, or product captures.

## Pick one physical idea

| Idea | Edges | Depth | Suits |
| --- | --- | --- | --- |
| Paper | Square or nearly, hairlines | None; order by line and space | Documents, culture, precise services |
| Panel | Small radius, quiet borders | Tone steps; shadow only for what floats | Tools, dashboards |
| Object | Radius that follows the product | Soft, one light source | Consumer goods, handheld products |
| Field | No containers; large areas of color | None | One message, campaigns |

Mixing them, such as hairlines here and floating soft cards there, is what makes a page look assembled.

## Corners

Set three values by element size, for example 4px for controls, 8px for containers, and 0 for images that touch the edge. Nested corners: inner radius equals outer radius minus the gap. Full pills are for tags that can be removed or for switches, not for every button by default.

## Lines and depth

- One line weight, one or two tones. A line separates things that space cannot.
- Containment by one means: line, tone, or shadow.
- Shadows have one light source from above and grow with distance: small for a menu, larger for a dialog. Two layers, one tight and one wide, look more natural than one.

```css
:root {
  --shadow-menu: 0 1px 2px rgb(20 18 15 / 0.08), 0 6px 16px rgb(20 18 15 / 0.10);
  --shadow-dialog: 0 2px 6px rgb(20 18 15 / 0.08), 0 20px 48px rgb(20 18 15 / 0.18);
}
```

- On dark grounds, use a lighter surface and a faint line instead.

## Icons

An icon earns its place when it is recognized faster than the word: search, close, download, play. Elsewhere a word is better, and beside a heading an icon is usually filler.

- One family, one stroke weight, sizes of 16, 20, or 24px on whole pixels.
- Same optical size as the text beside it, aligned to its middle.
- Always with a label, except for the handful everyone knows, and those have an accessible name.
- No tinted square around it, and no different color for each.

If the project needs something of its own, draw one small set of symbols from the subject and use it where it means something.

## Photographs

A true, ordinary photograph beats a beautiful one of something else.

1. Use what exists. Ask the owner for photos of the place, product, and people. A phone and daylight are enough.
2. Choose by what it shows. Each image should answer a question the text raises.
3. Crop to the subject. A detail at large size is often stronger than the whole scene.
4. Give a set the same light: match white balance and contrast. Do not cover it with a color filter to hide differences.
5. Set `object-position` so that the subject survives every width, and check faces.
6. Write captions with facts: what, where, when.

Text over a photo needs a calm area that the photo really has, or a solid panel. Dark gradients over images are a repair, so choose another crop first.

If there are no images, design without them. Type, a table, a drawing of the real process, or a map is honest. Never fill the gap with random stock or a generated "team". Where a real image is still to come, leave a plainly marked slot with its content and size: "Photo: loading bay, wide, daylight".

Generated images may be used for things that are clearly illustration, if the owner agrees. Never for people, places, products, or results presented as real.

## Product captures

- Real screens with believable data, no personal information.
- Crop to the part being discussed, at a size where it can be read.
- No browser frame, tilt, or reflection. A hairline border is enough if the ground has the same color.
- Take it at double resolution, and again for the dark theme if there is one.

## Charts and diagrams

They count as images here, and are often the best ones, since no competitor has the same data. Draw the actual route, load, schedule, or result. Label directly instead of using a legend, use one accent for what matters and gray for the rest, start bars at zero, and state the source and date.

## Check

At 300 percent zoom: are corners concentric, borders not doubled, icons sharp, crops deliberate? In the whole view: does every image show something that is true of this subject only?
