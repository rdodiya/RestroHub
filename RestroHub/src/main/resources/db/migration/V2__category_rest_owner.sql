-- Categories get an owning restaurant so category/food access can be tenant-scoped.
-- Plain BIGINT, no foreign key (tenant integrity is enforced in the application layer).
ALTER TABLE t_category_master ADD COLUMN IF NOT EXISTS rest_id BIGINT;

-- Backfill from the menus that already use each category. A category linked to menus of
-- several restaurants goes to the lowest rest_id; categories linked to no menu stay NULL
-- (only a super admin can manage those).
UPDATE t_category_master c
SET rest_id = (
    SELECT MIN(b.rest_id)
    FROM t_menu_category_rel mc
    JOIN t_menu_master m ON m.menu_id = mc.menu_id
    JOIN t_branch_master b ON b.branch_id = m.branch_id
    WHERE mc.category_id = c.category_id
)
WHERE c.rest_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_category_rest ON t_category_master (rest_id);
