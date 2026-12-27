# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Restroly (repo name: RestroHub) is a digital menu and restaurant management platform for Indian restaurants: QR menus, menu/category/food management, UPI payment links, auto-generated restaurant websites, an order dashboard, analytics, and JWT + Google OAuth authentication. It is an open-source GSSoC project (MIT license).

It is a two-app monorepo:

- `RestroHub/` — backend: Java 21, Spring Boot, Gradle, PostgreSQL
- `RestroHub-FrontEnd/` — frontend: React 18, Vite, Tailwind CSS, React Router v6, Axios, Context API

Request flow: Browser → React (Vite) → Spring Boot REST API → service layer → PostgreSQL.

For product scope and roadmap see `ReadMe.md`; for contribution rules see `CONTRIBUTING.md`. Do not duplicate them here.

## Branching (important)

- The working branch is **`gssoc_develop`**. Branch from it and open PRs against it, never `main`.
- Branch names: `feature/`, `fix/`, `docs/`, `refactor/`, `test/` + short-description.
- Commits use Conventional Commits: `type(scope): description` (`feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`).

## Commands

### Backend (run from `RestroHub/`)

```bash
chmod +x gradlew            # first time on macOS/Linux
./gradlew clean build       # compile + test
./gradlew bootRun           # start API on :8181
./gradlew test              # tests only
./gradlew test --tests "com.restroly.qrmenu.table.service.TableServiceImplTest"   # single test class
```

- If `gradle/wrapper/gradle-wrapper.jar` is missing: `gradle wrapper --gradle-version 8.7`.
- Local database: PostgreSQL 14+, database named `RestroHub_DB` (case-sensitive, quote it in SQL). Default credentials `postgres`/`postgres`.
- Build output in `build/libs/` (README references a `restroly-0.0.1-SNAPSHOT-plain.war` for Tomcat deployment).

### Frontend (run from `RestroHub-FrontEnd/`)

```bash
npm install
cp .env.example .env        # then edit
npm run dev                 # http://localhost:3000 (Vite picks the next free port if busy)
npm run build               # output in dist/
```

### Docker, formatting, hooks

```bash
docker compose up -d --build            # full stack (repo root); needs .env with JWT_SECRET
./gradlew spotlessCheck                 # Java format check (backend)
./gradlew spotlessApply                 # Java auto-format
npm run lint / npm run lint:fix         # frontend ESLint
npm run format:check / npm run format   # frontend Prettier
git config core.hooksPath .githooks     # enable pre-commit hook (frontend `npm install` does this via `prepare`)
```

`.githooks/pre-commit` blocks staged `.env` files, runs `spotlessCheck` when Java is staged, and `lint-staged` when frontend files are staged. Run `spotlessApply` before committing Java.

`scripts/run_local.sh` / `scripts/run_local.bat` start both apps locally.

Local test data (dev only, never in `db/migration`): start the backend once so the tables exist, then run `psql -U postgres -d RestroHub_DB -f scripts/db/01_seed_users.sql` (one login per role: `superadmin|admin.a|owner.a|manager.a|manageruser.a|staff.a|customer.a|admin.b@restroly.test`, password `Test@1234`) and `scripts/db/02_seed_demo_data.sql` (two tenants: Spice Route with 2 branches on the Pro plan, Ocean Grill with 1 branch on the Free plan). Both scripts are safe to re-run. `scripts/setup_jules.sh` runs both automatically; set `SEED_DEMO_DATA=false` to skip.

### Verify a running backend

- API base: `http://localhost:8181/restroly/api/v1`
- Swagger UI: `http://localhost:8181/restroly/swagger-ui.html`
- Health: `http://localhost:8181/restroly/actuator/health` → `{"status":"UP"}`

## Backend architecture

Package root `com.restroly.qrmenu`, organized **by feature** (`order/`, `menu/`, `food/`, `category/`, `restaurant/`, `branch/`, `table/`, `payment/`, `subscription/`, `auth/`, `user/`, …). Each feature package contains its own layers: `controller/`, `service/` (+ `impl/`), `repository/`, `entity/`, `dto/`, `mapper/`. Put new code in the matching feature package, not a global layer package.

