# Forms

Read when: Designing or building any input: sign-up, checkout, settings, filters, search, uploads, or validation.

## Ask less

Each field costs effort, and some cost the customer. For each one, name what happens with the answer. If nothing happens, delete it. Split fields only when the parts are used separately: one "Full name" works for more of the world than first, middle, and last.

## Layout

- One column. People skip fields in the second one. Pair only what is read as a unit, such as expiry date and security code.
- Labels above fields, always visible. A placeholder is not a label: it vanishes when it is needed.
- Field width suggests the expected length.
- Group related fields under a heading when there are more than about six.
- Mark the minority. If most are required, write "(optional)" on the others.
- Help that everyone needs is visible text under the label, not a tooltip.

## The right field

| Data | Attributes | Notes |
| --- | --- | --- |
| Email | `type="email" autocomplete="email"` | Trim spaces. Accept anything with an `@`, then verify by sending |
| Phone | `type="tel" autocomplete="tel"` | Accept spaces, dashes, and a plus; normalize on the server |
| One-time code | `inputmode="numeric" autocomplete="one-time-code"` | One field, not six. Allow paste |
| Card or numeric id | `inputmode="numeric"` | Not `type="number"`: it drops leading zeros and scrolls |
| Quantity | `type="number" min="1" step="1"` | |
| Money | `inputmode="decimal"` | Accept comma and point. Show the currency outside the field |
| New password | `type="password" autocomplete="new-password"` | Show toggle. Rules visible before typing. Paste allowed |
| Current password | `autocomplete="current-password"` | |
| Name, address | `autocomplete="name"`, `street-address`, `postal-code`, `country` | Not every country has postal codes or states |
| Birthday | Text parts or a masked field | Not a calendar that opens on this month |

Text in fields is at least 16px on phones, or iOS zooms the page.

## Validation

| Moment | Do |
| --- | --- |
| While typing | Nothing, except help that counts down or confirms a rule being met |
| Leaving a field that has content | Check format. Never complain about a field that is still empty |
| Fixing an error | Clear the message as soon as the value is right |
| Submit | Check all. Move focus to the summary, or to the first error when there are only one or two |
| Server answer | Put each message at its field, keep all values |

Do not disable the submit button because the form is incomplete. People press it to find out what is missing.

Say how to fix it, in words that match the label: "Enter a date after today", not "Invalid input". Accept what can be understood instead of rejecting format: strip spaces from a card number, allow either date separator.

## Markup

```html
<form novalidate>
  <div class="summary" role="alert" tabindex="-1" hidden></div>

  <div class="field">
    <label for="code">Shipment code</label>
    <p class="hint" id="code-hint">On your receipt, for example GE-10482</p>
    <input id="code" name="code" required autocapitalize="characters" spellcheck="false" aria-describedby="code-hint code-error">
    <p class="error" id="code-error" hidden></p>
  </div>

  <button>Find shipment</button>
</form>
```

```javascript
// messages: { fieldName: 'How to fix it' }. Works for client checks and for server answers.
export function showErrors(form, messages) {
  const entries = Object.entries(messages);
  for (const input of form.querySelectorAll('[name]')) {
    const slot = document.getElementById(`${input.id}-error`);
    const message = messages[input.name];
    input.toggleAttribute('aria-invalid', Boolean(message));
    if (message) input.setAttribute('aria-invalid', 'true');
    if (slot) { slot.textContent = message ?? ''; slot.hidden = !message; }
  }
  const summary = form.querySelector('.summary');
  summary.hidden = entries.length < 2;
  summary.replaceChildren();
  if (!entries.length) return;
  if (entries.length === 1) { form.elements[entries[0][0]].focus(); return; }
  const list = document.createElement('ul');
  for (const [name, message] of entries) {
    const link = Object.assign(document.createElement('a'), { href: `#${form.elements[name].id}`, textContent: message });
    link.addEventListener('click', event => { event.preventDefault(); form.elements[name].focus(); });
    const item = document.createElement('li');
    item.append(link);
    list.append(item);
  }
  summary.append(`Fix ${entries.length} fields:`, list);
  summary.focus();
}
```

Messages go in through `textContent`, so a server message can never inject markup. The error is linked by `aria-describedby`, so it is read out with the field.

## Accessible authentication

WCAG 2.2 requires sign-in without a memory or puzzle test unless there is an alternative. So allow paste and password managers, offer passkeys or an email link, and do not rely on puzzles. Do not ask for the same information twice in one process; fill it in or let people pick it.

## Uploads

Show accepted types and size before choosing. Offer a button as well as drag and drop. Show progress for each file, let each be removed, and keep the successful ones when one fails. Check on the server regardless.

## Test

Complete it with the keyboard only, with autofill, with a paste that has spaces, with every field wrong, with the server failing, with a double press on submit, and after going back a step.
