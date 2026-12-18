-- Dev DBs only: Menu.branch was @OneToOne, so Hibernate (ddl-auto=update) created a unique
-- constraint on t_menu_master.branch_id, allowing only one menu per branch. It is now @ManyToOne.
-- Fresh DBs built from V1__baseline.sql never had this constraint. Safe to re-run.
ALTER TABLE t_menu_master DROP CONSTRAINT IF EXISTS t_menu_master_branch_id_key;