Cross-cutting packages:
- `config/` — `SecurityConfig` (route rules), `CorsConfig`, `OpenApiConfig`, Cloudinary (image upload)
- `security/` — `JwtAuthenticationFilter`, `JwtTokenProvider`, `CustomUserDetailsService`
- `common/` — shared DTOs, enums, utils, `WebSocketConfig`
- `exception/` — custom exceptions and global handler

Configuration: `application.properties` → `application-dev.properties` (default, via `SPRING_PROFILES_ACTIVE`) / `application-prod.properties` / `application-test.properties`. Server port `8181`, context path `/restroly`. `application-dev.properties` hard-codes a local SQL Server datasource; set `SPRING_DATASOURCE_URL` (env var wins) to run on PostgreSQL. The Docker image defaults to `prod` (needs `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CLOUDINARY_*`, and an SSL keystore or `SSL_ENABLED=false`); `docker-compose.yml` passes `dev`.

Schema: Flyway migrations in `src/main/resources/db/migration`. `V1__baseline.sql` is the full schema (nothing is deployed yet, so earlier incremental versions were folded into it; once deployed, never edit it — add `V2__*.sql`). Dev uses `ddl-auto=update`, prod uses `validate` — so any entity change must ship with a matching migration or prod will fail to start. Migrations must not add foreign keys (relations are plain BIGINT columns; tenant integrity is enforced in the application layer). Flyway is off by default (`spring.flyway.enabled=false`); `V2__category_rest_owner.sql` (PostgreSQL syntax) also backfills `t_category_master.rest_id` from existing menus, so an existing PostgreSQL dev DB needs one start with `SPRING_FLYWAY_ENABLED=true`. There is no SQL Server backfill script. Existing dev databases created under the old table names: run `scripts/db/04_rename_tables.sql` (PostgreSQL) or `04_rename_tables.mssql.sql` (SQL Server) once, before starting the backend, so data is kept.

Table naming standard (all new tables MUST follow it; lowercase `snake_case`, `t_` prefix): `t_<entity>_master` for entities and transaction headers (`t_usr_master`, `t_order_master`, `t_support_ticket_master`); `t_<entity1>_<entity2>_rel` for relationship tables (`t_usr_role_restaurant_rel`, `t_menu_category_rel`, `t_plan_feature_rel`); `t_<transaction>_detail` for child rows (`t_order_detail`); `t_<entity>_config` for configuration (`t_site_config`); `t_<entity>_history` for audit/history (`t_audit_history`). A table is a relationship table by purpose, not because it has a foreign key (`t_branch_master` has `rest_id` but stays a master). Primary keys are `<entity>_id` (`user_id`, `rest_id`, `branch_id`); foreign keys reuse the referenced key's name. Use established abbreviations (`usr`, `rest`, `cat`) consistently; avoid SQL reserved words. Legacy primary keys named `id` are kept as they are.

Routes: public endpoints under `/api/v1/**`; owner/admin endpoints under `/secure/api/**`. In `SecurityConfig`, POST/PUT/PATCH/DELETE on `/secure/api/**` require role `ADMIN` or `MANAGER`; everything under `/secure/api/v1/admin/**` requires `SUPER_ADMIN`. The app has exactly four roles (`security/AppRole`): `SUPER_ADMIN` (platform owner), `ADMIN` (restaurant owner), `MANAGER` (limited vs admin), `STAFF` (KDS/order status). Superadmin assigns them per restaurant via `/admin/role-assignments` (UI: `/admin/role-management`).

Authorization: every secured endpoint uses `@PreAuthorize("@access.can('<PERMISSION>') and @access.branch(#branchId)")`. `security/AccessGuard` (bean `access`) does tenant checks (`restaurant`, `branch`, `order`, `menu`, `table`, `upiLink`, `serviceRequest`, `site`, `category`, `food`) and `security/Permission` is the only role → permission map. Don't add `hasRole(...)` lists. Role names may be stored as `ROLE_X` or `X` (`AppRole.authority` normalizes them). Sensitive actions (role changes, plan changes, UPI VPA changes) call `audit/service/AuditLogService.record(...)`. Categories are owned by a restaurant (`t_category_master.rest_id`, V2); foods are scoped through their category, and list endpoints filter with `AccessGuard.restaurantScope()`.

