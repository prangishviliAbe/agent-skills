# Undoing framework defaults

Read when: Building with Tailwind, shadcn/ui, Material UI, Bootstrap, or a template, or when the generic look comes from the kit.

A kit's defaults are somebody's neutral. Unchanged, they are the clearest sign that nobody decided. Set the tokens before writing the first component, and make the defaults hard to reach.

## Tailwind 4

```css
@import "tailwindcss";

@theme {
  --color-*: initial;                 /* removes the stock palette, so bg-indigo-600 cannot happen */
  --color-page: #fbf9f5;
  --color-surface: #ffffff;
  --color-line: #e2ddd3;
  --color-line-strong: #8d877a;
  --color-ink: #211d17;
  --color-ink-soft: #686156;
  --color-accent: #7a2e1d;
  --color-on-accent: #ffffff;

  --font-sans: "FiraGO", "Noto Sans Georgian", sans-serif;

  --text-*: initial;
  --text-sm: 0.875rem;      --text-sm--line-height: 1.45;
  --text-base: 1.0625rem;   --text-base--line-height: 1.6;
  --text-lg: 1.375rem;      --text-lg--line-height: 1.4;
  --text-xl: 1.875rem;      --text-xl--line-height: 1.25;
  --text-display: clamp(2.5rem, 1.25rem + 5.5vw, 5.5rem);
  --text-display--line-height: 1.02;

  --radius-*: initial;
  --radius-control: 4px;
  --radius-box: 8px;

  --shadow-*: initial;
  --shadow-menu: 0 1px 2px rgb(33 29 23 / 0.08), 0 6px 16px rgb(33 29 23 / 0.1);

  --ease-enter: cubic-bezier(0.2, 0.7, 0.2, 1);
}
```

`--color-*: initial` is the important line. With it, a class from habit produces nothing, and the omission is visible. Generate the values with `palette.mjs`. In Tailwind 3 the same is done by setting `theme` (not `theme.extend`) in the configuration. Check the installed version first.

Arbitrary values such as `text-[13px]` and `mt-[18px]` are where a system leaks. Each is a missing token or a mistake.

## shadcn/ui and similar

The components are yours to edit, so edit them. Out of the box they share a look that everyone recognizes.

| Default | Decide |
| --- | --- |
| `rounded-md` to `rounded-xl` everywhere | Your radii by size |
| Zinc or slate neutrals | Your roles, mapped to `--background`, `--foreground`, `--primary`, `--border`, `--ring` |
| `Card` around everything | Remove the wrapper; use space |
| `text-muted-foreground` for any second line | Only for what is less important, with enough contrast |
| `Badge` as decoration | Only for a status that changes |
| Lucide icon beside each heading | None |
| `transition-all`, `hover:shadow-lg` | Named properties, tone change |
| Ghost and outline button pairs | One action, links for the rest |
| The demonstration dashboard | The screen this user needs |

Keep what is good in them: focus handling, keyboard behavior, and accessible markup. Change the appearance through tokens and variants, and not with overriding classes at each use.

## Material UI, Bootstrap, Ant Design

Change the theme object or variables (type, radius, palette, spacing, elevation, density), not single components. Turn off the ripple and the uppercase buttons in Material UI unless wanted. If the result has to look far from the kit, a headless library is less work than fighting it.

## Templates and page builders

Treat a template as a source of working code, not of design. Delete its sections first, and add back what your content needs. In WordPress and Elementor, set global fonts, colors, and container widths, then remove entrance animations, icon boxes, counters, and testimonials that came with the kit.

## Order of work in an existing project

1. Run `design-census.mjs` and `slop-scan.mjs`. Save the output for comparison.
2. Decide the direction. Without one, you only exchange defaults.
3. Replace tokens. A large part of the look changes at once.
4. Change structure and words on the most important page.
5. Repair shared components, then remove local overrides.
6. Run both again and compare.

Do it in steps that can be reviewed, and do not change behavior on the way.
