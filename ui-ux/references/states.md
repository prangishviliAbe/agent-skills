# States and recovery

Read when: Designing loading, empty, and error states, async or optimistic actions, autosave, deletion, conflicts, offline use, or permissions.

## State table

Fill this in for each view and each action that touches the network. "Does not occur" is a valid answer. A blank is a bug waiting for a user.

| State | Shows | Can do |
| --- | --- | --- |
| First use | What will be here, and why it is useful | Create the first one |
| Loading | Nothing under about 300ms, then a skeleton in the final shape | Leave, or use the rest of the page |
| Loaded | Content | The task |
| Refreshing | Old content, with a quiet sign that it is updating | Keep working |
| No results | What was searched or filtered | Remove a filter |
| Partial | What arrived, and where something is missing | Retry the missing part |
| Failed | What failed, in terms of the task | Retry, or another way |
| Slow | After about 10 seconds, that it is still working | Cancel, or continue elsewhere |
| No permission | What they would need | Ask the right person |
| Gone | That it was deleted or moved | Go to its parent |
| Very many, very long | The same layout, still working | Search, filter, page |

## Loading

- Under a second, no words. Between one and ten seconds, a sign of activity near where the result will appear. Beyond that, real progress and a way to leave.
- Skeletons match the final layout, or they cause the jump they were meant to prevent.
- Do not replace content with a spinner to refresh it.
- A button that was pressed keeps its width, shows that it is working, and ignores further presses. Keep it focusable (`aria-disabled`) so that keyboard focus is not thrown back to the top.

## Actions

| Kind | Behavior |
| --- | --- |
| Nearly always succeeds, easy to reverse: star, archive, reorder | Show the result at once. On failure put it back and say why |
| Creates something | Pending on the button, then go to the new thing, or show it highlighted in the list |
| Money, messages, publishing | Wait for the server. Never show success early |
| Outcome unknown after a timeout | Say so: "We could not confirm the payment. Do not pay again; we are checking." Then check |
| Takes minutes | Start, confirm it started, continue in the background, notify at the end |

## Deleting

Choose the least disruptive option that protects from the loss:

1. **Undo.** Act immediately and offer Undo for at least 10 seconds, and in a trash for days. Best for almost everything.
2. **Confirm with facts.** "Delete the project and its 214 files? This cannot be undone." Button: "Delete project".
3. **Type the name.** Only for something large, shared, and unrecoverable.

Asking "Are you sure?" about everything trains people to answer without reading.

## Errors

Put the message where the problem is, and keep everything else working. Give three things: what happened, what state things are in now, and what to do.

```text
Weak:    Something went wrong. Please try again later.
Better:  The invoice was not sent: the mail server did not answer. It is saved as a draft.
         [Send again]
```

- A field error stays next to the field. A form error goes above the form and gets focus. A page error replaces only the part that failed.
- Toasts disappear, so they are wrong for anything that must be acted on.
- Offer Retry only when retrying can help.
- A support code is useful if it is short and can be copied.

## Saving

| Model | Fits | Needs |
| --- | --- | --- |
| Autosave | Documents, notes, long forms | A visible "Saved" with real meaning, offline handling, version history |
| Explicit save | Settings with consequences, records others rely on | A dirty state, a warning before leaving, Cancel |
| Instant | Switches, single choices | Feedback on the control, revert on failure |

When someone else changed the same record: never overwrite silently. Show both, keep the person's text, and let them choose.

## Offline and weak connections

Say it once, quietly, and say what still works. Queue safe actions and show that they are waiting. Block only what truly needs the network. When the connection returns, sync without asking and report only conflicts.

## Permission

Hide what someone could never use. Show, disabled and with a reason, what they could get: "Only owners can invite people. Ask Nino." A disabled control with no explanation is a dead end, and tooltips on disabled buttons do not appear for keyboard or touch, so put the reason in visible text.

## Announcing changes

A sighted person sees the row appear; others must be told. Put a live region in the page from the start and change its text:

```html
<p id="status" role="status"></p>
```

```javascript
export function announce(message) {
  const region = document.getElementById('status');
  region.textContent = '';
  setTimeout(() => { region.textContent = message; }, 50);   // a fresh change is announced even if the text repeats
}
```

Use it for results ("38 shipments found"), saves, and failures. Use `role="alert"` only for what must interrupt.
