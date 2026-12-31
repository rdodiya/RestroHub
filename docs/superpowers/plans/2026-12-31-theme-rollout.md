# Theme Rollout (Prototype Colours, Light/Dark, Motion, Field Hints) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin every admin and public screen of `RestroHub-FrontEnd` with the prototype's colour theme, in light and dark, driven by one set of CSS variables, and add click motion, hover/focus states and informative tooltips on form fields, without changing any page's structure, content, behaviour or API calls.

**Architecture:** One new stylesheet (`src/styles/theme.css`) declares every app colour once as RGB channel variables (`--ui-*`) for `:root` (light) and `:root.dark` (dark). `tailwind.config.js` maps those variables to semantic Tailwind colours (`bg-surface`, `text-fg-2`, `bg-accent`, `bg-st-ready-bg` ...) with opacity-modifier support. Each page task swaps raw palette classes (`gray-*`, `blue-*`, `white`, hex) for the semantic ones and deletes the now-redundant `dark:` variants and `isDark ? ... : ...` colour ternaries. A script (`scripts/check-theme.mjs`) proves per task and at the end that no raw colour remains outside a named allow-list. Re-theming later means editing only `theme.css`.

**Tech Stack:** React 18, Vite 7, Tailwind CSS 3.4 (`@tailwindcss/forms`), Headless UI 2, lucide-react, recharts 3, formik/yup, react-hot-toast, Node 20 `node --test`. No new dependencies. No shadcn/ui (the app is not built on it; adding it would mean adding Radix and rewriting components, which is out of scope).

**Spec:** `design-prototype/landing-brand.html` and `design-prototype/proto.css` (token values, light and dark, order status colours), with `design-prototype/{dashboard,menu,orders,profile}.html` as visual references. The user's requirement, verbatim: "write the implementation plan to apply the prototype design color theme in whole app in each and every component and part of the app and the landing page of protoype is change but while implementating we were only the theme, template, colour and add motions in clicks , tooltip to provide user information inf forms and basics hover effects from tailwind classes and UI should be implement dark and light theme and responsive and all colours should be define in variable and reuse so changing colour variable will change website colour theme later"

## Interpretation (read before starting)

- The prototype landing page has a different layout and copy from `src/pages/public/Landing.jsx`. **We do not port that layout.** Every page, the landing page included, keeps its current sections, order, copy, data, routes and behaviour. What we take from the prototype: colours, surfaces, borders, type family (Montserrat), radius feel, focus ring, motion timing, status colours.
- Added on top: click/press motion, basic hover and focus states (Tailwind classes), informative tooltips on form fields, light + dark mode everywhere in admin and public pages, responsive checks.
- No backend or API changes. No changes to `services/`, request payloads, validation rules or routes.
- Admin screens are tools people use for hours (impeccable "Operate" mode): keep density and layout, quiet chrome, one accent, colour only where it carries meaning (status, veg/non-veg, the revenue chart).

## Global Constraints

- Every colour used by admin/public UI is defined once in `src/styles/theme.css` as `--ui-<name>: R G B;` and consumed only through the Tailwind colour names in Task 2 or `rgb(var(--ui-<name>) / a)`. No raw Tailwind palette classes (`gray-*`, `slate-*`, `blue-*`, `white`, `black`, ...), hex, `rgb()`/`rgba()`/`hsl()` literals outside the allow-list in Task 1.
- Customer restaurant pages (`src/components/customer/**`, `src/layouts/CustomerLayout.jsx`, `src/pages/customer/**`) keep their per-restaurant theme from `SiteContext` (`--color-*` variables in `src/styles/variables.css`). App tokens use the `--ui-` prefix so they never collide with `--color-*`, `--shadow-*`, `--radius-*`, `--transition-*`, `--font-*` already used by the restaurant theme. See Decision D1.
- No new npm dependencies. `framer-motion` is installed but unused in `src/`; do not start using it. Motion is Tailwind classes plus the small CSS in Task 3.
- Do not change component structure, props, state, handlers, copy, API calls or validation. Allowed edits: `className` strings, colour props (recharts, toast), inline colour styles, adding `FieldHint` next to labels, adding `aria-describedby` ids for hints.
- Light theme values = `proto.css :root`; dark theme values = `proto.css :root[data-theme="dark"]` (converted to channels in Task 2).
- Theme state stays in `src/context/ThemeContext.jsx` (`localStorage` key `theme`, values `light`/`dark`, first visit follows `prefers-color-scheme`). It toggles `.dark` and `.admin-dark` on `<html>`; Tailwind `darkMode` already targets both.
- Motion: 150ms for feedback (colour, press), 200ms for things that enter (menus, modals, tooltips), one curve `cubic-bezier(0.22, 1, 0.36, 1)`. Only `color`, `background-color`, `border-color`, `opacity`, `transform` animate. Everything collapses under `prefers-reduced-motion: reduce`.
- No `transition-all`, `hover:scale-*`, `hover:-translate-y-*` beyond 1px, `animate-bounce`, `animate-ping`, hue gradients (`bg-gradient-*` between two hues) or gradient text in admin/public UI. Keep `animate-spin` (loaders), `animate-pulse` (skeletons and genuinely live indicators).
- Responsive check widths: 360, 390, 768, 1024, 1280, 1440 px, in both themes. No horizontal page scroll at any width; existing 44px touch-target rule in `global.css` (`@media (pointer: coarse)`) stays.
- Base branch is `gssoc_develop` (CLAUDE.md). The plan was inventoried on `feature/phase1-6.1-tenant-rbac_test`; create `feature/theme-rollout` from `gssoc_develop` and re-run the inventory (Task 1 Step 1) there.
- Commits: Conventional Commits, 1-2 lines, never mention Claude, AI or assistants, no `Co-Authored-By` trailer. The pre-commit hook (`.githooks/pre-commit`) runs `lint-staged` (ESLint + Prettier) on staged frontend files; fix what it reports, never `--no-verify`.
- After all code tasks: `graphify update .` (repo CLAUDE.md).

## Review Focus

1. **Restaurant theme leaks.** Toggle the app to dark in admin, then open a customer menu (`/Restrohub/<name>/<branchId>`) and the admin website preview (`/admin/marketing/website`): the restaurant's own colours must render exactly as before in both app themes. Test lives in Task 18 Step 2 and Task 15's extra step.
2. **Contrast in dark mode.** Text on accent, accent text on soft accent, muted text, and every order-status chip must reach 4.5:1 in both themes. Pinned by `scripts/theme-contrast.test.mjs` (Task 2).
3. **Tooltip inside a modal.** At 360px, a hint on the last field of a scrolling modal must be fully visible, close on Escape without closing the modal, and open by tap. Checked in Task 3 Step 6 and every form task's visual step.
4. **First paint.** Reload any page with `theme=dark` stored: no white flash before React mounts. Task 2 Step 6.
5. **Third-party surfaces.** `@tailwindcss/forms` default grey borders and blue ring, native `<select>` popups, recharts tooltip, react-hot-toast: all follow the theme. Tasks 3 and 5.

---

## Token layer (decided values)

