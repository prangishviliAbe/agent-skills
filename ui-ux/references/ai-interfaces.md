# Interfaces for AI features

Read when: Designing chat, generation, summaries, suggestions, or an agent that acts for the user.

The special problem is that results are slow, uneven, and sometimes confidently wrong. The interface has to let people judge the output, correct it cheaply, and stay in control.

## Do you need a chat?

A blank box makes the person do the design work. Use chat when the request is open and develops over several turns. For a known task, use a button in the right place ("Summarize this thread"), a filled form to correct, or a suggestion in the text. Put it where the work is, not on a separate page.

## Before

- Say what it can do with two or three real examples from this person's data, which run when pressed.
- Say what it will read and, if it matters, who will see it.
- Let people attach the actual thing instead of describing it.

## While it works

| Wait | Show |
| --- | --- |
| Under a second | Nothing special |
| Seconds, text | Streaming, in its final place and format |
| Seconds, not text | What it is doing, in terms of the task |
| Minutes | Steps with status, partial results, permission to leave, and a notification at the end |

Always offer Stop, and keep what was produced. Streaming text must not pull the page: follow the end only while the person is already at the end. For screen readers, announce the start and the completed answer, not every token.

## The result

- Show the answer in the form it will be used in: a table, a diff, a draft in the editor.
- Link claims to their source, at the sentence, opening at the right passage. Check that the source supports the claim before showing the link.
- State doubt concretely: "The contract does not give an end date" is useful. "AI can make mistakes" under every message is wallpaper.
- Mark what is quoted, what is calculated, and what is suggested.
- Percent confidence is misleading unless it has been calibrated.

## Correcting

Editing directly must be faster than prompting again. Offer: edit in place, retry with a change, go back to the previous version, and accept part of it. Keep the person's prompt after an error. Never overwrite their own text; put suggestions next to it until they are accepted.

## Acting for someone

| Risk of the action | Interface |
| --- | --- |
| Reading and drafting | Do it. Show what was used |
| Reversible change | Do it, report it, offer Undo |
| Sends, publishes, pays, deletes, or shares | Show the exact content, recipient, and amount, built from the actual call. The button names it: "Send to 3 clients" |
| Repeated and approved before | Let the person allow this kind within limits, visibly and revocably |

- Keep a readable history: what was done, when, on what basis, with Undo where possible.
- Stop works at any moment and says what had already happened.
- When it is stuck, it asks one specific question and shows the work so far.
- Partial success is reported as such: "Updated 41 of 44 records. These 3 need you."

## Failure

Distinguish "could not reach the service", "will not do this", and "found nothing". Each needs a different next step. Provide the manual way to finish the task, since the feature will be unavailable sometimes.

## Appearance

It is a feature of this product, so it looks like the product. Sparkle icons, purple gradients, glowing borders, and robot faces say "AI" and tell nobody what it does. A clear verb does.

## Test with

An empty answer, a very long one, a wrong one with sources that do not support it, a refusal, a cut connection halfway, two requests at once, instructions hidden inside a document, and a person who does not know what to ask.
