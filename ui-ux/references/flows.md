# Flows, navigation, and onboarding

Read when: Designing or repairing a sequence of screens, a checkout, sign-up, onboarding, navigation, or information architecture.

## Shorten the path first

Write the current path as a list, one line for each thing the person must do, read, or decide. Then go through it:

| Question | Action |
| --- | --- |
| Do we already know this? | Remove the question; show the known value with a way to change it |
| Can nearly everyone use one answer? | Make it the default |
| Do we need it now? | Ask at the moment it matters |
| Does this step exist for us, not for them? | Move it after the goal, or drop it |
| Can it be undone? | Then no confirmation |
| Are they waiting? | Let them continue meanwhile |

```text
Before (9)                              After (4)
Create account                          Enter address      (saved one is preselected)
Verify email                            Choose delivery    (cheapest that arrives in time is selected)
Fill profile                            Pay
Enter address                           Done               ("Save these details with a password?")
Enter address again for billing
Choose delivery
Enter card
Review
Confirm
```

## One page or several steps

| Use one page when | Use steps when |
| --- | --- |
| There are few fields and they belong together | Later questions depend on earlier answers |
| People compare or go back and forth | Each part needs concentration or a different document |
| Experts repeat it daily | It is rare and unfamiliar |

For steps: show where they are and how many remain, make Back safe and lossless, keep each step's URL, save progress, and show everything together before anything irreversible. Never put a price, a requirement, or an account wall at the end that could have been stated at the start.

## Leaving and returning

People get interrupted. Design the return: a draft is saved and named, the link in the email opens the right place, sign-in comes back to where they were, and an expired session keeps the unsent form. If the thing they return to has changed or gone, say so.

## Navigation

- Group by what people look for, in their words, not by your departments or database tables. If you cannot test with people, use the terms found in support messages and search logs.
- Five to seven top-level items. More means that grouping is missing.
- Show the current place in the navigation, the page title, and the URL, all agreeing.
- The Back button always does what it says. Filters, tabs, and open details that people would want to share or return to belong in the URL.
- On a phone, put the three to five most used destinations in view. A menu icon hides everything equally.
- Search supplements navigation. It cannot rescue labels nobody understands.
- Settings: group by the thing being changed. Save each immediately with feedback, or the whole page with one button. Do not mix the two on a page.

## Onboarding

The first session has one purpose: reaching the first useful result. Tours that point at buttons are skipped and forgotten.

1. Name the first result. "A parcel is being tracked", not "the profile is complete".
2. Take out everything between arrival and that result.
3. Start with something real: an import, a template, or sample data that is clearly marked and easy to remove.
4. Explain things where they are used, once.
5. Ask for permissions (notifications, location) at the moment they make sense, after saying why.
6. Let people skip, and let them find it again.

## Finding what is wrong with an existing flow

Walk through it with a real goal and note every moment you hesitate, look for something, reread, guess, or go back. Each is a finding. Then check the edges: arriving from a direct link, with no data, signed out, on a second device, and after an error. If analytics exist, start with the step people abandon and the control they press repeatedly.