Light from `proto.css :root`, dark from `proto.css :root[data-theme="dark"]`. Translucent prototype lines (`rgba(15,23,42,.09)` etc.) are flattened to their opaque equivalent on the base background so every token supports Tailwind opacity modifiers.

| Tailwind name | Variable | Light (R G B) | Dark (R G B) | Use |
|---|---|---|---|---|
| `canvas` | `--ui-canvas` | 255 255 255 | 15 23 42 | page base, ring offset, text on solid danger/ok |
| `surface` | `--ui-surface` | 248 250 252 | 11 19 36 | app background, subtle rows, table heads |
| `surface-2` | `--ui-surface-2` | 241 245 249 | 30 41 59 | hover fill, chips, tracks, skeleton blocks |
| `raised` | `--ui-raised` | 255 255 255 | 19 28 49 | cards, modals, inputs, menus, toasts |
| `line` | `--ui-line` | 233 234 236 | 33 41 59 | hairline borders, dividers, chart grid |
| `line-strong` | `--ui-line-strong` | 214 216 219 | 51 59 75 | input borders, hover borders |
| `fg` | `--ui-fg` | 15 23 42 | 241 245 249 | primary text |
| `fg-2` | `--ui-fg-2` | 71 85 105 | 203 213 225 | secondary text, labels |
| `fg-3` | `--ui-fg-3` | 100 116 139 | 148 163 184 | muted text, icons, placeholders |
| `accent` | `--ui-accent` | 37 99 235 | 96 165 250 | primary buttons, selection, chart line, focus ring |
| `accent-hover` | `--ui-accent-hover` | 29 78 216 | 147 197 253 | primary hover |
| `on-accent` | `--ui-on-accent` | 255 255 255 | 15 23 42 | text/icons on accent |
| `accent-ink` | `--ui-accent-ink` | 29 78 216 | 147 197 253 | accent used as text/links |
| `accent-soft` | `--ui-accent-soft` | 239 246 255 | 23 37 84 | active nav row, selected chip, info panels |
| `accent-line` | `--ui-accent-line` | 191 219 254 | 30 64 175 | border of soft accent areas |
| `ok` / `ok-bg` | `--ui-ok` / `--ui-ok-bg` | 21 128 61 / 220 252 231 | 134 239 172 / 15 46 28 | success |
| `warn` / `warn-bg` | `--ui-warn` / `--ui-warn-bg` | 146 64 14 / 254 243 199 | 252 211 77 / 58 42 10 | warning |
| `danger` / `danger-bg` / `danger-line` | `--ui-danger*` | 185 28 28 / 254 226 226 / 252 165 165 | 252 165 165 / 69 10 10 / 127 29 29 | errors, destructive |
| `veg` / `nonveg` | `--ui-veg` / `--ui-nonveg` | 21 128 61 / 220 38 38 | 74 222 128 / 248 113 113 | food type marks |
| `scrim` | `--ui-scrim` | 15 23 42 | 2 6 23 | modal backdrop, used as `bg-scrim/60` |
| `st-pending` / `-bg` | `--ui-st-pending*` | 146 64 14 / 254 243 199 | 252 211 77 / 58 42 10 | order status |
| `st-confirmed` / `-bg` | | 55 48 163 / 224 231 255 | 199 210 254 / 30 27 75 | |
| `st-preparing` / `-bg` | | 29 78 216 / 219 234 254 | 147 197 253 / 23 37 84 | |
| `st-ready` / `-bg` | | 22 101 52 / 220 252 231 | 134 239 172 / 15 46 28 | |
| `st-served` / `-bg` | | 17 94 89 / 204 251 241 | 94 234 212 / 4 47 46 | |
| `st-billed` / `-bg` | | 107 33 168 / 243 232 255 | 216 180 254 / 46 16 101 | |
| `st-completed` / `-bg` | | 51 65 85 / 241 245 249 | 203 213 225 / 30 41 59 | |
| `st-cancelled` / `-bg` | | 185 28 28 / 254 226 226 | 252 165 165 / 69 10 10 | |

Non-colour tokens in the same file: `--ui-shadow-card: 0 1px 2px rgb(15 23 42 / 0.06)` (dark: `none`), `--ui-shadow-pop: 0 2px 4px rgb(15 23 42 / 0.04), 0 16px 40px -12px rgb(15 23 42 / 0.2)` (dark: `0 16px 40px -12px rgb(0 0 0 / 0.6)`), `--ui-ease: cubic-bezier(0.22, 1, 0.36, 1)`.

## Class mapping table (apply in every page task)

| Raw (any `hover:`/`focus:`/`group-hover:` prefix kept) | Token class |
|---|---|
| page/shell `bg-gray-50`, `bg-gray-900` | `bg-surface` |
| `bg-white` (card, modal, input, dropdown), `bg-white/95` | `bg-raised` (`bg-raised/95`) |
| `bg-gray-50` inside a card (row, table head, inset) | `bg-surface` |
| `bg-gray-100`, `bg-gray-200`, `bg-slate-100` | `bg-surface-2` |
| `hover:bg-gray-50`, `hover:bg-gray-100` | `hover:bg-surface-2` |
| `text-gray-900`, `text-gray-800`, `text-slate-900` | `text-fg` |
| `text-gray-700`, `text-gray-600`, `text-slate-700`, `text-slate-600` | `text-fg-2` |
| `text-gray-500`, `text-gray-400`, `text-slate-500`, `text-slate-400`, `placeholder-*` | `text-fg-3` / `placeholder:text-fg-3` |
| `text-gray-300` (disabled/decorative) | `text-fg-3/70` |
| `border-gray-100`, `border-gray-200`, `border-slate-100/200`, `divide-gray-*` | `border-line`, `divide-line` |
| `border-gray-300`, `border-slate-300`, `hover:border-gray-300` | `border-line-strong` |
| `bg-blue-600`, `bg-blue-500`, `bg-indigo-600`, `bg-orange-500` (as primary) | `bg-accent` |
| `hover:bg-blue-700` (etc.) | `hover:bg-accent-hover` |
| `text-blue-600`, `text-blue-700` (text, links) | `text-accent-ink` |
| `text-blue-500`, `text-blue-400` (icons) | `text-accent` |
| `bg-blue-50`, `bg-blue-100`, `bg-indigo-50` | `bg-accent-soft` |
| `border-blue-100/200/300` | `border-accent-line` |
| `focus:border-blue-*`, `focus:ring-blue-*`, `ring-blue-*` | `focus:border-accent`, `focus:ring-accent/20`, `ring-accent` |
| `text-white` on accent | `text-on-accent` |
| `text-white` on solid danger/ok | `text-canvas` |
| green/emerald (status, success) | `text-ok`, `bg-ok-bg`, `bg-ok` (dots) |
| amber/yellow/orange (warning) | `text-warn`, `bg-warn-bg`, `bg-warn` |
| red/rose (error, destructive) | `text-danger`, `bg-danger-bg`, `border-danger-line`, solid `bg-danger text-canvas` |
| order status chip (any hue) | `bg-st-<status>-bg text-st-<status>` |
| veg / non-veg marks | `border-veg bg-veg`, `border-nonveg bg-nonveg` |
| `bg-black/40..70` backdrops | `bg-scrim/60` |
| `shadow-lg`, `shadow-xl`, `shadow-2xl` on modals/menus | `shadow-pop`; cards keep `shadow-sm` or use `shadow-card` |
| `from-blue-50 to-indigo-50` (pale gradient panels) | `bg-accent-soft` (no gradient) |
| `from-blue-600 to-indigo-600` (solid gradient buttons/tiles) | `bg-accent` |
| gradient text (`bg-clip-text text-transparent`) | `text-fg` (or `text-accent-ink` if it was the emphasised word) |
| purple/teal/violet/cyan used decoratively | `text-accent` / `bg-accent-soft`, or neutral `text-fg-3` |

