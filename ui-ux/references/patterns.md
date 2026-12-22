# Choosing patterns

Read when: Deciding which component or layout fits, or designing a table, dashboard, search, filter, dialog, or bulk action.

## By task

| The person needs to | Use | Avoid |
| --- | --- | --- |
| Choose one of 2 to 5 | Radio buttons, all visible | A dropdown that hides them |
| Choose one of 6 to 15 | Select | |
| Choose one of many | Combobox with search | A select with 200 entries |
| Choose several | Checkboxes; combobox with removable selections for many | Multi-select list boxes |
| Turn something on, effective at once | Switch | A switch that also needs Save |
| Agree, or include something in a form | Checkbox | Switch |
| Enter a known date | Text field with the format shown | A calendar for a birthday |
| Pick a date relative to others | Calendar | |
| Enter a small number | Number field with steppers | A slider where precision matters |
| Compare items on the same attributes | Table | Cards |
| Browse things recognized by their picture | Image grid | Table |
| Scan and open one | List | Cards with four lines of metadata |
| See one thing in depth | Its own page | A dialog with scrolling |
| Look at details while keeping the list | Side panel, with its own URL | |
| Answer one question before going on | Dialog | A dialog for a long form |
| Switch between views of the same thing | Tabs | Tabs as steps |
| Reach rarely used actions | Menu | Hiding the main action in a menu |
| Learn an outcome that needs no answer | Toast | A toast for errors that need fixing |
| Learn a lasting condition | Banner in place | Toast |

Prefer inline, then a panel, then a dialog, then a new page, in the order of how much each interrupts, and take the first one that has enough room.

## Tables

- Text aligns to the start, numbers to the end with tabular figures. Headers align with their column.
- The first column identifies the row and links to it. Do not make the whole row the only link.
- Put the unit in the header, once. Use the same precision down the column.
- Sort by what people look for first and show which column and direction.
- Truncation needs a way to see the full value. Wrap names to two lines before cutting them.
- Selection reveals a bar with the count and the actions, and "select all" says whether it means the page or every result.
- Row height: 32 to 40px for dense tools, 48 to 56px for occasional use. Offer both if people disagree.
- Sticky header when it scrolls. Freeze the first column when it scrolls sideways.
- On a phone, choose per table: scroll inside its own container with the first column fixed, when comparison matters; or turn rows into short records with the two or three fields that matter, when lookup matters.

```html
<div class="table-scroll" role="region" aria-labelledby="shipments-title" tabindex="0">
  <table>
    <caption id="shipments-title">Shipments in transit</caption>
    <thead>
      <tr>
        <th scope="col">Code</th>
        <th scope="col" aria-sort="descending"><button type="button">Arrives</button></th>
        <th scope="col" class="num">Weight, kg</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row"><a href="/shipments/GE-10482">GE-10482</a></th>
        <td><time datetime="2026-12-24">24 Dec</time></td>
        <td class="num">12.40</td>
      </tr>
    </tbody>
  </table>
</div>
```

## Dashboards

Begin with the question the person opens it with, and the decision they make afterwards. Most dashboards fail because they show what was available.

1. At the top: what needs attention now, as a list with actions. If nothing does, say so.
2. Then the few numbers that lead to decisions, each with its period and a comparison that means something ("212 today, usually about 180 by this hour").
3. Then trends, where the shape matters.
4. Details on the pages they belong to, one click away.

A number with no comparison is decoration. So is a chart with four points, a gauge, or a donut with one important slice. Say how fresh the data is. Do not start from a row of four equal cards with icons and percentages; that is a template, not an answer.

## Search and filters

- Search forgives: typos, word order, both alphabets for names, codes with or without dashes.
- Keep the query in the field, show the number of results, and mark why each one matched if it is not obvious.
- No results: say what was searched, offer to remove the most restrictive filter, and suggest the nearest match.
- Active filters are visible and can be removed one by one. "Clear all" exists.
- Apply immediately when results are fast. Use an Apply button when they are slow or on a phone panel, with the count on it: "Show 38 shipments".
- Filters live in the URL.

## Dialogs

Title states the question. The body gives only what is needed to decide. Buttons name the outcomes ("Delete 3 files", "Keep files"). Escape and the close button cancel, and the destructive button is never focused by default. If a dialog opens another dialog, the first one should have been a page.

## Bulk and long-running work

Say what will happen to how many things before starting. Show progress that can be left and come back to. Finish with exact results: "47 sent. 3 failed: no email address", with those three one click away and a retry for them only.
