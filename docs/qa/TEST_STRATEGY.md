# RestroHub — Comprehensive QA Test Strategy & Architecture

**Document Version:** 1.0.0  
**Target:** RestroHub Full-Stack Platform (Spring Boot 3.2.6 + React 18 / Vite)  
**Author:** Senior QA Automation & Security Test Specialist

---

## 1. Executive Summary & Objectives

The primary objective of this automated testing strategy is to establish verifiable, reproducible quality gates for **RestroHub (Restroly)**. The strategy guarantees data integrity, tenant isolation, strict role-based access control (RBAC), accurate financial calculations (UPI link generation), robust order workflows (Table & Counter QR), resilient external integrations (WhatsApp Cloud API v22.0), and responsive customer dining experiences.

---

## 2. Multi-Tier Testing Architecture

```
+-------------------------------------------------------------------------+
| Level 5: End-to-End Business Workflows (Playwright / API Workflow Sims) |
+-------------------------------------------------------------------------+
| Level 4: Security & RBAC Penetration Tests (Tenant & Role Gates)        |
+-------------------------------------------------------------------------+
| Level 3: Controller & API Layer Tests (MockMvc, Status Codes, Schemas)  |
+-------------------------------------------------------------------------+
| Level 2: Service & Business Logic Tests (JUnit 5, Mockito, AssertJ)     |
+-------------------------------------------------------------------------+
| Level 1: Frontend Component & Form Validation Tests (Vitest, RTL)       |
+-------------------------------------------------------------------------+
```

### 2.1 Backend Testing (Spring Boot / Java 21)
- **Frameworks**: JUnit 5, Mockito, Spring Boot Test, Spring Security Test, MockMvc, AssertJ.
- **Service Layer**: Tests verify concrete business calculations, transaction rollbacks, duplicate prevention, and state transitions. Mocks are used strictly for external downstream services (Meta WhatsApp API, Google OAuth token verification, Cloudinary SDK).
- **Controller Layer**: MockMvc verifies HTTP status codes, deserialization, `@Valid` bean validations, authorization rules (`@PreAuthorize`), and payload redactions for restricted roles.
- **Security & RBAC**: Dedicated verification of all 6 platform roles (`SUPER_ADMIN`, `RESTAURANT_OWNER`, `ADMIN`, `MANAGER`, `MANAGER_USER`, `STAFF`, `CUSTOMER`) across all administrative and operational endpoints.

### 2.2 Frontend Testing (React 18 / Vite)
- **Frameworks**: Vitest, React Testing Library (RTL), `@testing-library/jest-dom`, JSDOM.
- **Scope**:
  - Authentication flows (login, registration form validation, password strength).
  - Admin Dashboard rendering, metrics calculation, and role-based widget visibility.
  - POS Order entry drawer, Kitchen Display System (KDS) order cards, and status update actions.
  - Customer Menu browsing, category filtering, cart drawer additions, and checkout form validation.
  - Dynamic responsive viewports (Desktop 1280px, Tablet 768px, Mobile 375px/320px).

### 2.3 External Integration Strategy
- **WhatsApp Cloud API**: Uses live contract-validated Mock/Stub service testing with realistic Meta Graph API v22.0 responses. Live verification executed with developer token and Phone Number ID `1538792005974357`.
- **UPI Deep Linking**: Validates RFC-compliant parameter encoding (`upi://pay?pa=...&pn=...&am=...&tr=...`) without executing live bank transfers.
- **Google OAuth**: Mocked token verification payloads simulating verified and unverified email profiles.

---

## 3. Test Data Strategy & Deterministic Fixtures

To ensure zero cross-contamination and 100% reproducible tests:
1. **Tenant Alpha ("Spice Route")**:
   - `restaurantId: 1`, Plan: `PRO`.
   - Branch A1 (`branchId: 1`, "Andheri"), Branch A2 (`branchId: 2`, "Bandra").
   - Users: `admin.a@restroly.test`, `owner.a@restroly.test`, `manager.a@restroly.test`, `staff.a@restroly.test`.
2. **Tenant Beta ("Ocean Grill")**:
   - `restaurantId: 2`, Plan: `FREE`.
   - Branch B1 (`branchId: 3`, "Panjim").
   - Users: `admin.b@restroly.test`.
3. **Super Admin**:
   - `superadmin@restroly.test` (Platform governance, plan assignments, subscription catalogs).

---

## 4. Quality Gates & Target Metrics

| Quality Dimension | Target Metric | Tool / Verifier |
|---|---|---|
| Backend Line Coverage | >= 80% on core services | JaCoCo / Gradle |
| Backend Branch Coverage | >= 80% on order & payment logic | JaCoCo / Gradle |
| Tenant Isolation (S1) | 100% Cross-tenant access denied (403/404) | Security Test Matrix |
| RBAC Gating (S1) | 0 Unauthorized privilege escalations | Security Test Matrix |
| Frontend Build & Lint | 0 Errors, 0 Broken Imports | Vite, ESLint |
| Customer Website Responsiveness | 100% Passing at 320px, 375px, 768px, 1280px | Layout checks |