Then delete every `dark:` colour variant on that element and collapse `isDark ? 'x' : 'y'` colour ternaries into the single token class (the token switches by itself). Keep `isDark` where it drives non-colour behaviour (e.g. the theme toggle icon).

## Buttons, hover and focus (apply in every page task)

- Primary: `bg-accent text-on-accent hover:bg-accent-hover btn-press`.
- Secondary: `bg-raised text-fg border border-line-strong hover:bg-surface-2 btn-press`.
- Ghost/icon: `text-fg-2 hover:bg-surface-2 hover:text-fg btn-press`.
- Destructive: `bg-danger text-canvas hover:opacity-90 btn-press`; destructive ghost `text-danger hover:bg-danger-bg`.
- Disabled: keep existing `disabled:` classes, map their colours, add `disabled:cursor-not-allowed disabled:opacity-50`.
- Clickable cards/rows: `transition-colors hover:border-line-strong` or `hover:bg-surface-2`. Remove `hover:scale-*`, `hover:shadow-xl`, `transition-all`.
- Focus: provided globally by Task 3 (`:focus-visible` outline in accent); delete per-element `focus:ring-*` colours that duplicate it, keep input `focus:border-accent focus:ring-accent/20`.
- Links in text: `text-accent-ink hover:underline underline-offset-2`.

## File inventory and task assignment

Proof command (run from `RestroHub-FrontEnd/`; on this branch it prints 94):

```bash
node scripts/check-theme.mjs --files --no-allow src | sort
```

Every file below has raw colour today and is assigned to exactly one task. If the command lists a file not in this table (new code merged into `gssoc_develop`), add it to the task owning its folder before starting that task.

| Task | Files (count) |
|---|---|
| 2 | `src/index.css` (1) |
| 3 | `src/components/common/ErrorBoundary.jsx`, `src/components/common/CookieConsent.jsx` (2) |
| 4 | `src/layouts/AdminLayout.jsx`, `src/components/admin/{Sidebar,Header,BranchGate,AdminSkeleton}.jsx` (5) |
| 5 | `src/components/admin/dashboard/Dashboard.jsx`, `dashboard/cards/{LiveOrders,QuickActions,RevenueChart,StatsSection,TopItems}.jsx` (6) |
| 6 | `src/components/admin/orders/{Orders,OrderHistoryModal}.jsx`, `orders/orderComponents/{OrderCard,OrderFilters,OrdersGrid,OrdersHeader,StatusLegend}.jsx` (7) |
| 7 | `src/components/admin/kds/{KanbanBoard,KitchenDisplaySystem,OrderCard}.jsx` (3) |
| 8 | `src/components/admin/menu/Menus.jsx`, `menu/menuCard/{MenusGrid,Header,CategorySidebar,BulkActions,FoodItemsGrid,FoodItemCard}.jsx` (7) |
| 9 | `src/components/admin/menu/menuCard/{CategoryFormModal,FoodItemFormModal,MenuFormModal}.jsx` (3) |
| 10 | `src/components/admin/profile/profileComponents/{PersonalInfoCard,ProfileHeader,ProfileImageModal,ProfileSidebar,ProfileSkeleton,RestaurantInfoCard,SecurityCard}.jsx` (7) |
| 11 | `src/components/admin/store/branch/{BranchCard,BranchFormModal,BranchHeader,BranchesGrid}.jsx` (4) |
| 12 | `src/components/admin/store/tables/{TableCard,TableFormModal,TableQRModal,TablesGrid,TablesHeader,TablesStatusLegend}.jsx` (6) |
| 13 | `src/components/admin/upi/{UPICard,UPIFormModal,UPIGrid,UPIHeader,UPITestModal}.jsx`, `src/components/admin/support/HelpSupport.jsx` (6) |
| 14 | `src/components/admin/registrations/RegistrationRequests.jsx`, `admin/roles/UserRoleManagement.jsx`, `admin/subscriptions/SubscriptionManagement.jsx` (3) |
| 15 | `src/components/admin/marketing/qr/{QRDisplay,QRHeader,QRPreview,QRStyleSelector}.jsx`, `marketing/website/{SectionEditor,TemplateSelector,ThemeSelector,Website,WebsiteHeader,WebsiteModeToggle,WebsitePreview}.jsx` (11) |
| 16 | `src/pages/public/{Login,Register,ForgotPassword,VerifyEmail}.jsx` (4) |
| 17 | `src/pages/public/{Landing,PrivacyPolicy,RefundPolicy,TermsOfService,NotFound}.jsx` (5) |
| 18 | verify only, allow-listed: `src/components/customer/{ContactSection,CustomerOrderDrawer,GallerySection,HeroSection,MenuSection,Navigation,ReservationsSection,ServiceFAB,TableBanner}.jsx`, `src/layouts/CustomerLayout.jsx`, `src/data/defaultTheme.js`, `src/styles/variables.css` (12) |
| 19 | `src/styles/global.css` (admin dark block removed, rest allow-listed), `src/styles/landing.css` (deleted, unimported) (2) |

Total 94. Files without colour that tasks also touch: `index.html`, `tailwind.config.js`, `src/App.jsx`, `src/layouts/PublicLayout.jsx`, new files in Tasks 1-3.

## Field hints (tooltip texts, from the real validation rules)

Rule for which fields get a hint: the field has a format, length or range rule, or a meaning that is not obvious from the label. Required-only fields keep their existing asterisk and get no hint. Texts are sentence case, no trailing period, no exclamation marks.

