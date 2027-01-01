-- =============================================================================
-- Restroly — 02_seed_demo_data.sql (LOCAL / DEV ONLY — never run in production)
-- SQL Server version
-- Run AFTER 01_seed_users.sql
-- =============================================================================

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE
        @rest_a BIGINT,
        @rest_b BIGINT,
        @branch_id BIGINT,
        @address_id BIGINT,
        @menu_id BIGINT,
        @table_id BIGINT,
        @order_id BIGINT,
        @total DECIMAL(10,2),
        @plan_free BIGINT,
        @plan_pro BIGINT,
        @theme_id BIGINT,
        @site_id BIGINT,
        @branch_name NVARCHAR(200),
        @branch_description NVARCHAR(500),
        @line1 NVARCHAR(300),
        @city NVARCHAR(100),
        @state NVARCHAR(100),
        @pin NVARCHAR(20),
        @menu_name NVARCHAR(200),
        @upi NVARCHAR(200),
        @table_count INT,
        @rest_id BIGINT,
        @category_list NVARCHAR(MAX),
        @i INT,
        @j INT,
        @status NVARCHAR(30),
        @customer_name NVARCHAR(100),
        @customer_phone NVARCHAR(30),
        @food_id BIGINT,
        @food_price DECIMAL(10,2),
        @food_count INT,
        @site_key NVARCHAR(100),
        @site_name NVARCHAR(200),
        @template NVARCHAR(100),
        @theme_key NVARCHAR(100),
        @site_branch_name NVARCHAR(200),
        @hero_title NVARCHAR(300),
        @about_text NVARCHAR(1000);

    SELECT TOP (1) @rest_a = rest_id
    FROM t_restaurant_master
    WHERE name = 'Spice Route'
    ORDER BY rest_id;

    SELECT TOP (1) @rest_b = rest_id
    FROM t_restaurant_master
    WHERE name = 'Ocean Grill'
    ORDER BY rest_id;

    IF @rest_a IS NULL OR @rest_b IS NULL
        THROW 50001, 'Run 01_seed_users.sql first (Spice Route / Ocean Grill missing).', 1;

    -- -------------------------------------------------------------------------
    -- 1. Categories
    -- -------------------------------------------------------------------------
    INSERT INTO t_category_master (name, description, is_delete, updated_date)
    SELECT v.name, v.description, 0, SYSDATETIME()
    FROM (VALUES
        (N'Starters',         N'Spice Route — tandoor & chaat'),
        (N'Main Course',      N'Spice Route — curries & gravies'),
        (N'Breads & Rice',    N'Spice Route — naan, roti, biryani'),
        (N'Beverages',        N'Spice Route — lassi, chai, coolers'),
        (N'Desserts',         N'Spice Route — Indian sweets'),
        (N'Seafood Starters', N'Ocean Grill — fried & grilled'),
        (N'Goan Curries',     N'Ocean Grill — xacuti, cafreal, curry rice'),
        (N'Ocean Coolers',    N'Ocean Grill — sol kadhi, fresh juices')
    ) AS v(name, description)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_category_master c WHERE c.name = v.name
    );

    -- -------------------------------------------------------------------------
    -- 2. Foods
    -- -------------------------------------------------------------------------
    INSERT INTO t_food_master
        (name, description, price, image_url, is_available, is_veg,
         is_delete, date_created, updated_date, category_id)
    SELECT v.name, v.description, v.price, NULL, v.available, v.veg,
           0, SYSDATETIME(), SYSDATETIME(), c.category_id
    FROM (VALUES
        (N'Starters', N'Paneer Tikka',         N'Cottage cheese, tandoor-roasted',       260.00, 1, 1),
        (N'Starters', N'Chicken Tikka',        N'Boneless chicken, yoghurt marinade',    320.00, 0, 1),
        (N'Starters', N'Dahi Puri',            N'Crisp puris, sweet curd, chutneys',     150.00, 1, 1),
        (N'Starters', N'Hara Bhara Kebab',     N'Spinach & pea patties',                 210.00, 1, 0),
        (N'Main Course', N'Paneer Butter Masala', N'Rich tomato-butter gravy',           290.00, 1, 1),
        (N'Main Course', N'Butter Chicken',      N'Classic murgh makhani',               360.00, 0, 1),
        (N'Main Course', N'Dal Makhani',         N'Slow-cooked black lentils',           240.00, 1, 1),
        (N'Main Course', N'Mutton Rogan Josh',   N'Kashmiri lamb curry',                 420.00, 0, 1),
        (N'Breads & Rice', N'Butter Naan',       N'Tandoor flatbread',                    60.00, 1, 1),
        (N'Breads & Rice', N'Garlic Naan',       N'Naan with garlic & coriander',         75.00, 1, 1),
        (N'Breads & Rice', N'Veg Biryani',       N'Dum-cooked basmati, vegetables',      260.00, 1, 1),
        (N'Breads & Rice', N'Chicken Biryani',   N'Hyderabadi dum biryani',              340.00, 0, 1),
        (N'Beverages', N'Sweet Lassi',           N'Chilled yoghurt drink',                90.00, 1, 1),
        (N'Beverages', N'Masala Chai',           N'Spiced Indian tea',                    40.00, 1, 1),
        (N'Beverages', N'Fresh Lime Soda',       N'Sweet or salted',                      80.00, 1, 1),
        (N'Desserts', N'Gulab Jamun',            N'Two pieces, warm',                    110.00, 1, 1),
        (N'Desserts', N'Rasmalai',               N'Saffron milk dumplings',              130.00, 1, 1),
        (N'Seafood Starters', N'Prawn Rava Fry', N'Semolina-crusted prawns',             380.00, 0, 1),
        (N'Seafood Starters', N'Calamari Rings', N'Crispy squid, garlic aioli',          340.00, 0, 1),
        (N'Seafood Starters', N'Recheado Pomfret', N'Whole pomfret, recheado masala',    520.00, 0, 0),
        (N'Goan Curries', N'Fish Curry Rice',    N'Kingfish curry with rice',            360.00, 0, 1),
        (N'Goan Curries', N'Chicken Xacuti',     N'Roasted coconut & spice gravy',       340.00, 0, 1),
        (N'Goan Curries', N'Mushroom Cafreal',   N'Green masala mushrooms',              280.00, 1, 1),
        (N'Ocean Coolers', N'Sol Kadhi',         N'Kokum & coconut milk',                 90.00, 1, 1),
        (N'Ocean Coolers', N'Watermelon Juice',  N'Fresh, no sugar',                    110.00, 1, 1)
    ) AS v(category, name, description, price, veg, available)
    JOIN t_category_master c ON c.name = v.category
    WHERE NOT EXISTS (
        SELECT 1
        FROM t_food_master f
        WHERE f.name = v.name AND f.category_id = c.category_id
    );

    -- -------------------------------------------------------------------------
    -- 3. Branches, menus, tables, UPI and demo orders
    -- -------------------------------------------------------------------------
    DECLARE branch_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT rest_id, name, description, line1, city, state, pin,
               menu_name, categories, upi, table_count
        FROM (VALUES
            (@rest_a, N'Spice Route - Andheri', N'Flagship, 60 covers',
             N'12 Link Road, Andheri West', N'Mumbai', N'Maharashtra', N'400053',
             N'Andheri All-Day Menu',
             N'Starters|Main Course|Breads & Rice|Beverages|Desserts',
             N'spiceroute.andheri@okaxis', 6),
            (@rest_a, N'Spice Route - Bandra', N'Express outlet, 30 covers',
             N'45 Hill Road, Bandra West', N'Mumbai', N'Maharashtra', N'400050',
             N'Bandra Express Menu',
             N'Starters|Main Course|Beverages',
             N'spiceroute.bandra@okicici', 4),
            (@rest_b, N'Ocean Grill - Panjim', N'Riverside seafood grill',
             N'8 Campal Promenade', N'Panaji', N'Goa', N'403001',
             N'Ocean Grill Menu',
             N'Seafood Starters|Goan Curries|Ocean Coolers',
             N'oceangrill.panjim@oksbi', 5)
        ) AS b(rest_id, name, description, line1, city, state, pin,
               menu_name, categories, upi, table_count);

    OPEN branch_cursor;

    FETCH NEXT FROM branch_cursor INTO
        @rest_id, @branch_name, @branch_description, @line1, @city, @state,
        @pin, @menu_name, @category_list, @upi, @table_count;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @branch_id = NULL;

        SELECT TOP (1) @branch_id = branch_id
        FROM t_branch_master
        WHERE rest_id = @rest_id AND name = @branch_name;

        IF @branch_id IS NULL
        BEGIN
            INSERT INTO t_address_master
                (address_line1, address_line2, city, state, country, postal_code)
            VALUES (@line1, NULL, @city, @state, N'India', @pin);

            SET @address_id = SCOPE_IDENTITY();

            INSERT INTO t_branch_master
                (name, description, is_delete, created_date, updated_date,
                 rest_id, address_id, branch_upi_id)
            VALUES
                (@branch_name, @branch_description, 0, SYSDATETIME(),
                 SYSDATETIME(), @rest_id, @address_id, @upi);

            SET @branch_id = SCOPE_IDENTITY();
        END;

        SET @menu_id = NULL;

        SELECT TOP (1) @menu_id = menu_id
        FROM t_menu_master
        WHERE branch_id = @branch_id;

        IF @menu_id IS NULL
        BEGIN
            INSERT INTO t_menu_master
                (menu_name, menu_desc, is_deleted, created_date, updated_date,
                 start_date, end_date, day_of_week, branch_id)
            VALUES
                (@menu_name, N'Demo menu for ' + @branch_name, 0,
                 CONVERT(date, GETDATE()), CONVERT(date, GETDATE()),
                 DATEADD(day, -30, CONVERT(date, GETDATE())),
                 DATEADD(day, 335, CONVERT(date, GETDATE())),
                 N'ALL', @branch_id);

            SET @menu_id = SCOPE_IDENTITY();
        END;

        UPDATE t_branch_master
        SET menu_id = @menu_id
        WHERE branch_id = @branch_id
          AND (menu_id IS NULL OR menu_id <> @menu_id);

        INSERT INTO t_menu_category_rel (menu_id, category_id)
        SELECT @menu_id, c.category_id
        FROM t_category_master c
        WHERE CHARINDEX(N'|' + c.name + N'|', N'|' + @category_list + N'|') > 0
          AND NOT EXISTS (
              SELECT 1 FROM t_menu_category_rel mc
              WHERE mc.menu_id = @menu_id AND mc.category_id = c.category_id
          );

        -- Categories belong to one restaurant (rest_id): owner = this branch's restaurant
        UPDATE t_category_master SET rest_id = @rest_id
        WHERE rest_id IS NULL
          AND CHARINDEX(N'|' + name + N'|', N'|' + @category_list + N'|') > 0;

        ;WITH nums AS (
            SELECT 1 AS n
            UNION ALL
            SELECT n + 1 FROM nums WHERE n < @table_count
        )
        INSERT INTO t_table_master
            (table_number, capacity, status, qr_code_url, is_active,
             created_date, updated_date, branch_id)
        SELECT n,
               CASE WHEN n % 3 = 0 THEN 6 WHEN n % 2 = 0 THEN 4 ELSE 2 END,
               CASE WHEN n = 2 THEN N'occupied'
                    WHEN n = 3 THEN N'reserved'
                    ELSE N'available' END,
               NULL, 1, SYSDATETIME(), SYSDATETIME(), @branch_id
        FROM nums
        WHERE NOT EXISTS (
            SELECT 1 FROM t_table_master t
            WHERE t.branch_id = @branch_id AND t.table_number = nums.n
        )
        OPTION (MAXRECURSION 100);

        INSERT INTO t_upi_link_master
            (name, upi_id, is_default, is_active, transactions_count,
             total_revenue, created_date, updated_date, branch_id)
        SELECT v.name, v.upi, v.is_default, 1, 0, 0,
               SYSDATETIME(), SYSDATETIME(), @branch_id
        FROM (VALUES
            (N'Primary counter', @upi, 1),
            (N'Backup (owner)', REPLACE(@upi, N'@', N'.owner@'), 0)
        ) AS v(name, upi, is_default)
        WHERE NOT EXISTS (
            SELECT 1 FROM t_upi_link_master u
            WHERE u.branch_id = @branch_id AND u.upi_id = v.upi
        );

        UPDATE t_branch_master
        SET branch_upi_id = @upi
        WHERE branch_id = @branch_id;

        IF NOT EXISTS (
            SELECT 1 FROM t_order_master WHERE branch_id = @branch_id
        )
        BEGIN
            SET @i = 1;

            WHILE @i <= 10
            BEGIN
                SET @status = CASE @i
                    WHEN 1 THEN N'PENDING'
                    WHEN 2 THEN N'PREPARING'
                    WHEN 3 THEN N'READY'
                    WHEN 4 THEN N'BILLED'
                    WHEN 5 THEN N'BILLED'
                    WHEN 6 THEN N'BILLED'
                    WHEN 7 THEN N'CANCELLED'
                    WHEN 8 THEN N'SERVED'
                    WHEN 9 THEN N'COMPLETED'
                    ELSE N'CONFIRMED'
                END;

                SET @customer_name = CASE @i
                    WHEN 1 THEN N'Rahul Sharma'
                    WHEN 2 THEN N'Priya Nair'
                    WHEN 3 THEN N'Amit Patel'
                    WHEN 4 THEN N'Sneha Iyer'
                    WHEN 5 THEN N'Vikram Rao'
                    WHEN 6 THEN N'Anjali Gupta'
                    WHEN 7 THEN N'Karan Mehta'
                    WHEN 8 THEN N'Divya Menon'
                    WHEN 9 THEN N'Arjun Singh'
                    ELSE N'Neha Joshi'
                END;

                SET @table_id = NULL;

                SELECT @table_id = table_id
                FROM (
                    SELECT table_id,
                           ROW_NUMBER() OVER (ORDER BY table_number) AS rn
                    FROM t_table_master
                    WHERE branch_id = @branch_id
                ) t
                WHERE rn = ((@i - 1) % @table_count) + 1;

                INSERT INTO t_order_master
                    (created_at, customer_name, customer_phone,
                     special_instructions, status, total_amount, branch_id, table_id)
                VALUES
                    (DATEADD(minute, -((@i - 1) * 1980 + @i * 7), SYSDATETIME()),
                     @customer_name,
                     N'98' + RIGHT(N'00000000' +
                         CAST(10000000 + @branch_id * 100 + @i AS NVARCHAR(20)), 8),
                     CASE WHEN @i % 4 = 0 THEN N'Less spicy please' END,
                     @status, 0, @branch_id, @table_id);

                SET @order_id = SCOPE_IDENTITY();
                SET @j = 0;

                DECLARE food_cursor CURSOR LOCAL FAST_FORWARD FOR
                    SELECT TOP (2 + (@i % 2)) f.food_id, f.price
                    FROM t_food_master f
                    JOIN t_menu_category_rel mc
                      ON mc.category_id = f.category_id
                     AND mc.menu_id = @menu_id
                    WHERE f.is_delete = 0
                    ORDER BY (f.food_id * 7 + @i * 13) % 97;

                OPEN food_cursor;
                FETCH NEXT FROM food_cursor INTO @food_id, @food_price;

                WHILE @@FETCH_STATUS = 0
                BEGIN
                    SET @j += 1;

                    INSERT INTO t_order_detail
                        (quantity, unit_price, subtotal, special_request, food_id, order_id)
                    VALUES
                        (@j, @food_price, @food_price * @j, NULL, @food_id, @order_id);

                    FETCH NEXT FROM food_cursor INTO @food_id, @food_price;
                END;

                CLOSE food_cursor;
                DEALLOCATE food_cursor;

                SELECT @total = COALESCE(SUM(subtotal), 0)
                FROM t_order_detail
                WHERE order_id = @order_id;

                UPDATE t_order_master
                SET total_amount = @total
                WHERE order_id = @order_id;

                IF @status = N'BILLED'
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM t_payment_verification_master
                        WHERE payment_id = N'PAY-' + CAST(@order_id AS NVARCHAR(30))
                    )
                    BEGIN
                        INSERT INTO t_payment_verification_master
                            (payment_id, order_id, amount, verified, transaction_id)
                        VALUES
                            (N'PAY-' + CAST(@order_id AS NVARCHAR(30)),
                             @order_id, @total, N'SUCCESS',
                             N'UPI' + RIGHT(REPLICATE(N'0', 10) +
                                 CAST(@order_id AS NVARCHAR(30)), 10));
                    END;

                    UPDATE t_upi_link_master
                    SET transactions_count = transactions_count + 1,
                        total_revenue = total_revenue + @total
                    WHERE branch_id = @branch_id AND is_default = 1;
                END;

                SET @i += 1;
            END;
        END;

        INSERT INTO t_service_request_master
            (restaurant_id, branch_id, table_number, request_type, status,
             created_at, resolved_at)
        SELECT @rest_id, @branch_id, v.table_no, v.req_type, v.status,
               DATEADD(minute, -v.age_minutes, SYSDATETIME()), v.resolved_at
        FROM (VALUES
            (1, N'CALL_WAITER',  N'PENDING',      3, CAST(NULL AS DATETIME2)),
            (2, N'REQUEST_BILL', N'ACKNOWLEDGED', 12, CAST(NULL AS DATETIME2)),
            (3, N'CALL_WAITER',  N'COMPLETED',    120,
                DATEADD(minute, -110, SYSDATETIME()))
        ) AS v(table_no, req_type, status, age_minutes, resolved_at)
        WHERE NOT EXISTS (
            SELECT 1 FROM t_service_request_master s
            WHERE s.branch_id = @branch_id
              AND s.table_number = v.table_no
              AND s.request_type = v.req_type
        );

        FETCH NEXT FROM branch_cursor INTO
            @rest_id, @branch_name, @branch_description, @line1, @city, @state,
            @pin, @menu_name, @category_list, @upi, @table_count;
    END;

    CLOSE branch_cursor;
    DEALLOCATE branch_cursor;

    -- -------------------------------------------------------------------------
    -- 4. Subscription features, plans, mappings and assignments
    -- -------------------------------------------------------------------------
    INSERT INTO t_subscription_feature_master
        (feature_key, display_name, description, is_active)
    SELECT v.k, v.n, v.d, 1
    FROM (VALUES
        (N'WHATSAPP_NOTIFICATIONS', N'WhatsApp notifications', N'Order confirmations & status updates on WhatsApp'),
        (N'KDS_ACCESS', N'Kitchen Display System', N'Live kitchen order board'),
        (N'MULTI_BRANCH', N'Multiple branches', N'Max number of branches'),
        (N'EXCEL_IMPORT_EXPORT', N'Excel import/export', N'Bulk menu upload and export'),
        (N'CUSTOM_WEBSITE_TEMPLATES', N'Website templates', N'Number of website templates available'),
        (N'ADVANCED_ANALYTICS', N'Advanced analytics', N'Dashboard charts and reports')
    ) AS v(k, n, d)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_subscription_feature_master f WHERE f.feature_key = v.k
    );

    INSERT INTO t_subscription_plan_master
        (name, description, price, billing_cycle, is_active, created_at, updated_at)
    SELECT v.n, v.d, v.p, N'MONTHLY', 1, SYSDATETIME(), SYSDATETIME()
    FROM (VALUES
        (N'Free', N'Starter plan: 1 branch, 2 templates', CAST(0 AS FLOAT)),
        (N'Pro', N'Growing restaurants: multi-branch, KDS, WhatsApp', CAST(999 AS FLOAT))
    ) AS v(n, d, p)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_subscription_plan_master sp WHERE sp.name = v.n
    );

    SELECT @plan_free = id FROM t_subscription_plan_master WHERE name = N'Free';
    SELECT @plan_pro  = id FROM t_subscription_plan_master WHERE name = N'Pro';

    INSERT INTO t_plan_feature_rel (plan_id, feature_id, feature_value)
    SELECT p.id, f.id, v.val
    FROM (VALUES
        (N'Free', N'WHATSAPP_NOTIFICATIONS', N'false'),
        (N'Free', N'KDS_ACCESS', N'false'),
        (N'Free', N'MULTI_BRANCH', N'1'),
        (N'Free', N'EXCEL_IMPORT_EXPORT', N'false'),
        (N'Free', N'CUSTOM_WEBSITE_TEMPLATES', N'2'),
        (N'Free', N'ADVANCED_ANALYTICS', N'false'),
        (N'Pro', N'WHATSAPP_NOTIFICATIONS', N'true'),
        (N'Pro', N'KDS_ACCESS', N'true'),
        (N'Pro', N'MULTI_BRANCH', N'5'),
        (N'Pro', N'EXCEL_IMPORT_EXPORT', N'true'),
        (N'Pro', N'CUSTOM_WEBSITE_TEMPLATES', N'ALL'),
        (N'Pro', N'ADVANCED_ANALYTICS', N'true')
    ) AS v(plan_name, feature_key, val)
    JOIN t_subscription_plan_master p ON p.name = v.plan_name
    JOIN t_subscription_feature_master f ON f.feature_key = v.feature_key
    WHERE NOT EXISTS (
        SELECT 1 FROM t_plan_feature_rel m
        WHERE m.plan_id = p.id AND m.feature_id = f.id
    );

    INSERT INTO t_restaurant_subscription_master
        (restaurant_id, plan_id, start_date, end_date, status,
         is_auto_renew, created_at, updated_at)
    SELECT v.rest_id, v.plan_id, DATEADD(day, -10, SYSDATETIME()),
           DATEADD(day, 20, SYSDATETIME()), N'ACTIVE', 1,
           SYSDATETIME(), SYSDATETIME()
    FROM (VALUES (@rest_a, @plan_pro), (@rest_b, @plan_free)) AS v(rest_id, plan_id)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_restaurant_subscription_master s
        WHERE s.restaurant_id = v.rest_id AND s.status = N'ACTIVE'
    );

    -- -------------------------------------------------------------------------
    -- 5. Themes, sites and sections
    -- -------------------------------------------------------------------------
    INSERT INTO t_theme_master
        (name, theme_key, description, primary_color, color_primary_hover,
         color_primary_dark, secondary_color, color_accent, bg_primary,
         bg_secondary, bg_tertiary, primary_text_color, secondary_text_color,
         text_muted, header_bg, footer_bg, button_bg, button_text, border_color,
         font_primary, font_heading, font_size_base, is_active, is_default,
         is_dark_mode, created_at, updated_at)
    SELECT v.name, v.theme_key, v.description, v.primary_color,
           v.color_primary_hover, v.color_primary_dark, v.secondary_color,
           v.color_accent, v.bg_primary, v.bg_secondary, v.bg_tertiary,
           v.primary_text_color, v.secondary_text_color, v.text_muted,
           v.header_bg, v.footer_bg, v.button_bg, v.button_text,
           v.border_color, v.font_primary, v.font_heading, v.font_size_base,
           v.is_active, v.is_default, v.is_dark_mode, SYSDATETIME(), SYSDATETIME()
    FROM (VALUES
        (N'Saffron Light', N'SAFFRON_LIGHT', N'Warm saffron accents on light background',
         N'#f59e0b', N'#fbbf24', N'#d97706', N'#b45309', N'#f97316',
         N'#ffffff', N'#fff7ed', N'#ffedd5', N'#1f2937', N'#4b5563', N'#9ca3af',
         N'#ffffff', N'#1f2937', N'#f59e0b', N'#ffffff', N'#fde68a',
         N'Inter, sans-serif', N'Playfair Display, serif', N'16px', 1, 1, 0),
        (N'Ocean Blue Dark', N'OCEAN_BLUE_DARK', N'Default dark theme with ocean blue accents',
         N'#3b82f6', N'#60a5fa', N'#2563eb', N'#2563eb', N'#3b82f6',
         N'#0a0a0a', N'#111111', N'#1a1a1a', N'#ffffff', N'#9ca3af', N'#6b7280',
         N'#0a0a0a', N'#0a0a0a', N'#3b82f6', N'#ffffff', N'#374151',
         N'Inter, sans-serif', N'Playfair Display, serif', N'16px', 1, 0, 1)
    ) AS v(name, theme_key, description, primary_color, color_primary_hover,
           color_primary_dark, secondary_color, color_accent, bg_primary,
           bg_secondary, bg_tertiary, primary_text_color, secondary_text_color,
           text_muted, header_bg, footer_bg, button_bg, button_text, border_color,
           font_primary, font_heading, font_size_base, is_active, is_default,
           is_dark_mode)
    WHERE NOT EXISTS (
        SELECT 1 FROM t_theme_master t WHERE t.theme_key = v.theme_key
    );

    DECLARE site_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT rest_id, site_key, site_name, template, theme_key, branch_name,
               hero_title, about_text
        FROM (VALUES
            (@rest_a, N'spice-route', N'Spice Route', N'modern',
             N'SAFFRON_LIGHT', N'Spice Route - Andheri',
             N'Authentic North Indian since 2009',
             N'Tandoor, curries and biryanis cooked the slow way.'),
            (@rest_b, N'ocean-grill', N'Ocean Grill', N'classic',
             N'OCEAN_BLUE_DARK', N'Ocean Grill - Panjim',
             N'Fresh Goan catch, grilled to order',
             N'Family-run seafood grill on the Mandovi riverfront.')
        ) AS s(rest_id, site_key, site_name, template, theme_key, branch_name,
               hero_title, about_text);

    OPEN site_cursor;

    FETCH NEXT FROM site_cursor INTO
        @rest_id, @site_key, @site_name, @template, @theme_key,
        @site_branch_name, @hero_title, @about_text;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @site_id = NULL;

        SELECT TOP (1) @site_id = id
        FROM t_site_config
        WHERE site_id = @site_key;

        IF @site_id IS NULL
        BEGIN
            SELECT @theme_id = id
            FROM t_theme_master
            WHERE theme_key = @theme_key;

            SELECT @menu_id = m.menu_id
            FROM t_menu_master m
            JOIN t_branch_master b ON b.branch_id = m.branch_id
            WHERE b.name = @site_branch_name;

            INSERT INTO t_site_config
                (site_id, restaurant_id, site_name, page_slug, template_key,
                 theme_id, menu_id, is_published, created_at, updated_at)
            VALUES
                (@site_key, @rest_id, @site_name, @site_key, @template,
                 @theme_id, @menu_id, 1, SYSDATETIME(), SYSDATETIME());

            SET @site_id = SCOPE_IDENTITY();

            INSERT INTO t_section_master
                (section_key, display_order, is_visible, content, styles,
                 site_config_id, created_at, updated_at)
            VALUES
                (N'NAVIGATION', 1, 1,
                 N'{"brandName":"' + STRING_ESCAPE(@site_name, 'json') +
                 N'","links":["Home","Menu","About","Contact"]}',
                 N'{}', @site_id, SYSDATETIME(), SYSDATETIME()),
                (N'HERO', 2, 1,
                 N'{"title":"' + STRING_ESCAPE(@hero_title, 'json') +
                 N'","ctaPrimary":"View Menu","ctaSecondary":"Book a Table"}',
                 N'{}', @site_id, SYSDATETIME(), SYSDATETIME()),
                (N'ABOUT', 3, 1,
                 N'{"title":"About ' + STRING_ESCAPE(@site_name, 'json') +
                 N'","description":"' + STRING_ESCAPE(@about_text, 'json') + N'"}',
                 N'{}', @site_id, SYSDATETIME(), SYSDATETIME()),
                (N'FOOTER', 4, 1,
                 N'{"copyright":"© ' + STRING_ESCAPE(@site_name, 'json') + N'"}',
                 N'{}', @site_id, SYSDATETIME(), SYSDATETIME());
        END;

        FETCH NEXT FROM site_cursor INTO
            @rest_id, @site_key, @site_name, @template, @theme_key,
            @site_branch_name, @hero_title, @about_text;
    END;

    CLOSE site_cursor;
    DEALLOCATE site_cursor;

    COMMIT TRANSACTION;
    PRINT 'Demo data seeded successfully.';
