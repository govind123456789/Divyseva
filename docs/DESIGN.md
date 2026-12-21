# Divya Seva design system

Calm, warm and plain. The audience is often a family on the worst day of their year: every screen must be readable at a glance, on a cheap phone, in Hindi first.

## Tokens (`src/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `paper` | #faf7f2 | Page background |
| `card` | #ffffff | Cards, inputs |
| `ink` | #2b2118 | Body text (14.7:1 on paper) |
| `muted` | #6f6257 | Secondary text (5.5:1 on paper) |
| `line` | #e7dfd3 | Decorative dividers and card borders only |
| `line-strong` | #958372 | Form-field and ghost-button borders (3.4:1, WCAG 1.4.11) |
| `accent` | #8a3b12 | Primary actions, links, headings accents (7.2:1) |
| `accent-strong` | #71300e | Hover on primary; print ink |
| `accent-soft` | #f4e6d8 | Hover on ghost; status pills |
| `geru` / `lime` | #8c3d20 / #f4ece0 | Brand ground and line (Mandana motif, print, memorial art) |
| `ok` | #2f6b3a | Success messages |
| `danger` / `danger-soft` | #a3261b / #fbe9e5 | Errors and warnings (7.4:1) |

Print materials use the same values through `design/tokens.mjs`; `src/lib/tokens.test.ts` fails if the two drift apart.

**Type:** Noto Sans + Noto Sans Devanagari for text, Noto Serif Devanagari for headings, all self-hosted (`src/app/fonts.ts`). Scale: `text-xs` (admin meta), `text-sm` (forms, admin), base (body), `text-lg`/`text-2xl` (section titles), `text-3xl`–`5xl` (hero, memorial name only).

**Radius:** `rounded-md` pills and small buttons, `rounded-lg` buttons and inputs, `rounded-xl` cards, `rounded-full` portraits.

## Components (classes in `globals.css`)

### Button: `.btn` + variant + size
| Variant | Use when |
|---|---|
| `.btn-primary` | The one main action on a screen: Call, Send, Save |
| `.btn-ghost` | Secondary actions: WhatsApp, Mark sent, filters |

| Size | Use |
|---|---|
| (default) | Public site forms |
| `.btn-sm` | Inline row actions in admin tables |
| `.btn-md` | Admin form submits |
| `.btn-lg` | Hero calls to action |

States: hover (`accent-strong` / `accent-soft`), keyboard focus (2px accent outline, offset 2), disabled (60% opacity, not-allowed cursor; used while a form is pending).
- ✅ One primary button per form. Use a `<button>` for actions and an `<a class="btn">` for navigation (tel:, wa.me).
- ❌ Don't hand-tune padding with `px-*`/`py-*`; pick a size class.

### Input: `.input` + `.label`
Always pair with a `<label htmlFor>`. Border is `line-strong`; focus adds an accent border and a 20% ring. Use `inputMode="tel"` and `autoComplete` on phone and name fields.

### Feedback
- `.alert-error` with `role="alert"`: validation errors. Say what to fix ("Please check your name and a 10-digit mobile number"), never just "!" or "Error".
- Success: `text-ok` with `role="status"`, followed by the next useful step (for example, a WhatsApp button).
- After an error, forms keep what the person typed (see `EnquiryForm`).

### Pill: `.pill`, `.pill-danger`
Status labels in admin (`confirmed`, `pending`). `.pill-danger` only for problems that need action, such as "Needs pandit + backup".

### Card: `.card`
White surface, `line` border, `rounded-xl`. Do not nest cards.

### Mandana (`src/components/Mandana.tsx`)
A generative mandala, unique and stable per seed (memorial slug). It inherits `currentColor`, so set the colour with `text-accent` (on paper) or `text-lime` (on geru). Decorative only: `aria-hidden`. The philosophy is in `docs/art/mandana-smriti.md`, and the explorer is `docs/art/mandana-viewer.html`.

## Patterns
- **Bilingual:** Hindi is the default locale. Every public string lives in `messages/hi.json` and `messages/en.json`; the admin is English with Hindi WhatsApp messages.
- **Prices:** always shown as fixed amounts with "no hidden charges"; print and web read the same `packages` table.
- **Grief-aware copy:** no upsells before the 13th day, no exclamation marks, "Antim Yatra" rather than "funeral package".
- **Consent before publishing:** memorial publish controls stay disabled until the family's consent is recorded (also enforced in the database).
