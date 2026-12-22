# Frontend frameworks

Read when: Writing or fixing React, Next.js, Vue, or Svelte code: state, effects, forms, data loading, server rendering, hydration, or caching.

## State

Most frontend bugs are the same fact stored twice. Before adding state, find its owner.

| The value | Lives in |
| --- | --- |
| Can be computed from other state or props | Nowhere. Compute it during render |
| Should survive a refresh or be shareable: filters, tab, page, search | The URL |
| Belongs to the server | The query cache or server component. Do not copy it into local state |
| Draft of a form | The form, until it is submitted |
| Used by one component | That component |
| Used by distant components and changes rarely | Context |
| Used by distant components and changes often | A store with selectors |

Model states that exclude each other as one value. `isLoading`, `isError`, and `data` as three variables allow combinations that make no sense; a `status` with four values does not.

## Effects

An effect synchronizes with something outside the framework: a socket, a map widget, a browser API. It is the wrong tool for the rest.

| Instead of an effect that | Do |
| --- | --- |
| Computes state from props | Compute during render; memoize only if measured slow |
| Resets state when an id changes | Give the component a `key` |
| Reacts to a click | Put the code in the click handler |
| Fetches data | Use the framework's loader, a server component, or the query library. By hand you must handle races, cancellation, and caching |
| Notifies the parent | Call the parent's function in the same handler |

If an effect does fetch, a slow old response must not overwrite a newer one:

```typescript partial
useEffect(() => {
  const controller = new AbortController();
  loadResults(query, { signal: controller.signal })
    .then(setResults)
    .catch(error => { if (error.name !== 'AbortError') setError(error); });
  return () => controller.abort();
}, [query]);
```

Development mode runs effects twice on purpose. If that breaks something, cleanup is missing.

## Forms

- Use a real `<form>` with a submit button so that Enter, autofill, and assistive technology work.
- Validate on the server always, and in the browser for speed. Share one schema.
- Keep what the user typed after a failure. React resets uncontrolled fields after a form action completes, so return the submitted values and pass them as `defaultValue`.
- Show pending state on the button, keep its width, and block a second submit. The server still has to be safe against duplicates.
- Move focus to the first invalid field or to the error summary.

## Server components and Next.js

Check the installed major version before writing any of this; the brief prints it. The table reflects Next.js 16.

| Topic | Current behavior | Common mistake |
| --- | --- | --- |
| `params`, `searchParams`, `cookies()`, `headers()` | Promises; `await` them | Synchronous access from older versions |
| Request interception | `proxy.ts`; `middleware.ts` is the former name | Treating it as the authorization layer |
| Caching | With `cacheComponents`, nothing is cached unless marked `'use cache'` | Assuming `fetch` is cached, as in version 14 |
| After a mutation the user must see | `updateTag(tag)` in a server action | `revalidateTag` and then wondering why old data shows |
| Background refresh | `revalidateTag(tag, 'max')` | The one-argument form |
| Client boundary | `'use client'` on the smallest interactive leaf; pass server content as `children` | Marking the page or layout |
| Props across the boundary | Only the fields needed; they are visible in the page source | Passing the whole database record |
| `redirect()` and `notFound()` | Work by throwing | Calling them inside `try` and swallowing them |
| Independent requests | Started together, or wrapped in separate `Suspense` boundaries | A chain of `await` statements |
| Server-only code | `import 'server-only'` | Secrets reaching the bundle through a shared helper |

A server action is a public endpoint with a generated name. It checks the session, the permission, and the input itself:

```typescript partial
'use server';

export async function renameProject(_previous: FormState, form: FormData): Promise<FormState> {
  const session = await requireUser();
  const parsed = renameSchema.safeParse({ id: form.get('id'), name: form.get('name') });
  if (!parsed.success) return { ok: false, values: { name: String(form.get('name') ?? '') }, errors: z.flattenError(parsed.error).fieldErrors };

  const { count } = await db.project.updateMany({
    where: { id: parsed.data.id, organizationId: session.organizationId },
    data: { name: parsed.data.name },
  });
  if (count === 0) return { ok: false, values: parsed.data, errors: { name: ['This project no longer exists.'] } };

  updateTag(`projects:${session.organizationId}`);
  return { ok: true, values: parsed.data, errors: {} };
}
```

`z.flattenError` is Zod 4; version 3 has `error.flatten()`. A cached function must not read the session inside. Pass the tenant id as an argument so it becomes part of the cache key.

## Hydration

The first client render must equal the server's HTML. Values that differ (current time, locale, random ids, `window`) come from the server as props or appear after mount. `suppressHydrationWarning` is for one known text node such as a timestamp, not a way to quiet the console.

## Vue and Svelte

The same principles with different names. In Vue: `computed` over `watch`, `props` are read-only, keep reactivity when destructuring with `toRefs` or the version's built-in support. In Svelte 5: `$derived` over `$effect`, and `$effect` only for outside systems. In Nuxt and SvelteKit, load data in the framework's loader, and remember that module-level state on the server is shared between all users.

## Lists

Use a stable id from the data as the key. An index as key moves input text and focus to the wrong row after a delete or sort. Long lists need pagination or virtualization, with the scroll position restored on return.