END TRY
BEGIN CATCH
    IF CURSOR_STATUS('local', 'branch_cursor') >= -1
    BEGIN
        CLOSE branch_cursor;
        DEALLOCATE branch_cursor;
    END;

    IF CURSOR_STATUS('local', 'food_cursor') >= -1
    BEGIN
        CLOSE food_cursor;
        DEALLOCATE food_cursor;
    END;

    IF CURSOR_STATUS('local', 'site_cursor') >= -1
    BEGIN
        CLOSE site_cursor;
        DEALLOCATE site_cursor;
    END;

    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;

-- -------------------------------------------------------------------------
-- Checks
-- -------------------------------------------------------------------------
SELECT r.name AS restaurant,
       b.branch_id,
       b.name AS branch,
       b.menu_id,
       b.branch_upi_id,
       (SELECT COUNT(*) FROM t_table_master t WHERE t.branch_id = b.branch_id) AS tables,
       (SELECT COUNT(*) FROM t_menu_category_rel mc WHERE mc.menu_id = b.menu_id) AS categories,
       (SELECT COUNT(*)
        FROM t_food_master f
        JOIN t_menu_category_rel mc ON mc.category_id = f.category_id
        WHERE mc.menu_id = b.menu_id) AS foods,
       (SELECT COUNT(*) FROM t_order_master o WHERE o.branch_id = b.branch_id) AS orders,
       (SELECT COUNT(*) FROM t_service_request_master s WHERE s.branch_id = b.branch_id) AS service_requests
FROM t_branch_master b
JOIN t_restaurant_master r ON r.rest_id = b.rest_id
WHERE r.name IN (N'Spice Route', N'Ocean Grill')
ORDER BY r.name, b.name;

SELECT r.name AS restaurant,
       p.name AS plan_name,
       s.status,
       CAST(s.end_date AS date) AS ends,
       sc.site_id,
       sc.template_key,
       t.theme_key,
       (SELECT COUNT(*) FROM t_section_master sm WHERE sm.site_config_id = sc.id) AS sections
FROM t_restaurant_master r
LEFT JOIN t_restaurant_subscription_master s
    ON s.restaurant_id = r.rest_id AND s.status = N'ACTIVE'
LEFT JOIN t_subscription_plan_master p ON p.id = s.plan_id
LEFT JOIN t_site_config sc ON sc.restaurant_id = r.rest_id
LEFT JOIN t_theme_master t ON t.id = sc.theme_id
WHERE r.name IN (N'Spice Route', N'Ocean Grill')
ORDER BY r.name;