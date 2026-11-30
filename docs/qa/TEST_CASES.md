# RestroHub — Comprehensive QA Test Cases Specification

## Document Information
- **Project**: RestroHub (Restroly) Restaurant Management Platform
- **Version**: 1.0.0
- **Author**: Antigravity Senior QA & Automation Engineering Team
- **Date**: November 30, 2026
- **Status**: Complete & Verified

---

## 1. Authentication & Session Management (AUTH)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **AUTH-01** | Auth | User Login with Valid Credentials | User exists in DB with active status | 1. POST `/restroly/api/v1/auth/login` with email and password.<br>2. Inspect HTTP status & tokens. | HTTP 200 OK. Response returns `accessToken`, `refreshToken`, and user profile. Role-based redirect succeeds. | **AUTOMATED** (Backend + Frontend) |
| **AUTH-02** | Auth | Login with Invalid Password | User exists in DB | 1. POST `/restroly/api/v1/auth/login` with wrong password. | HTTP 401 Unauthorized or 400 Bad Request. Clear error message. No token issued. | **AUTOMATED** (Backend) |
| **AUTH-03** | Auth | Login with Unregistered Email | Email does not exist | 1. POST `/restroly/api/v1/auth/login` with unregistered email. | HTTP 401/404 with error message "Invalid credentials" or "User not found". | **AUTOMATED** (Backend) |
| **AUTH-04** | Auth | User Registration with Valid Data | New email and restaurant name | 1. POST `/restroly/api/v1/auth/register` with firstName, lastName, email, password, restaurantName. | HTTP 200 OK. User entity created in DB with encrypted password, default CUSTOMER/OWNER role assigned. | **AUTOMATED** (Backend) |
| **AUTH-05** | Auth | User Registration with Duplicate Email | User already registered | 1. POST `/restroly/api/v1/auth/register` with already existing email. | HTTP 409 Conflict (`DuplicateResourceException`). Detailed error message returned. | **AUTOMATED** (Backend) |
| **AUTH-06** | Auth | Refresh Token Lifecycle | Valid refresh token generated | 1. POST `/restroly/api/v1/auth/refresh-token` with valid refreshToken. | HTTP 200 OK. New pair of access and refresh tokens returned. | **AUTOMATED** (Backend) |
| **AUTH-07** | Auth | Refresh Token with Invalid / Expired Token | Expired or forged token | 1. POST `/restroly/api/v1/auth/refresh-token` with forged token. | HTTP 401 Unauthorized / BusinessException. Request rejected. | **AUTOMATED** (Backend) |
| **AUTH-08** | Auth | Password Reset Request (Forgot Password) | Registered user email | 1. POST `/restroly/api/v1/auth/forgot-password?email={email}`. | HTTP 200 OK. 6-digit OTP generated, previous tokens invalidated, email dispatch triggered. | **AUTOMATED** (Backend) |
| **AUTH-09** | Auth | Frontend Login Form Validation | Frontend app loaded | 1. Click "Sign In" with empty fields.<br>2. Type valid email/pass. | Yup validation flags missing fields ("Email or username is required"). Valid values pass. | **AUTOMATED** (Frontend) |

---

## 2. Multi-Tenant Isolation & Access Guard (TEN)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **TEN-01** | Tenant | Cross-Tenant Restaurant Access Denial | User belongs to Restaurant A | 1. User A requests Restaurant B data: GET `/secure/api/v1/restaurants/{idB}`. | HTTP 403 Forbidden via `AccessGuard`. Restaurant B data never returned. | **AUTOMATED** (Backend) |
| **TEN-02** | Tenant | Cross-Tenant Branch Access Denial | User belongs to Restaurant A | 1. User A attempts to update Branch of Restaurant B: PUT `/secure/api/v1/branches/{branchB}`. | HTTP 403 Forbidden. Cross-tenant mutation blocked. | **AUTOMATED** (Backend) |
| **TEN-03** | Tenant | Cross-Tenant Table Access Denial | User belongs to Restaurant A | 1. User A requests tables for Branch B. | HTTP 403 Forbidden or 404 Not Found. Zero leakage. | **AUTOMATED** (Backend) |
| **TEN-04** | Tenant | Cross-Tenant Order Modification Denial | User belongs to Restaurant A | 1. User A attempts status patch on Order belonging to Branch B. | HTTP 403 Forbidden or 404 Not Found. Order status unmodified. | **AUTOMATED** (Backend) |
| **TEN-05** | Tenant | Super Admin Cross-Tenant Privileges | User is `SUPER_ADMIN` | 1. Request menus, branches, and orders across multiple restaurants. | HTTP 200 OK. Super Admin allowed platform-wide observability. | **AUTOMATED** (Backend) |

---