| File | Field (label) | Rule in code | Hint text |
|---|---|---|---|
| `pages/public/Login.jsx` | Email or username | `required` | `The email or username you registered with` |
| `pages/public/Register.jsx` | First name / Last name | `min(2)` | `At least 2 characters` |
| | Email | `email()` | `We send a verification email to this address` |
| | Password | `min(8)` + `/(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])/` | `At least 8 characters, with an uppercase letter, a lowercase letter, a number and one of @ # $ % ^ & + = !` |
| | Confirm password | `oneOf(ref('password'))` | `Type the same password again` |
| | Restaurant name | `min(2)` | `At least 2 characters. You can change it later in Profile` |
| `pages/public/ForgotPassword.jsx` | Email | `email()` | `The email you registered with. We send a 6-digit code to it` |
| | Verification code | `/^[0-9]{6}$/` | `6 digits, from the email we sent` |
| | New password | 8+ with upper, lower, digit, special | `At least 8 characters, with uppercase, lowercase, a number and a special character` |
| | Confirm password | `oneOf(ref('newPassword'))` | `Type the new password again` |
| `admin/profile/.../SecurityCard.jsx` | Current password | required | `Needed to confirm it is you` |
| | New password | `length >= 8`, strength meter | `At least 8 characters. Uppercase letters, numbers and symbols raise the strength meter` |
| | Confirm password | must equal new | `Type the new password again` |
| `admin/profile/.../PersonalInfoCard.jsx` | Bio | `maxLength={200}` | `Up to 200 characters` |
| `admin/profile/.../RestaurantInfoCard.jsx` | GST number | none (format help only, see D4) | `15-character GSTIN, for example 22AAAAA0000A1Z5` |
| | FSSAI license | none (format help only, see D4) | `14-digit FSSAI licence number` |
| `admin/menu/.../FoodItemFormModal.jsx` | Name | 2-100 chars | `2 to 100 characters` |
| | Price | `> 0`, `<= 9999.99` | `More than 0 and up to 9999.99` |
| | Description | `<= 500` | `Up to 500 characters` |
| | Category | required select | `The category this item is listed under` |
| | Image upload | PNG/JPG/WEBP/GIF, `<= 5MB` | `PNG, JPG, WEBP or GIF, up to 5 MB` |
| | Image URL | `http:`/`https:` URL | `Instead of uploading: a link starting with http:// or https://` |
| `admin/menu/.../CategoryFormModal.jsx` | Name | `minLength 2`, `maxLength 50` | `2 to 50 characters` |
| | Description | `maxLength 255` | `Up to 255 characters` |
| `admin/menu/.../MenuFormModal.jsx` | Menu name | `minLength 2`, `maxLength 100` | `2 to 100 characters` |
| | Description | `maxLength 500` | `Up to 500 characters` |
| | Active until (end date) | `min={startDate}` | `Can't be earlier than the start date` |
| `admin/store/branch/BranchFormModal.jsx` | Branch name | 2-100 | `2 to 100 characters` |
| | Description | `maxLength 500` | `Up to 500 characters` |
| | Address line 1 | required, `maxLength 255` | `Street and building, up to 255 characters` |
| | Postal code | required, `maxLength 20` | `Up to 20 characters` |
| `admin/store/tables/TableFormModal.jsx` | Seating capacity | required, `> 0`, `min="1"` | `Whole number, 1 or more` |
| `admin/upi/UPIFormModal.jsx` | UPI ID | `/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/` | `Format name@bank, for example restaurant@okicici` |
| `admin/support/HelpSupport.jsx` | Title | `maxLength 150` | `Up to 150 characters` |
| `admin/registrations/RegistrationRequests.jsx` | Reason textarea | `maxLength 500` | `Up to 500 characters` |
| `admin/subscriptions/SubscriptionManagement.jsx` | each `type="number"` input with `min` | `min="0"` / `min="1"` | `Whole number, 0 or more` / `Whole number, 1 or more` (use the field's own `min`) |

Note for the user (not fixed here, out of scope): the three password rules differ (Register allows only `@#$%^&+=!` as special characters, ForgotPassword accepts a wider set, SecurityCard only checks length). Hints describe each form's real rule.

---

### Task 1: Raw colour check script

**Files:**
- Create: `RestroHub-FrontEnd/scripts/check-theme.mjs`
- Test: `RestroHub-FrontEnd/scripts/check-theme.test.mjs`

**Interfaces:**
- Produces: `findRawColours(text: string, filePath: string): Array<{ line: number, match: string }>`; `ALLOW_FILES: string[]` (posix paths relative to `RestroHub-FrontEnd/`, prefix match); CLI `node scripts/check-theme.mjs [--files] [--no-allow] [paths...]` (default path `src`, walks `.js .jsx .css`, prints `path:line: match`, or only paths with `--files`; exit code 1 when anything is found, 0 otherwise).

Patterns to flag (one regex list in the script):
- Tailwind palette: `(?:[\w-]+:)*(?:bg|text|border|ring|ring-offset|from|via|to|fill|stroke|divide|outline|placeholder|shadow|accent|caret|decoration)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|brand)(?:-\d{2,3})?(?:\/\d+)?\b` and `...-(?:white|black)(?:\/\d+)?\b`
- Hex: `#[0-9a-fA-F]{3,8}\b`
- Functions: `rgba?\((?!\s*var\()`, `hsla?\(`
- Motion/decoration bans: `transition-all`, `hover:scale-`, `animate-bounce`, `animate-ping`, `bg-clip-text`, `bg-gradient-to-`

Allow mechanism:
- `ALLOW_FILES` = `src/styles/theme.css`, `src/styles/variables.css`, `src/styles/global.css`, `src/data/defaultTheme.js`, `src/components/customer/`, `src/layouts/CustomerLayout.jsx`, `src/pages/customer/`. `--no-allow` ignores this list (used for the inventory count).
- Line marker `theme-allow: <reason>` on the same line or the line directly above skips that line. Allowed reasons (document them in the script header): `google-brand`, `qr-color`, `restaurant-theme`, `photo-overlay`, `token-reader`.

- [ ] **Step 1: Branch and inventory**

```bash
git fetch origin && git switch -c feature/theme-rollout origin/gssoc_develop
cd RestroHub-FrontEnd && npm install
```

`design-prototype/` is untracked and survives the switch; keep it as the reference (see D3).

- [ ] **Step 2: Write the failing test** `scripts/check-theme.test.mjs` (node:test + node:assert/strict), tests:
  - `flags palette classes with variants`: `findRawColours('<div className="bg-gray-50 dark:hover:text-blue-600 border-red-500/40 text-white">', 'src/x.jsx')` returns 4 matches with `line: 1`.
  - `flags hex and rgba but not rgb(var())`: `'#f97316'` and `'rgba(0,0,0,.5)'` are found; `"rgb(var(--ui-accent) / 0.2)"` is not.
  - `flags banned motion`: `'transition-all hover:scale-105'` gives 2 matches.
  - `ignores tokens and anchors`: `'bg-surface text-fg-3 border-line-strong href="#features" transition-colors'` gives `[]`.
  - `honours theme-allow on same and previous line`: a 3-line string whose line 1 is `{/* theme-allow: google-brand */}` and line 2 is `className="bg-white"` gives `[]`; `'bg-white // theme-allow: photo-overlay'` gives `[]`.
  - `skips allow-listed files`: `findRawColours('bg-gray-50', 'src/components/customer/HeroSection.jsx')` gives `[]`.

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test scripts/check-theme.test.mjs`
Expected: FAIL, cannot find module `./check-theme.mjs`.

- [ ] **Step 4: Implement `scripts/check-theme.mjs`** (ESM, only `node:fs`/`node:path`; export `findRawColours` and `ALLOW_FILES`; run the CLI only when `import.meta.url` is the entry script).

- [ ] **Step 5: Run tests and the inventory**

Run: `npm test` then `node scripts/check-theme.mjs --files --no-allow src | wc -l`
Expected: all tests PASS (existing `src/utils/*.test.js` too); count `94` (or the re-inventoried number, with any new files added to the table above).

- [ ] **Step 6: Commit**

```bash
git add scripts/check-theme.mjs scripts/check-theme.test.mjs
git commit -m "chore(theme): add raw colour check script"
```

### Task 2: Colour tokens, Tailwind mapping, no-flash theme

**Files:**
- Create: `RestroHub-FrontEnd/src/styles/theme.css`
- Create: `RestroHub-FrontEnd/scripts/theme-contrast.test.mjs`
- Modify: `RestroHub-FrontEnd/tailwind.config.js`, `RestroHub-FrontEnd/src/index.css`, `RestroHub-FrontEnd/index.html`

**Interfaces:**
- Consumes: Task 1 check script.
- Produces: Tailwind colours `canvas surface surface-2 raised line line-strong fg fg-2 fg-3 accent accent-hover on-accent accent-ink accent-soft accent-line ok ok-bg warn warn-bg danger danger-bg danger-line veg nonveg scrim st-{pending,confirmed,preparing,ready,served,billed,completed,cancelled}[-bg]`; `boxShadow.card`, `boxShadow.pop`; `fontFamily.ui`; `transitionTimingFunction.ui`; `animation['fade-up']`. CSS variables `--ui-*` as in the token table.

- [ ] **Step 1: Write the failing test** `scripts/theme-contrast.test.mjs`: read `src/styles/theme.css`, parse `--ui-<name>: R G B;` inside the `:root {` block and the `:root.dark {` block, compute WCAG contrast, and for both themes assert `>= 4.5` for each pair: `fg/canvas`, `fg/surface`, `fg-2/surface`, `fg-2/raised`, `fg-3/raised`, `fg-3/surface`, `on-accent/accent`, `accent-ink/raised`, `accent-ink/accent-soft`, `ok/ok-bg`, `warn/warn-bg`, `danger/danger-bg`, `canvas/danger`, and `st-X/st-X-bg` for all eight statuses. Also assert both blocks define the same set of names.

- [ ] **Step 2: Run it**

Run: `node --test scripts/theme-contrast.test.mjs`
Expected: FAIL, `theme.css` not found.

- [ ] **Step 3: Create `src/styles/theme.css`** with a header comment ("All app colours live here. Edit these values to re-theme admin and public pages. Customer restaurant pages use variables.css and are not affected."), `:root { color-scheme: light; ... }` and `:root.dark { color-scheme: dark; ... }` with every value from the token table, plus the shadow and ease variables. No other rules in this file.

- [ ] **Step 4: Map tokens in `tailwind.config.js`**

Keep `content`, `darkMode`, plugins. Remove the unused `brand` colours. Add:

```js
const ui = (name) => `rgb(var(--ui-${name}) / <alpha-value>)`;
const names = ['canvas','surface','surface-2','raised','line','line-strong','fg','fg-2','fg-3',
  'accent','accent-hover','on-accent','accent-ink','accent-soft','accent-line',
  'ok','ok-bg','warn','warn-bg','danger','danger-bg','danger-line','veg','nonveg','scrim',
  ...['pending','confirmed','preparing','ready','served','billed','completed','cancelled']
    .flatMap((s) => [`st-${s}`, `st-${s}-bg`])];
// theme.extend:
colors: Object.fromEntries(names.map((n) => [n, ui(n)])),
boxShadow: { card: 'var(--ui-shadow-card)', pop: 'var(--ui-shadow-pop)' },
fontFamily: { ui: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
transitionTimingFunction: { ui: 'cubic-bezier(0.22, 1, 0.36, 1)' },
keyframes: { 'fade-up': { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'none' } } },
animation: { 'fade-up': 'fade-up 200ms cubic-bezier(0.22, 1, 0.36, 1) both' },
```

- [ ] **Step 5: `src/index.css`**: add `@import './styles/theme.css';` as the first line (before `@tailwind`), and change the body rule to `@apply antialiased bg-surface;` (removes `bg-gray-50 dark:bg-gray-800`). Note: `global.css` sets `body` from restaurant variables and loads later, so app shells set their own background in Task 4; customer pages keep theirs.

- [ ] **Step 6: No-flash theme in `index.html`**: as the first child of `<head>`, an inline script that reads `localStorage.getItem('theme')` (try/catch), falls back to `matchMedia('(prefers-color-scheme: dark)')`, and adds `dark` and `admin-dark` to `document.documentElement` when dark. Same key and values as `ThemeContext.jsx` (which stays unchanged). Add `;700` to the Montserrat weights in the existing Google Fonts URL so existing `font-bold` text does not render faux-bold.

- [ ] **Step 7: Verify**

Run: `npm test`, `npm run lint`, `npm run build`, `node scripts/check-theme.mjs src/index.css`
Expected: contrast test PASS (if a pair fails, adjust that one value in both this plan's table and `theme.css`, and note it in the PR); lint/build clean; check prints nothing, exit 0.
Visual: `npm run dev`, set `localStorage.theme='dark'`, hard reload `/login`: no white frame before render.

- [ ] **Step 8: Commit**

```bash
git add src/styles/theme.css scripts/theme-contrast.test.mjs tailwind.config.js src/index.css index.html
git commit -m "style(theme): add light and dark colour tokens and Tailwind mapping"
```

### Task 3: Primitives: FieldHint, motion base, forms base, toasts, chart colour reader

**Files:**
- Create: `RestroHub-FrontEnd/src/components/common/FieldHint.jsx`
- Create: `RestroHub-FrontEnd/src/utils/themeColor.js`
- Modify: `RestroHub-FrontEnd/src/index.css`, `RestroHub-FrontEnd/src/App.jsx`, `RestroHub-FrontEnd/src/styles/global.css` (delete only the `.admin-content input/textarea/select` rules, current lines ~337-376), `src/components/common/ErrorBoundary.jsx`, `src/components/common/CookieConsent.jsx`

**Interfaces:**
- Produces:
  - `FieldHint({ id: string, text: string, label: string, align?: 'start' | 'end' }): JSX` — default export. Renders an info trigger and a bubble with `id={id}` and `role="tooltip"`. Callers add `id` to the input's `aria-describedby` (joined with any error id: `[hintId, error && errId].filter(Boolean).join(' ')`).
  - `.btn-press` component class.
  - `.app-ui` root class enabling app base styles (forms, focus, reduced motion).
  - `tokenColor(name: string, alpha?: number): string` in `src/utils/themeColor.js` — reads `--ui-<name>` from `document.documentElement` and returns `rgba(r, g, b, a)`; the line carries `// theme-allow: token-reader`.

FieldHint behaviour (in-house, no library; Headless UI has no hover tooltip):
- Trigger: `<button type="button">` with lucide `Info` 16px, `text-fg-3 hover:text-fg-2`, `aria-label={\`About ${label}\`}`, `aria-expanded`, `aria-controls={id}`; inline next to the label text; on coarse pointers the global 44px rule applies, so wrap with negative margin (`-m-2 p-2`) to keep the label row height.
- Opens on pointer enter and on focus; closes on pointer leave, blur, Escape, and outside pointerdown. Click/tap toggles (touch). Escape calls `stopPropagation()` only while open, so a surrounding modal stays open.
- Bubble is always in the DOM (screen readers get it through `aria-describedby` on the input); hidden state `invisible opacity-0`, open state `visible opacity-100 animate-fade-up`. Position: absolute, `bottom-full mb-2`, `left-0` (`align="end"`: `right-0`), `w-max max-w-[16rem]`, `z-50`, `rounded-lg bg-fg px-3 py-2 text-xs text-canvas shadow-pop`. Inverse colours (fg background, canvas text) work in both themes.
- Usage:

```jsx
<label htmlFor="food-price" className="... text-fg-2">
  Price <FieldHint id="hint-food-price" label="Price" text="More than 0 and up to 9999.99" />
</label>
<input id="food-price" aria-describedby={['hint-food-price', errors.price && 'err-food-price'].filter(Boolean).join(' ')} ... />
```

CSS to add to `src/index.css`:

```css
@layer base {
  :where(.app-ui) :focus-visible { outline: 2px solid rgb(var(--ui-accent)); outline-offset: 2px; }
  :where(.app-ui) :is(input:not([type='checkbox'],[type='radio'],[type='file'],[type='color'],[type='range']), select, textarea) {
    background-color: rgb(var(--ui-raised)); border-color: rgb(var(--ui-line-strong)); color: rgb(var(--ui-fg));
  }
  :where(.app-ui) :is(input, textarea)::placeholder { color: rgb(var(--ui-fg-3)); }
  :where(.app-ui) :is(input, select, textarea):focus { border-color: rgb(var(--ui-accent)); --tw-ring-color: rgb(var(--ui-accent) / 0.2); }
  :where(.app-ui) :is([type='checkbox'], [type='radio']) { color: rgb(var(--ui-accent)); border-color: rgb(var(--ui-line-strong)); }
  @media (prefers-reduced-motion: reduce) {
    :where(.app-ui) *, :where(.app-ui) *::before, :where(.app-ui) *::after {
      animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important; scroll-behavior: auto !important;
    }
  }
}
@layer components {
  .btn-press { @apply transition-[color,background-color,border-color,opacity,transform] duration-150 ease-ui active:scale-[0.98]; }
}
```

`:where()` keeps specificity at element level so per-component utility classes still win. These rules replace the `.admin-content` input rules deleted from `global.css`.

- [ ] **Step 1: Write the failing check**: `node scripts/check-theme.mjs src/components/common/ErrorBoundary.jsx src/components/common/CookieConsent.jsx src/App.jsx` → expect exit 1 with matches.
- [ ] **Step 2: Implement `FieldHint.jsx`, `themeColor.js`, and the CSS above.**
- [ ] **Step 3: Theme the toaster in `App.jsx`**: `<Toaster position="top-right" reverseOrder={false} toastOptions={{ style: { background: 'rgb(var(--ui-raised))', color: 'rgb(var(--ui-fg))', border: '1px solid rgb(var(--ui-line))', boxShadow: 'var(--ui-shadow-pop)' }, success: { iconTheme: { primary: 'rgb(var(--ui-ok))', secondary: 'rgb(var(--ui-raised))' } }, error: { iconTheme: { primary: 'rgb(var(--ui-danger))', secondary: 'rgb(var(--ui-raised))' } } }} />`.
- [ ] **Step 4: Map `ErrorBoundary.jsx` and `CookieConsent.jsx`** with the mapping table; add `app-ui font-ui` to their root element (they can render outside layouts).
- [ ] **Step 5: Run checks**: the Step 1 command now exits 0; `npm test`, `npm run lint`, `npm run build` clean.
- [ ] **Step 6: Visual**: temporarily place a `FieldHint` in `/login` (dev only, not committed) or wait for Task 16; confirm hover, Tab focus, tap (DevTools touch emulation), Escape, outside tap, and reduced motion (DevTools rendering: `prefers-reduced-motion: reduce`) in both themes. Toast: trigger a failed login in dark mode; toast is dark.
- [ ] **Step 7: Commit**

```bash
git add src/components/common/FieldHint.jsx src/utils/themeColor.js src/index.css src/App.jsx src/styles/global.css src/components/common/ErrorBoundary.jsx src/components/common/CookieConsent.jsx
git commit -m "feat(ui): add field hint tooltip, motion and form base styles"
```

### Tasks 4-17: page migration (shared step pattern)

Every page task below follows these steps; the task lists only its files, routes and specifics.

- [ ] **Step 1: Failing check**: `node scripts/check-theme.mjs <task files>` → exit 1 (lists matches).
- [ ] **Step 2: Migrate classes** with the mapping table and button rules; delete `dark:` colour variants and colour-only `isDark` ternaries; replace banned motion (`transition-all` → `transition-colors` or `btn-press`; drop `hover:scale-*`); add `btn-press` to every button and link styled as a button; add `animate-fade-up` to dropdown and modal panels that mount on click; modal backdrops `bg-scrim/60`.
- [ ] **Step 3: Field hints** where the task lists them (texts from the field hints table; ids `hint-<form>-<field>`).
- [ ] **Step 4: Pass check**: the Step 1 command exits 0. Any line kept raw needs a `theme-allow: <reason>` marker with one of the five reasons.
- [ ] **Step 5: Build gates**: `npm run lint`, `npm test`, `npm run build` clean.
- [ ] **Step 6: Visual** at 360 and 1280 in light and dark (full width matrix in Task 19) on the task's routes: text readable, no light-on-light or dark-on-dark, hover and focus visible, no horizontal scroll, hints not clipped. Admin needs the backend running with seed data (`scripts/db/01_seed_users.sql`, `02_seed_demo_data.sql`; log in as `owner.a@restroly.test` / `Test@1234`, superadmin pages as `superadmin@restroly.test`). Compare against the matching prototype page for colour feel only, not layout.
- [ ] **Step 7: Commit** only the task's files with the message given.

### Task 4: Admin shell

**Files:** `src/layouts/AdminLayout.jsx`, `src/layouts/PublicLayout.jsx`, `src/components/admin/{Sidebar,Header,BranchGate,AdminSkeleton}.jsx`
**Interfaces:** Consumes Tasks 2-3. Produces `.app-ui font-ui` on admin and public layout roots, which every later page relies on.
**Routes:** any `/admin/*`, `/login`.
**Specifics:**
- `AdminLayout` root: `app-ui font-ui flex h-screen overflow-hidden bg-surface text-fg`; `<main>` drops the `isDark` ternary, keeps the `admin-content` class (still used by legacy dark overrides until Task 19).
- `PublicLayout` root: `app-ui font-ui min-h-screen bg-surface text-fg`.
- Sidebar: active item `bg-accent-soft text-accent-ink`, idle `text-fg-2 hover:bg-surface-2 hover:text-fg`, section labels `text-fg-3` (sentence case if currently uppercase-tracked: leave copy as is, only colour; see D5). Panel `bg-raised border-line`.
- Header: `bg-raised/95 border-b border-line`; theme toggle keeps its `isDark` icon logic, gets `aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}` and ghost-button classes.
- AdminSkeleton blocks: `bg-surface-2 animate-pulse`.
**Commit:** `style(admin): apply theme tokens to admin shell and layouts`

### Task 5: Dashboard

**Files:** `src/components/admin/dashboard/Dashboard.jsx`, `dashboard/cards/{LiveOrders,QuickActions,RevenueChart,StatsSection,TopItems}.jsx`
**Routes:** `/admin/dashboard`. Reference: `design-prototype/dashboard.html`.
**Specifics:**
- `RevenueChart`: compute colours in render with `tokenColor` (re-renders on `isDark` already): grid `tokenColor('line')`, axes `tokenColor('fg-3')`, line `tokenColor('accent')`, gradient stops `tokenColor('accent', 0.18)` → `tokenColor('accent', 0)`, tooltip `contentStyle` background `tokenColor('raised')`, border `tokenColor('line')`, text `tokenColor('fg')`. Removes `#f97316`, `#1f2937`, `#374151`, `#f0f0f0`, `#6b7280`, `#9ca3af`.
- `QuickActions`: the five per-action colours (`bg-orange-500` ... `bg-purple-500`) become one neutral tile style `bg-raised border border-line hover:bg-surface-2 btn-press` with icon `text-accent`. Modal labels and inputs per mapping; uppercase tracked label colour only.
- `StatsSection`: icon tiles `bg-accent-soft text-accent`; positive change `text-ok`, negative `text-danger`.
- `LiveOrders`: status chips `bg-st-<status>-bg text-st-<status>`; the live dot keeps `animate-pulse` with `bg-ok`.
**Commit:** `style(dashboard): apply theme tokens to dashboard cards and chart`

### Task 6: Orders

**Files:** `src/components/admin/orders/{Orders,OrderHistoryModal}.jsx`, `orders/orderComponents/{OrderCard,OrderFilters,OrdersGrid,OrdersHeader,StatusLegend}.jsx`
**Routes:** `/admin/orders` (list, filters, new-order modal, history modal). Reference: `design-prototype/orders.html`.
**Specifics:** every order status colour (chips, card borders, legend dots, filter pills) uses `st-*` tokens: `PENDING→st-pending`, `CONFIRMED→st-confirmed`, `PREPARING→st-preparing`, `READY→st-ready`, `SERVED→st-served`, `BILLED→st-billed`, `COMPLETED→st-completed`, `CANCELLED→st-cancelled` (match the enum names actually used in the files). Legend dots `bg-st-<status>`. Selected filter `bg-accent-soft text-accent-ink border-accent-line`.
**Commit:** `style(orders): apply theme and status tokens to orders`

### Task 7: Kitchen display

**Files:** `src/components/admin/kds/{KanbanBoard,KitchenDisplaySystem,OrderCard}.jsx`
**Routes:** `/admin/kds`.
**Specifics:** `OrderCard` `borderColor/bgColor` variables: default `border-line`/`bg-raised`; late `border-danger animate-pulse`/`bg-danger-bg` (live state, pulse kept, reduced-motion stops it); warning `border-warn`/`bg-warn-bg`. Column headers use the status tokens of their column.
**Commit:** `style(kds): apply theme tokens to kitchen display`

### Task 8: Menu lists

**Files:** `src/components/admin/menu/Menus.jsx`, `menu/menuCard/{MenusGrid,Header,CategorySidebar,BulkActions,FoodItemsGrid,FoodItemCard}.jsx`
**Routes:** `/admin/menus`. Reference: `design-prototype/menu.html`.
**Specifics:** `MenusGrid.jsx` has ~288 matches; do it in one pass with the mapping table, then re-run the check. Veg/non-veg marks `veg`/`nonveg`. Availability toggles: on `bg-accent`, off `bg-line-strong`, knob `bg-raised`. Food image overlays that need white text over photos: `theme-allow: photo-overlay`.
**Commit:** `style(menu): apply theme tokens to menu, category and food lists`

### Task 9: Menu forms

**Files:** `src/components/admin/menu/menuCard/{CategoryFormModal,FoodItemFormModal,MenuFormModal}.jsx`
**Routes:** `/admin/menus` → add/edit menu, category, food item.
**Specifics:** field hints for all three modals from the table. Error text `text-danger`; invalid input `border-danger focus:ring-danger/20`.
**Commit:** `style(menu): apply theme tokens and field hints to menu forms`

### Task 10: Profile

**Files:** `src/components/admin/profile/profileComponents/{PersonalInfoCard,ProfileHeader,ProfileImageModal,ProfileSidebar,ProfileSkeleton,RestaurantInfoCard,SecurityCard}.jsx`
**Routes:** `/admin/profile` (all tabs, edit mode, image modal). Reference: `design-prototype/profile.html`.
**Specifics:** hints for Bio, GST, FSSAI (subject to D4), SecurityCard fields. Password strength meter: weak `bg-danger`, fair `bg-warn`, good `bg-accent`, strong `bg-ok`, track `bg-surface-2`.
**Commit:** `style(profile): apply theme tokens and field hints to profile`

### Task 11: Branches

**Files:** `src/components/admin/store/branch/{BranchCard,BranchFormModal,BranchHeader,BranchesGrid}.jsx`
**Routes:** `/admin/store/branches`, add/edit branch modal.
**Specifics:** hints for branch name, description, address line 1, postal code. Active/inactive badges `ok`/`fg-3` on `surface-2`.
**Commit:** `style(store): apply theme tokens and field hints to branches`

### Task 12: Tables

**Files:** `src/components/admin/store/tables/{TableCard,TableFormModal,TableQRModal,TablesGrid,TablesHeader,TablesStatusLegend}.jsx`
**Routes:** `/admin/store/branches/:branchId/tables`, add/edit table, QR modal.
**Specifics:** table status: available `ok`, occupied `danger`, reserved `warn` (legend `dotColor` values become `bg-ok`, `bg-danger`, `bg-warn`). QR code canvas stays black on white for scanning (`theme-allow: qr-color`). Hint on seating capacity.
**Commit:** `style(store): apply theme tokens and field hints to tables`

### Task 13: UPI links and help

**Files:** `src/components/admin/upi/{UPICard,UPIFormModal,UPIGrid,UPIHeader,UPITestModal}.jsx`, `src/components/admin/support/HelpSupport.jsx`
**Routes:** `/admin/upi-links`, `/admin/help-support`.
**Specifics:** hints for UPI ID and support title. Ticket status chips use `ok`/`warn`/`accent-soft` by meaning.
**Commit:** `style(admin): apply theme tokens and field hints to UPI and support`

### Task 14: Superadmin pages

**Files:** `src/components/admin/registrations/RegistrationRequests.jsx`, `src/components/admin/roles/UserRoleManagement.jsx`, `src/components/admin/subscriptions/SubscriptionManagement.jsx`
**Routes:** `/admin/registration-requests`, `/admin/role-management`, `/admin/subscriptions` (superadmin login).
**Specifics:** `UserRoleManagement` has many `isDark` ternaries: collapse all colour ones. Role badges: one neutral style `bg-surface-2 text-fg-2`, `SUPER_ADMIN` `bg-accent-soft text-accent-ink`. Hints for reason textarea and numeric plan fields.
**Commit:** `style(admin): apply theme tokens to registrations, roles and subscriptions`

### Task 15: Marketing (QR and website builder)

**Files:** `src/components/admin/marketing/qr/{QRDisplay,QRHeader,QRPreview,QRStyleSelector}.jsx`, `marketing/website/{SectionEditor,TemplateSelector,ThemeSelector,Website,WebsiteHeader,WebsiteModeToggle,WebsitePreview}.jsx`
**Routes:** `/admin/marketing/website` (all sections, template and theme pickers, preview in both modes).
**Specifics:** the editor chrome takes app tokens. Everything that shows a restaurant's own colours (theme swatches, template thumbnails, the live preview, QR colour presets, `style={{ backgroundColor: color }}`) stays as is with `theme-allow: restaurant-theme` or `theme-allow: qr-color`.
- [ ] **Extra step, after shared Step 6 (Review Focus 1):** with the app in dark, pick a light restaurant theme and a dark one in ThemeSelector; the preview shows the restaurant colours, unchanged from before the task (compare with a screenshot taken before Step 2).
**Commit:** `style(marketing): apply theme tokens to website builder and QR chrome`

### Task 16: Auth pages

**Files:** `src/pages/public/{Login,Register,ForgotPassword,VerifyEmail}.jsx`
**Routes:** `/login`, `/register` (incl. verification screen), `/forgot-password` (all three steps), `/verify-email`.
**Specifics:** hints from the table for Login, Register, ForgotPassword. The Google sign-in button keeps Google's colours (`theme-allow: google-brand`). Theme toggles get the aria-label from Task 4. Any decorative gradient panel becomes `bg-accent-soft` or `bg-surface`.
**Commit:** `style(auth): apply theme tokens and field hints to auth pages`

### Task 17: Landing, legal pages, 404

**Files:** `src/pages/public/{Landing,PrivacyPolicy,RefundPolicy,TermsOfService,NotFound}.jsx`
**Routes:** `/` (non-tenant host), `/privacy-policy`, `/terms-of-service`, `/refund-policy`, any unknown path.
**Specifics:** keep every section, copy and the contact form exactly; only colours, hover, focus, motion. `Landing.jsx` has 12 banned-motion/gradient hits: gradient text → `text-fg`/`text-accent-ink`, gradient buttons → `bg-accent`, decorative gradient backgrounds → `bg-surface`/`bg-accent-soft`, `hover:scale` → colour change. `NotFound` renders outside `PublicLayout`: add `app-ui font-ui bg-surface text-fg` to its root.
**Commit:** `style(public): apply theme tokens to landing, legal and 404 pages`

### Task 18: Customer pages (verify, no restyle)

**Files:** none modified under the default D1 decision.
- [ ] **Step 1:** `node scripts/check-theme.mjs src/components/customer src/layouts/CustomerLayout.jsx src/pages/customer src/data/defaultTheme.js src/styles/variables.css` exits 0 (allow-listed).
- [ ] **Step 2 (Review Focus 1):** with the app theme stored as dark, then as light, open a seeded customer menu (`/Restrohub/<restaurantName>/<branchId>` for Spice Route): colours match a screenshot taken on `gssoc_develop` before Task 2. `MenuSection.jsx` has one `dark:` class; confirm it renders the same in both app themes, otherwise report it (do not fix under D1).
- [ ] **Step 3:** no commit unless D1 = B (then a separate task maps hardcoded neutrals in customer components to the restaurant `--color-*` variables, commit `style(customer): use restaurant theme variables for hardcoded colours`).

### Task 19: Cleanup and full verification

**Files:** Modify `src/styles/global.css`; Delete `src/styles/landing.css` (subject to D2).
- [ ] **Step 1:** confirm `landing.css` is unused: `rg -n "landing.css" src index.html` prints nothing. Delete it.
- [ ] **Step 2:** delete the "ADMIN DARK MODE" block in `global.css` (from the comment header near line 315 to the end of the purple overrides near line 553). Keep everything else (restaurant site styles, password eye rule, coarse-pointer touch targets). Then `rg -n "admin-content" src` should list only the class in `AdminLayout.jsx`; remove that class too.
- [ ] **Step 3: Global check:** `node scripts/check-theme.mjs src` exits 0. `rg -n "theme-allow" src` — every hit has one of the five reasons; list them in the PR.
- [ ] **Step 4: Re-theme proof:** temporarily change `--ui-accent` in `theme.css` to `5 150 105` and reload `/admin/dashboard`, `/login`, `/`: buttons, active nav, chart line and focus ring all change; nothing stays blue. Revert.
- [ ] **Step 5: Gates:** `npm run lint`, `npm run format:check`, `npm test`, `npm run build` clean.
- [ ] **Step 6: Visual matrix:** every route from Tasks 4-17 at 360, 390, 768, 1024, 1280, 1440, light and dark; DevTools `prefers-reduced-motion: reduce` once on dashboard and a modal; keyboard-only pass through login and one admin modal (focus ring visible everywhere, hints reachable by Tab). Check `document.documentElement.scrollWidth <= window.innerWidth` on each route at 360.
- [ ] **Step 7:** from repo root `graphify update .`.
- [ ] **Step 8: Commit**

```bash
git add -A src/styles src/layouts/AdminLayout.jsx
git commit -m "style(theme): remove legacy admin dark overrides and unused landing css"
```

Then open a PR against `gssoc_develop`, describing: token file location and how to re-theme, the allow-list reasons, untested areas (pages needing data you could not seed), and the password-rule inconsistency note.

---

## Decisions for the user

- **D1 Customer restaurant pages.** Default A: leave them on the restaurant theme (`SiteContext` + `variables.css`), untouched and allow-listed; the app light/dark toggle does not affect them. Option B: additionally replace their remaining hardcoded Tailwind colours (e.g. in `ServiceFAB`, `CustomerOrderDrawer`) with the restaurant `--color-*` variables so each restaurant's theme applies more completely; this changes how customer pages look today.
- **D2 `src/styles/landing.css`.** Not imported anywhere, 90 raw colours. Default: delete in Task 19. Alternative: allow-list and keep.
- **D3 `design-prototype/`.** Untracked. Commit it under `docs/design/` as the visual reference, or keep it local only.
- **D4 GST/FSSAI hints.** They describe formats the code does not validate. Keep as help text, or drop them.
- **D5 Copy/case.** The prototype uses sentence-case labels; several admin labels are uppercase-tracked. This plan changes colours only and leaves copy and case alone. Say if you want case normalised too.

## Assumptions

- Prototype `proto.css` values are the source of truth; `landing-brand.html` uses the same values.
- `ThemeContext` remains the single theme source; the `admin-dark` class is kept because Tailwind `darkMode` and existing code reference it.
- `var()` inside inline styles and `rgba()` strings from `tokenColor` work in recharts and react-hot-toast (both render to DOM/SVG with CSS-parsed values).
- Visual checks need the backend and seed data; backend code is not touched.
