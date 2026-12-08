-- =============================================================================
-- Restroly — 01_seed_users.sql (LOCAL / DEV ONLY — never run in production)
-- SQL Server version
-- =============================================================================
-- Run after the backend has created the tables.
--
-- Generate a BCrypt hash for Test@1234 using the same strength/configuration
-- as your Spring application, then set @password_hash below.
-- =============================================================================

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @password_hash NVARCHAR(255) = N'$2a$10$fAVABOc/J/vQSIosm4Osy.OHWq6UdnJ4lV/3Xak7lUvzqyR/y.ev6';

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE
        @rest_id BIGINT,
        @role_id BIGINT,
        @user_id BIGINT,
        @role_name NVARCHAR(100),
        @role_description NVARCHAR(500),
        @email NVARCHAR(255),
        @name NVARCHAR(200),
        @role NVARCHAR(100),
        @restaurant NVARCHAR(200),
        @phone NVARCHAR(30);

    -- -------------------------------------------------------------------------
    -- 1. Restaurants
    -- -------------------------------------------------------------------------
    INSERT INTO t_restaurant_master
        (name, description, phone_number, is_active,
         service_request_enabled, created_at, updated_date)
    SELECT v.name, v.description, v.phone, 1, v.svc, SYSDATETIME(), SYSDATETIME()
    FROM (VALUES
        (N'Restroly Platform', N'Platform tenant for the super admin account', N'9000000000', 0),
        (N'Spice Route', N'Demo restaurant A — North Indian, 2 branches', N'9000000001', 1),
        (N'Ocean Grill', N'Demo restaurant B — Seafood, 1 branch (other tenant)', N'9000000002', 0)
    ) AS v(name, description, phone, svc)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_restaurant_master r WHERE r.name = v.name
    );

    -- -------------------------------------------------------------------------
    -- 2. Roles
    -- -------------------------------------------------------------------------
    DECLARE role_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT name, description
        FROM (VALUES
            (N'SUPER_ADMIN', N'Platform owner: plans, features, users, role linking'),
            (N'ADMIN', N'Restaurant owner: full access to own restaurant'),
            (N'MANAGER', N'Operations, menus, tables, KDS; no settings/UPI/billing'),
            (N'STAFF', N'Live orders and KDS: status updates only')
        ) AS roles(name, description);

    OPEN role_cursor;
    FETCH NEXT FROM role_cursor INTO @role_name, @role_description;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        IF NOT EXISTS (
            SELECT 1
            FROM t_role_master
            WHERE REPLACE(UPPER(role_name), N'ROLE_', N'') = @role_name
        )
        BEGIN
            INSERT INTO t_role_master (role_name, role_desc, is_active)
            VALUES (N'ROLE_' + @role_name, @role_description, 1);
        END;

        UPDATE t_role_master
        SET is_active = 1
        WHERE REPLACE(UPPER(role_name), N'ROLE_', N'') = @role_name;

        FETCH NEXT FROM role_cursor INTO @role_name, @role_description;
    END;

    CLOSE role_cursor;
    DEALLOCATE role_cursor;

    -- -------------------------------------------------------------------------
    -- 3. Users and role/restaurant links
    -- -------------------------------------------------------------------------
    DECLARE user_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT email, name, role, restaurant, phone
        FROM (VALUES
            (N'superadmin@restroly.test',    N'Super Admin',           N'SUPER_ADMIN', N'Restroly Platform', N'9100000001'),
            (N'admin.a@restroly.test',       N'Asha Admin (A)',        N'ADMIN',       N'Spice Route',       N'9100000002'),
            (N'owner.a@restroly.test',       N'Omkar Owner (A)',       N'ADMIN',       N'Spice Route',       N'9100000003'),
            (N'manager.a@restroly.test',     N'Meera Manager (A)',     N'MANAGER',     N'Spice Route',       N'9100000004'),
            (N'manageruser.a@restroly.test', N'Mohan ManagerUser (A)', N'STAFF',       N'Spice Route',       N'9100000005'),
            (N'staff.a@restroly.test',       N'Sunil Staff (A)',       N'STAFF',       N'Spice Route',       N'9100000006'),
            (N'customer.a@restroly.test',    N'Chitra Customer (A)',   N'STAFF',       N'Spice Route',       N'9100000007'),
            (N'admin.b@restroly.test',       N'Bala Admin (B)',        N'ADMIN',       N'Ocean Grill',       N'9100000008')
        ) AS users(email, name, role, restaurant, phone);

    OPEN user_cursor;
    FETCH NEXT FROM user_cursor INTO @email, @name, @role, @restaurant, @phone;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SELECT TOP (1) @rest_id = rest_id
        FROM t_restaurant_master
        WHERE name = @restaurant
        ORDER BY rest_id;

        SELECT TOP (1) @role_id = role_id
        FROM t_role_master
        WHERE REPLACE(UPPER(role_name), N'ROLE_', N'') = @role
        ORDER BY role_id;

        IF @rest_id IS NULL OR @role_id IS NULL
            THROW 50002, 'Could not find the expected restaurant or role.', 1;

        SET @user_id = NULL;

        SELECT @user_id = user_id
        FROM t_usr_master
        WHERE user_email = @email;

        IF @user_id IS NULL
        BEGIN
            INSERT INTO t_usr_master
                (user_name, user_email, user_password, phone_number, is_active,
                 is_locked, auth_provider, created_at, updated_date)
            VALUES
                (@name, @email, @password_hash, @phone, 1, 0, N'LOCAL',
                 SYSDATETIME(), SYSDATETIME());

            SET @user_id = SCOPE_IDENTITY();
        END
        ELSE
        BEGIN
            UPDATE t_usr_master
            SET user_password = @password_hash,
                is_active = 1,
                is_locked = 0,
                updated_date = SYSDATETIME()
            WHERE user_id = @user_id;
        END;

        IF NOT EXISTS (
            SELECT 1
            FROM t_usr_role_restaurant_rel
            WHERE user_id = @user_id
              AND role_id = @role_id
              AND restaurant_id = @rest_id
        )
        BEGIN
            INSERT INTO t_usr_role_restaurant_rel
                (user_id, role_id, restaurant_id)
            VALUES
                (@user_id, @role_id, @rest_id);
        END;

        FETCH NEXT FROM user_cursor INTO @email, @name, @role, @restaurant, @phone;
    END;

    CLOSE user_cursor;
    DEALLOCATE user_cursor;

    COMMIT TRANSACTION;
    PRINT 'Test users ready. Password for all: Test@1234';
END TRY
BEGIN CATCH
    IF CURSOR_STATUS('local', 'role_cursor') >= -1
    BEGIN
        CLOSE role_cursor;
        DEALLOCATE role_cursor;
    END;

    IF CURSOR_STATUS('local', 'user_cursor') >= -1
    BEGIN
        CLOSE user_cursor;
        DEALLOCATE user_cursor;
    END;

    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;

-- -------------------------------------------------------------------------
-- Check: every test user, role and restaurant (expect 8 rows)
-- -------------------------------------------------------------------------
SELECT u.user_email AS login_email,
       r.role_name AS role,
       rm.name AS restaurant,
       u.is_active,
       u.is_locked
FROM t_usr_master u
JOIN t_usr_role_restaurant_rel urr ON urr.user_id = u.user_id
JOIN t_role_master r ON r.role_id = urr.role_id
JOIN t_restaurant_master rm ON rm.rest_id = urr.restaurant_id
WHERE u.user_email LIKE N'%@restroly.test'
ORDER BY rm.name, r.role_name;