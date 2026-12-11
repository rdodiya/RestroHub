# Track A status

Plan: `docs/superpowers/plans/2026-12-11-track-a-playwright-ui-tests.md`

## Done
- Task 1: skeleton, env validation
- Task 2: redaction, findings reporter
- Task 3: startup checks, login page, live mode
- Task 4: tenant bootstrap, teardown, sweep (DB-assisted where the UI has no control)
- Task 5: shared fixtures and stubs (console guard, generic error check, nasty inputs, Google/Cloudinary/UPI stubs)

## Remaining
- Task 6: login/session, super admin, role visibility
- Task 7: menu, orders, kitchen, subscription gates, public ordering
- Task 8: profile, branches/tables, website preview, section 5 conventions
- Task 9: responsive, dark mode, accessibility, cross-browser
- Task 10: reporting polish, CI, acceptance check

## Skipped (needs keys, code only, not run against the real service)
- Email verification link (replaced by a DB update in `src/support/db.ts`)
- WhatsApp, email sending, Google sign-in, Cloudinary, UPI apps

## Known gaps and findings
- No create-restaurant screen; restaurants come from approving a sign-up.
- Super admin cannot create a branch for a tenant; the owner does it.
- Users/restaurants have no delete control; cleanup hard-deletes them in the DB.
- Audit history rows from test runs are left behind.
- Branch card menu button has no accessible name (a11y finding).
- Bootstrap takes about 70 seconds per run.
- Backend sends real mail during runs; start it with `SPRING_MAIL_HOST=smtp.example.com` to skip.