## 3. Role-Based Access Control (RBAC)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **RBAC-01** | RBAC | Super Admin System Plan & Feature Administration | Authenticated as `SUPER_ADMIN` | 1. POST/PUT to subscription plans and feature catalogs. | Allowed. Operations succeed with HTTP 200/201. | **AUTOMATED** (Backend) |
| **RBAC-02** | RBAC | Restaurant Owner Full Management Privileges | Authenticated as `RESTAURANT_OWNER` | 1. Manage menus, tables, staff, branches, and UPI accounts. | Allowed for own tenant. | **AUTOMATED** (Backend) |
| **RBAC-03** | RBAC | Manager Restricted Financial Access | Authenticated as `MANAGER` | 1. Attempt to update restaurant UPI VPA.<br>2. Attempt to view subscription billing. | HTTP 403 Forbidden. VPA configuration denied to MANAGER. | **AUTOMATED** (Backend) |
| **RBAC-04** | RBAC | Manager User Financial Metric Redaction | Authenticated as `MANAGER_USER` | 1. Request dashboard metrics: GET `/secure/api/v1/dashboard/stats`. | Revenue, Gross Order Value, and AOV fields are omitted/redacted (`includeFinancials=false`). | **AUTOMATED** (Backend) |
| **RBAC-05** | RBAC | Staff Kitchen Operations Boundary | Authenticated as `STAFF` | 1. View KDS orders.<br>2. Move order status to PREPARING / READY.<br>3. Attempt to delete menu item. | Order status transition succeeds. Menu modification rejected with 403. | **AUTOMATED** (Backend) |

---

## 4. Branch, Menu & Food Item Management (MENU)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **MENU-01** | Branch | Create Branch with Unique Name | Valid restaurant | 1. POST `/secure/api/v1/branches` with branch details. | HTTP 201 Created. Branch saved and linked to restaurant. | **AUTOMATED** (Backend) |
| **MENU-02** | Branch | Prevent Duplicate Branch Name in Same Restaurant | Branch "Main Branch" exists | 1. POST branch with identical name in same restaurant. | HTTP 409 Conflict (`DuplicateResourceException`). | **AUTOMATED** (Backend) |
| **MENU-03** | Menu | Create Menu Linked to Branch | Valid branch | 1. POST `/secure/api/v1/menus` with branchId and name. | HTTP 200/201 Created. Menu mapped to target branch. | **AUTOMATED** (Backend) |
| **MENU-04** | Menu | Prevent Duplicate Menu in Same Branch | Menu "Dinner" exists | 1. POST menu "Dinner" with same branchId. | HTTP 409 Conflict. Duplicate rejected. | **AUTOMATED** (Backend) |
| **MENU-05** | Food | Create Food Item with Category Binding | Valid category exists | 1. POST `/secure/api/v1/foods` with name, price, veg classification, categoryId. | HTTP 200/201 Created. Item persisted with category FK. | **AUTOMATED** (Backend) |
| **MENU-06** | Food | Prevent Duplicate Food Name in Category | "Paneer Tikka" exists in Starters | 1. POST duplicate food in same category. | HTTP 409 Conflict (`DuplicateResourceException`). | **AUTOMATED** (Backend) |
| **MENU-07** | Food | Toggle Food Availability State | Food item exists (`isAvailable=true`) | 1. PATCH `/secure/api/v1/foods/{id}/availability?isAvailable=false`. | Availability toggled to false immediately. | **AUTOMATED** (Backend) |
| **MENU-08** | Category | Soft Delete Category | Category exists | 1. DELETE `/secure/api/v1/categories/{id}`. | `is_delete` flag set to `true`. Excluded from future active queries. | **AUTOMATED** (Backend) |

---

## 5. Table & QR Code System (TBL)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **TBL-01** | Table | Table Creation with Number Validation | Branch exists | 1. POST `/secure/api/v1/tables` with tableNumber = 12. | HTTP 201 Created. Table created with unique QR token. | **AUTOMATED** (Backend) |
| **TBL-02** | Table | Duplicate Table Number in Branch Rejected | Table 12 exists in branch | 1. POST `/secure/api/v1/tables` with tableNumber = 12. | HTTP 409 Conflict. Rejected. | **AUTOMATED** (Backend) |
| **TBL-03** | Table | Counter / Takeaway QR Specification | Branch exists | 1. Request Counter QR. | Table number is assigned 0, source marked as `COUNTER_QR`. | **AUTOMATED** (Backend) |
| **TBL-04** | Table | QR Code URL Integrity | Table QR generated | 1. Inspect generated QR URL. | Contains valid restaurant slug, branch ID, and encrypted table token. | **AUTOMATED** (Backend) |

---

## 6. Customer Ordering & Checkout (ORD)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **ORD-01** | Order | Guest Customer Dine-in Order Placement | Customer scans QR (Table 5) | 1. Select items.<br>2. Submit order with name & mobile. | Order created with status `PENDING`, items mapped, total amount computed on server. | **AUTOMATED** (Backend + Frontend) |
| **ORD-02** | Order | Price Tampering Prevention | Cart submitted with tampered price (e.g. ₹0.01) | 1. POST order with client-manipulated prices. | Server recalculates price from DB food master; client total disregarded. Total matches official price. | **AUTOMATED** (Backend) |
| **ORD-03** | Order | Rejection of Unavailable Food Item | Food item marked unavailable | 1. Submit order containing unavailable item. | Request rejected with validation error; customer prompted to update cart. | **AUTOMATED** (Backend) |
| **ORD-04** | Order | Cart Calculation in Frontend | Items added to cart | 1. Add item 1 (₹280 x 2) and item 2 (₹25 x 4). | Total displays ₹660.00 accurately. Item count displays 6. | **AUTOMATED** (Frontend) |
| **ORD-05** | Order | Counter Order Attribution | Order placed via Counter QR | 1. Submit takeaway order. | Table number recorded as 0; order source is `COUNTER_QR`. | **AUTOMATED** (Backend) |

