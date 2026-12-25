# Toast and error message conventions

How Moistello tells people that something happened or went wrong. Follow this when you add a component, a form, or an API call that can fail.

## Choosing the surface

| Situation | Surface | Why |
| --- | --- | --- |
| A form field failed validation | **Inline error** on the field (`<Input error="…" />`) | The message belongs next to the thing to fix and must stay until it is fixed. |
| A whole step, card or page could not load or submit | **Inline error block** in place of (or above) the content, with a retry action | The user needs to see it for as long as the content is missing. |
| A route crashed while rendering | **Route error boundary** (`error.tsx`, e.g. `src/app/(dashboard)/error.tsx`) | Keeps the shell and navigation alive. |
| An action finished and the user may have navigated away or has no other feedback (copy, save, send, join) | **Toast** | Transient confirmation of something that already happened. |
| A background or off-screen action failed (a request the user is no longer looking at) | **Toast** (`error`) | There is no inline place left to show it. |
| Something the user must act on before continuing | **Inline or modal**, never a toast | Toasts auto-dismiss after 5 seconds. |

Rules of thumb:

- If the user can still see the control that caused the problem, prefer inline.
- Never show the same failure as both a toast and an inline error.
- Toasts are for outcomes, not for instructions or content the user needs to re-read.

## Toasts

Use the `useToast()` hook from `src/hooks/use-toast.ts`, not `useUIStore` directly:

```tsx
const toast = useToast()

toast.success("Circle created")
toast.error("Withdrawal failed", "Insufficient balance")
toast.warning("Session expires soon")
toast.info("Invite link copied")
```

| Type | Use for |
| --- | --- |
| `success` | An action completed. |
| `error` | An action failed and nothing else on screen explains it. |
| `warning` | The action worked or can continue, but something needs attention. |
| `info` | Neutral status that is neither success nor failure. |

Behaviour you get for free from `src/stores/ui-store.ts` (do not re-implement it):

- Auto-dismiss after 5 seconds (`duration` can override it on the store's `addToast`).
- Identical toasts (same type, title and description) within 5 seconds are de-duplicated, so a failing retry loop will not stack copies.
- At most 5 toasts are shown; the oldest is evicted first.
- Toasts render in `ToastHost` (`src/providers/toast-provider.tsx`) with `role="alert"` inside an `aria-live="polite"` region and a dismiss button.
- If an `error` toast carries a `requestId` (taken from the API's `x-request-id` header), the toast shows it with a copy button so support can trace it.

## Wording

**Tone:** plain, calm and specific. Say what happened, then (if useful) what to do. Do not blame the user, do not apologise repeatedly, and do not use exclamation marks for errors.

**Toast title**

- Short (about 40 characters or fewer), sentence case, no trailing full stop.
- Success: name the thing and the result: `Circle created`, `Link copied`. Past tense or a noun phrase; avoid "successfully".
- Error: name the action that failed: `Withdrawal failed`, `Could not copy the link`.

**Toast description** (optional)

- One sentence giving the reason or the next step: `Insufficient balance`, `Check your connection and try again.`
- Only add it when it tells the user something the title does not.

**Inline errors**

- Say what is wrong and how to fix it: `Enter an amount greater than 0`, not `Invalid`.
- Sentence case, one sentence, no raw error codes.
- Field errors are plain statements; they do not start with "Error:".

**Never show:**

- Raw exception text, stack traces, HTTP status lines, or WebAuthn `DOMException` names.
- Internal identifiers other than the request ID support asks for.
- ALL CAPS or multiple exclamation marks.

## Turning errors into messages

- API failures: pass the caught error through `getErrorMessage()` from `src/lib/api-client.ts`. It prefers the server's `error`/`message` field and otherwise maps common HTTP statuses (400, 401, 403, 404, 409, 422, 429, 500) to a readable sentence.
- Passkey / WebAuthn failures: use `src/lib/passkey/error-messages.ts`, which maps each error kind to a `title`, a `description` and a `canRetry` flag. Show the title and description, and only offer a retry action when `canRetry` is true.
- Unknown errors: fall back to a generic message such as `Something went wrong`; log the details with `logger`, do not surface them.

## Examples

Form validation (inline):

```tsx
<Input label="Amount" error={errors.amount?.message} />
// message: "Enter an amount greater than 0"
```

The shared `Input` renders the error with `role="alert"` and wires `aria-invalid` and `aria-describedby` for you.

Submit failure with a retry (inline block):

```tsx
{loadError && (
  <div role="alert">
    <p>Could not load your circles.</p>
    <Button onClick={refetch}>Try again</Button>
  </div>
)}
```

Completed action (toast):

```tsx
try {
  await post("/circles", values)
  toast.success("Circle created")
} catch (err) {
  toast.error("Could not create the circle", getErrorMessage(err))
}
```

## Accessibility

- Use `role="alert"` for errors that interrupt the user and `role="status"`/`aria-live` for non-blocking results (see [accessibility.md](./accessibility.md)).
- Do not rely on colour alone: toasts pair a colour with an icon and text, and inline errors always include text.
- Toasts must never be the only way to learn about something the user has to act on.

## Checklist for new components

- [ ] Field-level problems are inline; transient outcomes are toasts.
- [ ] Toasts go through `useToast()`.
- [ ] Error text comes from `getErrorMessage()` or a purpose-built mapper, not raw exceptions.
- [ ] Titles and messages follow the wording rules above.
- [ ] No duplicate toast plus inline error for the same failure.
- [ ] User-visible strings that are translated use `t("key")` with the key in `src/lib/locale/en.json` (see [i18n-locale-fallback.md](./i18n-locale-fallback.md)).
