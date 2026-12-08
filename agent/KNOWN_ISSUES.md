# Known issues (deliberately not fixed yet)

## Menu create returns 409 "Data integrity violation" after a menu was deleted

- **Found:** 2026-12-08, while reproducing the "Update Menu redirects to login" report.
- **Symptom:** `POST /secure/api/v1/menus` for a branch returns `409 Data integrity violation. The operation could not be completed.` even though the branch's menu list is empty in the UI. The Create Menu modal stays open with that message.
- **Cause:** `Menu.branch` is `@OneToOne` with `@JoinColumn(name = "branch_id")` (`menu/entity/Menu.java`), so `t_menu_master.branch_id` is unique: one menu per branch. Deleting a menu only sets `is_deleted = 1`; the row keeps the branch, so the unique key still blocks a new menu for that branch. Lists and `GET /menus/{id}` filter deleted rows (404), which hides the cause.
- **Reproduce:** create a menu for branch 1, delete it, create another for branch 1.
- **Also:** creating a menu with the branch left empty (the form says "optional") returns 403, because `@access.branch(null)` denies; that is by design for a tenant check but the form wording is misleading.
- **Options when fixing (needs a product decision, the PRD says each branch selects one active menu):**
  1. Keep one menu per branch: on create, revive or replace the soft-deleted row, or hard-delete on delete.
  2. Allow many menus per branch with one active (change to `@ManyToOne`, drop the unique key via a new `V2__*.sql` migration, add an "active menu" field on the branch).
- **Status:** documented only, per the owner's instruction on 2026-12-08.