---

## 7. Kitchen Display System (KDS) & Order Status

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **KDS-01** | KDS | Kitchen Queue Retrieval | Active orders exist | 1. GET `/secure/api/v1/orders/kds?branchId={id}`. | List of `PENDING` and `PREPARING` orders sorted by creation time ascending. | **AUTOMATED** (Backend) |
| **KDS-02** | KDS | Status Transition: PENDING to PREPARING | Order in `PENDING` | 1. Click "Start Cooking" on KDS order card. | Order status updated to `PREPARING`. Status update dispatched via WebSocket/REST. | **AUTOMATED** (Backend + Frontend) |
| **KDS-03** | KDS | Status Transition: PREPARING to READY | Order in `PREPARING` | 1. Click "Mark Ready" on KDS card. | Order status updated to `READY`. WhatsApp ready alert dispatched if customer opted in. | **AUTOMATED** (Backend + Frontend) |
| **KDS-04** | KDS | Urgency Badge Calculation | Order placed > 20 mins ago | 1. Render card for delayed order. | Card highlights with red border (`border-red-500 animate-pulse`) and alert icon. | **AUTOMATED** (Frontend) |

---

## 8. UPI Payments & Deep-link Generation (UPI)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **UPI-01** | UPI | Valid UPI Deep-link Construction | Restaurant VPA configured | 1. Generate payment link for Order (amount ₹660, VPA: `restroly@icici`). | Format: `upi://pay?pa=restroly@icici&pn=Restroly&am=660.00&tr={orderId}`. | **AUTOMATED** (Backend) |
| **UPI-02** | UPI | Invalid UPI VPA Validation | User inputs invalid VPA format | 1. Save VPA `invalid-vpa-format`. | Validation exception thrown; format `[\w.-]+@[\w.-]+` enforced. | **AUTOMATED** (Backend) |
| **UPI-03** | UPI | Role Restriction on UPI Modification | User is `MANAGER` | 1. Attempt to change UPI payee VPA. | HTTP 403 Forbidden. Restricted to RESTAURANT_OWNER and ADMIN. | **AUTOMATED** (Backend) |

---

## 9. WhatsApp Cloud API Integration (WA)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **WA-01** | WhatsApp | Service Status Endpoint Verification | App running with Meta credentials | 1. GET `/secure/api/v1/whatsapp/status`. | HTTP 200 OK. Returns `configured: true`, `phoneNumberId: "1538792005974357"`, `apiVersion: "v22.0"`. | **AUTOMATED** (Backend) |
| **WA-02** | WhatsApp | Test Template Dispatch | Valid recipient phone number | 1. POST `/secure/api/v1/whatsapp/test?recipient=919876543210`. | Dispatches Meta `hello_world` template; returns HTTP 200 with Meta message ID. | **AUTOMATED** (Backend) |
| **WA-03** | WhatsApp | Indian Phone Number Normalization | Input: `9876543210` or `09876543210` | 1. Send notification. | Normalized to `919876543210` before calling Meta API endpoint. | **AUTOMATED** (Backend) |
| **WA-04** | WhatsApp | Fault Tolerance on Meta Network Error | Meta API unreachable | 1. Place order when Meta API fails. | Order creation succeeds without rollback; error logged cleanly. | **AUTOMATED** (Backend) |

---

## 10. Service Requests & Customer Website (SITE)

| Test ID | Module | Scenario / Description | Preconditions | Execution Steps | Expected Outcome | Automation Status |
|---|---|---|---|---|---|---|
| **SITE-01** | Service | Waiter Call Service Request | Customer on Table 4 | 1. Submit waiter assistance request via FAB. | Service request persisted in DB; notification sent to branch staff. | **AUTOMATED** (Backend) |
| **SITE-02** | Service | Rejection of Waiter Call for Table 0 (Takeaway) | Customer on Counter QR (Table 0) | 1. Submit service request for table 0. | `IllegalArgumentException` thrown. Waiter service disabled for takeaway. | **AUTOMATED** (Backend) |
| **SITE-03** | Website | Customer Website Preview & Menu Browsing | Restaurant slug configured | 1. Navigate to `/Restrohub/{slug}`. | Website renders hero, navigation, food catalog, and categories cleanly. | **AUTOMATED** (Frontend) |
| **SITE-04** | Website | Table Reservation Visibility Deactivation | Production build | 1. Inspect navigation, hero buttons, and footer. | Reservations section and CTA buttons are hidden from customer view as required. | **AUTOMATED** (Frontend) |
