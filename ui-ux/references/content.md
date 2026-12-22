# Interface text

Read when: Writing or reviewing labels, buttons, errors, empty states, confirmations, or notifications, in English, Georgian, or both.

## Principles

- Say what the person needs at this point, in the words they would use.
- Put the important word first. People read the beginning.
- One name per thing. If it is a "shipment" on one screen, it is not a "parcel" or an "order" on the next.
- Numbers and names instead of adjectives: "Arrives Thursday, 24 December", not "Fast delivery".
- Calm tone in trouble. No jokes in errors, no blame, no exclamation marks.

## By element

| Element | Pattern | Example |
| --- | --- | --- |
| Button | Verb and object | Send invoice |
| Link | Where it goes | See delivery prices |
| Title | What this is | Shipments in transit |
| Field label | A noun | Shipment code |
| Hint | What to enter, with an example | On your receipt, for example GE-10482 |
| Field error | How to fix it | Enter 5 digits after GE- |
| Error | What happened, state now, next step | The invoice was not sent. It is saved as a draft. Send again |
| Empty, first use | What will be here, and the action | Parcels you track appear here. Add a code |
| Empty, no results | What was searched, and a way out | No shipments from Berlin in May. Clear the date |
| Confirmation | The consequence in the title, the action on the button | Delete 3 files? Delete 3 files / Keep files |
| Success | The fact, and what follows | Invoice sent to nino@example.ge |
| Loading, long | What is happening | Checking the address |
| Notification | Who or what did what, and why it matters now | GE-10482 has arrived in Tbilisi. Collect it by 28 December |

"OK", "Yes", "Submit", and "Click here" make people reread the question.

## Text and layout

Interface strings change length and are assembled by code, so plan for it:

- Leave room. Translations from English commonly run a third longer, and short labels can double.
- Use whole sentences with placeholders, never glued fragments. Word order differs between languages.
- Use the platform's plural rules (`Intl.PluralRules`, ICU messages), not `count === 1`.
- Format dates, numbers, and money with `Intl` for the reader's locale.

## Georgian

Write Georgian as Georgian. Text translated word for word from English is recognizable at once and reads as careless.

| ინგლისურის კალკა | ბუნებრივი |
| --- | --- |
| დააკლიკეთ აქ | ნახეთ ტარიფები |
| გთხოვთ, შეიყვანოთ თქვენი ელფოსტა | ელფოსტა |
| წარმატებით იქნა შენახული | შენახულია |
| რაღაც არასწორად წავიდა | ინვოისი ვერ გაიგზავნა. სცადეთ თავიდან |
| დარწმუნებული ხართ, რომ გსურთ წაშლა? | წავშალოთ 3 ფაილი? |
| არ არის ნაპოვნი შედეგები | ვერაფერი მოიძებნა |

- Choose თქვენ or შენ for the whole product and hold to it in every string, including errors and emails.
- Buttons: pick one form, either the imperative (გაგზავნეთ) or the verbal noun (გაგზავნა), and use it throughout. Verbal nouns are shorter and common in interfaces.
- Endings attach to names and codes with a hyphen: GE-10482-ის. Inserted names often need a case ending, so restructure the sentence so that the variable stands alone: "მიმღები: ნინო".
- After a number the noun stays singular: 3 ფაილი, not 3 ფაილები.
- Quotation marks are „ “. There are no capital letters in ordinary text, so emphasis comes from weight or position.
- `Intl` with `ka-GE` gives `12 845,50 ₾` and `14 ნოემბერი, 2026`. Use it instead of hand-made formats.

## Review

Read every string on the screen aloud in order. Then check: does each button tell you what happens, does each error tell you what to do, is each thing called by one name, and would the person say it that way?
