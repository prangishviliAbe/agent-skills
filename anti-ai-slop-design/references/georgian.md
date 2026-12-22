# Georgian and mixed scripts

Read when: The design contains Georgian, or Georgian together with Latin text, codes, or numbers.

Designs made for English fail in Georgian in ways that English readers do not see: a fallback font, letters that touch, capitals that turn into another font, buttons that burst. Set the first draft with Georgian text.

## The script

Mkhedruli has no upper and lower case. Words have a rhythm of ascenders and descenders (ქ, ყ, ჩ, წ, ჭ, ჯ, ღ, ფ), and its round letters look larger and denser than Latin lowercase at the same size. Three rules follow:

1. **Hierarchy comes from size, weight, space, and color.** There are no capitals to lean on.
2. **Letters need their own space.** Tracking of 0, or slightly positive at small sizes. Negative tracking made for Latin headlines makes Georgian letters collide.
3. **Lines need more room.** About 1.6 to 1.7 for text, and 1.2 to 1.3 for headings.

`text-transform: uppercase` is not harmless. Browsers convert Mkhedruli to Mtavruli (U+1C90 to U+1CBF), which many fonts do not contain, so the browser fetches the letters from another font. Reset it for Georgian. Use Mtavruli only on purpose, for a headline, in a font that has it.

There is no italic. A slanted Georgian word is a distortion made by the browser. Emphasize with weight.

## Fonts

| Check | How |
| --- | --- |
| The font contains Georgian in each weight used | `design-census.mjs` lists the fonts that drew Georgian text |
| ₾, №, „ “, and – are included | Type them and look |
| Both scripts look equal in weight and size | Set "GE-10482 თბილისი Tbilisi" and squint |
| License covers web use | Read it |

Noto Sans Georgian, Noto Serif Georgian, and FiraGO cover the script with several weights and can be matched with Latin faces. Google Fonts can be filtered by Georgian, and Georgian foundries publish more characterful faces. If a brand's Latin font has no Georgian, choose the partner deliberately, by comparing them side by side at the real sizes. Never leave it to the fallback.

```css
:root { --font-text: "Brand Latin", "Noto Sans Georgian", sans-serif; }

:lang(ka) {
  letter-spacing: 0;
  line-height: 1.65;
  font-style: normal;
}
:lang(ka) :is(h1, h2, h3), :is(h1, h2, h3):lang(ka) { line-height: 1.25; }
:lang(ka), :lang(ka) * { text-transform: none; }
```

If the two fonts differ in apparent size, correct it in the Georgian `@font-face` with `size-adjust` instead of changing sizes throughout the styles.

Mark the language: `lang="ka"` on the page or the passage. Font choice, quotation marks, and screen readers depend on it.

## Length

Georgian words are long and cannot be hyphenated automatically with any reliability. Plan for it:

- Buttons and tabs grow with their text and may wrap. No fixed widths, no `white-space: nowrap`.
- In narrow cells allow `overflow-wrap: anywhere`.
- Headlines need fewer words per line, so give Georgian its own maximum width.
- Five navigation items in English can be four in Georgian.

```text
გადამისამართებულია              one word, longer than most columns
მიწოდების ინსტრუქციის შენახვა    Save delivery instructions
დაგვიანებულია                   Delayed
ღვინის ქვევრი, ფქვილი, ჭყინტი    ascenders, descenders, dense shapes
GE-10482, თბილისი, 12 845,50 ₾  scripts, digits, and sign together
```

## Conventions

| | Georgian |
| --- | --- |
| Quotation marks | „ტექსტი“ |
| Numbers | 12 845,50 with a no-break space and a comma |
| Money | 12 845,50 ₾, sign after the number |
| Date | 14 ნოემბერი, 2026, or 14.11.2026 |
| Range | 9–12 დღე |
| Address | თქვენ or შენ, the same throughout |
| Language switch | ქართული / English, in their own scripts, no flags |

`Intl` formats these correctly for `ka-GE`.

## Making a virtue of it

The alphabet is one of the most distinctive there is. At large size, a single Georgian word can carry a page with no other image. Many Georgian sites hide this behind an English headline and small Georgian text. Reverse it: Georgian large and first, English as the second voice.

## Check

Look at the page in Georgian at 320px. Does any label break a button? Do lines of a headline touch? Is there a word in a different font, or an empty box? Is something still in English? Has a Georgian speaker read it? If not, say so.
