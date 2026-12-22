# Accessible patterns

Read when: Building or reviewing a dialog, menu, tabs, combobox, custom control, or dynamic content, or checking an interface against WCAG 2.2 AA.

The order of preference: a native element, then the project's tested component library, then a custom widget built to the ARIA Authoring Practices. ARIA adds promises about behavior; it does not add the behavior. A `div` with `role="button"` still needs focus, Enter, Space, and disabled handling written by hand.

## Keyboard contract

| Component | Keys | Focus |
| --- | --- | --- |
| Button | Enter, Space | Stays |
| Link | Enter | New page: top. Same page: the target |
| Dialog | Escape closes, Tab stays inside | Into the dialog; returns to the opener |
| Menu | Arrows move, Enter or Space activates, Escape closes, letters jump | First item; returns to the button |
| Tabs | Arrows move between tabs, Tab goes to the panel | One tab is in the tab order |
| Radio group | Arrows move and select | One stop for the group |
| Combobox | Down opens and moves, Enter selects, Escape closes, then clears | Stays in the input (`aria-activedescendant`) |
| Disclosure | Enter, Space | Stays |
| Tooltip | Appears on focus, Escape hides | Never receives focus; never holds a link |
| Grid or drag list | Arrows, plus buttons or keys to move an item | Follows the item |

`role="menu"` is for application menus. Site navigation is a list of links with a disclosure button.

## Dialog

```html
<button type="button" id="open-rename">Rename</button>

<dialog id="rename" aria-labelledby="rename-title">
  <form method="dialog">
    <h2 id="rename-title">Rename project</h2>
    <label for="project-name">Project name</label>
    <input id="project-name" name="name" autocomplete="off" autofocus>
    <button value="cancel" formnovalidate>Cancel</button>
    <button value="save">Save name</button>
  </form>
</dialog>
```

```javascript partial
const dialog = document.getElementById('rename');
document.getElementById('open-rename').addEventListener('click', () => dialog.showModal());
dialog.addEventListener('close', () => { if (dialog.returnValue === 'save') save(dialog.querySelector('input').value); });
```

`showModal()` supplies the focus trap, Escape, the inert background, and the return of focus. Put `autofocus` on the first field, on the least destructive button for a dangerous question, or on the heading (with `tabindex="-1"`) for a long text. If removing the opener is the result, send focus somewhere sensible, such as the next row or the list heading.

## Tabs

```javascript
// <div role="tablist"> of <button role="tab" aria-controls="panel-id">, and panels with role="tabpanel".
export function setupTabs(list) {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const select = (tab, focus = false) => {
    for (const each of tabs) {
      const on = each === tab;
      each.setAttribute('aria-selected', String(on));
      each.tabIndex = on ? 0 : -1;
      document.getElementById(each.getAttribute('aria-controls')).hidden = !on;
    }
    if (focus) tab.focus();
  };
  list.addEventListener('click', event => { const tab = event.target.closest('[role=tab]'); if (tab) select(tab); });
  list.addEventListener('keydown', event => {
    const rtl = getComputedStyle(list).direction === 'rtl';
    const at = tabs.indexOf(document.activeElement);
    const next = { ArrowRight: rtl ? at - 1 : at + 1, ArrowLeft: rtl ? at + 1 : at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (at < 0 || next === undefined) return;
    event.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length], true);
  });
  select(tabs.find(tab => tab.getAttribute('aria-selected') === 'true') ?? tabs[0]);
}
```

## Focus

```css
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
html { scroll-padding-block: 5rem 2rem; }   /* keeps the focused element clear of sticky bars */
```

- Remove an outline only in the same rule that supplies a stronger replacement.
- Focus order follows reading order. Do not use a positive `tabindex`, and do not reorder with CSS what people tab through.
- After a client-side page change, move focus to the new heading and update the title.
- When content is removed, focus must not fall to the top of the page.

## Names

| Element | Name comes from |
| --- | --- |
| Icon button | `aria-label` naming the action: "Close", "Delete GE-10482" |
| Field | `<label>` |
| Repeated "Edit" buttons | Include the object, visually or in hidden text |
| Image that informs | `alt` saying what matters here |
| Image that decorates | `alt=""` |
| Chart | A sentence with the finding, plus the data as a table nearby |
| Status shown by color | The word as well |

The visible label must be part of the accessible name, or speech users cannot call the control by what they see.

## New in WCAG 2.2, often missed

| Criterion | Means |
| --- | --- |
| Focus not obscured | Sticky headers and cookie bars do not cover the focused element |
| Dragging movements | Everything done by dragging also has a click or key alternative |
| Target size (minimum) | 24 by 24px, or enough space around it |
| Consistent help | Help is in the same place on every page |
| Redundant entry | Do not ask twice in one process |
| Accessible authentication | No memory or puzzle test without an alternative |

## How to test

| Check | How | Finds |
| --- | --- | --- |
| Automatic | `ui-check.mjs --keyboard`, axe if the project has it | Contrast, names, target size, structure |
| Keyboard | Unplug the mouse and complete the task | Traps, invisible focus, missing keys |
| Zoom | 200% text, and 400% page zoom or a 320px width | Clipping, overlap, sideways scroll |
| Screen reader | NVDA with Firefox or Chrome, VoiceOver with Safari | Missing names, silent changes, wrong roles |
| Preferences | Reduced motion, forced colors, dark theme | Vanishing borders and icons |

In forced-colors mode backgrounds and shadows disappear. Anything drawn only with those, such as a selected state or a custom checkbox, needs a real border or a system color.

Report what was tested and how. "Keyboard: complete. Screen reader: not run" is useful. "Fully accessible" is not a claim a review can support.