Real-time: STOMP over WebSocket, endpoint `/ws`, broker prefix `/topic`, app prefix `/app` (frontend uses `@stomp/stompjs` + `sockjs-client`, e.g. live order dashboard).

Tests: JUnit 5 under `src/test/java/com/restroly/qrmenu/...`, mostly service-level unit tests. `src/test/resources/application-test.properties` points to H2 but H2 is not a Gradle dependency, so Spring context tests need a real PostgreSQL. Web-layer security tests use `@WebMvcTest` + `@Import({SecurityConfig.class, AccessGuard.class})` (see `OrderControllerTenantIsolationTest`).

Environment variables (never hard-code or commit values): `DB_USERNAME`, `DB_PASSWORD`, `SPRING_DATASOURCE_URL`, `JWT_SECRET` (required in every profile; published example values fail startup), `MAIL_USERNAME`, `MAIL_PASSWORD`, `JWT_EXPIRATION`, `JWT_REFRESH_EXPIRATION`, `GOOGLE_OAUTH_CLIENT_ID`, `CORS_ALLOWED_ORIGINS`.

## Frontend architecture

```
src/
  components/{admin,customer,common}/   # UI by audience
  pages/{admin,customer,public}/
  layouts/{Admin,Customer,Public}Layout.jsx
  routes/index.jsx, ProtectedRoute.jsx   # route table + auth guard
  services/common/api.js                 # Axios instance + interceptors (baseURL = VITE_API_BASE_URL)
  services/common/authStorage.js         # token storage
  services/public/ApiService.js          # per-resource API functions
  context/                               # SiteContext, BranchContext, CustomerOrderContext, ThemeContext, AdminThemeContext
  styles/
```

All HTTP calls go through `services/common/api.js` / `ApiService.js`, never ad-hoc `fetch`/`axios` in components. Shared state lives in the contexts under `context/` (`SiteContext` for site-wide data, `BranchContext` for the selected branch).

## Conventions

**Java**
- `camelCase` methods, `PascalCase` classes, `UPPER_SNAKE_CASE` constants.
- Constructor injection only; no field-level `@Autowired`.
- Javadoc on every public service method.
- Keep controllers thin; use DTOs at the API boundary; validate input.

**React**
- Functional components and hooks only; one component per file, filename equals component name.
- Avoid prop-drilling beyond 2 levels — use `SiteContext`.
- Prefer Tailwind utility classes over custom CSS.
- Mobile-first; check responsive behavior.

## Gotchas

- `VITE_API_BASE_URL` must be `http://localhost:8181/restroly` — **no trailing slash and no `/api/v1`** (wrong value causes 404s).
- `VITE_GOOGLE_CLIENT_ID` (frontend) and `GOOGLE_OAUTH_CLIENT_ID` (backend) must be the **same** Google OAuth client ID; the frontend origin must be in the authorized origins.
- If Vite runs on a port other than 3000 (e.g. 5173), add that origin to `CORS_ALLOWED_ORIGINS`.
- Vite only exposes `VITE_*` variables, and they are baked in at build time.
- Java 21 is required; a lower JDK fails the build.
- The repo has both `ReadMe.md` and a `READMe.md` reference in the tree listing; file names are case-sensitive on Linux/macOS.
- Docs may lag the code (README has some duplicated sections); check the code and Swagger when they disagree.

## Rules for Claude

- Never commit or print secrets, `.env` files, JWT secrets or OAuth credentials; use environment variables and `.env.example`.
- Stay in scope: don't reformat, rename or move unrelated files, and don't add dependencies or frameworks without saying why.
- Don't invent endpoints, env vars or config keys — confirm they exist in the code or Swagger first.
- Compute money/order totals on the server; never trust client-supplied amounts. Use `BigDecimal` for money.
- Before finishing a change, run the relevant build (`./gradlew build` and/or `npm run build`), and update `ReadMe.md`/Swagger if behavior or setup changed.
- Contributors are responsible for AI-generated code: explain assumptions and untested areas in the PR description.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
