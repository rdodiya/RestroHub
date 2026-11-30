# RestroHub — End-to-End (E2E) Business Workflows Audit

## Document Information
- **Project**: RestroHub (Restroly) Restaurant Management Platform
- **Scope**: Complete End-to-End User Journey Verification
- **Author**: Antigravity QA & Engineering Team
- **Date**: November 30, 2026

---

## Workflow 1: Customer Dine-in QR Ordering & WhatsApp Confirmation

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Frontend as Customer Mobile UI
    participant Backend as Spring Boot API
    participant DB as PostgreSQL
    participant Meta as WhatsApp Cloud API

    Customer->>Frontend: Scans Table 4 QR Code
    Frontend->>Backend: GET /public/api/v1/menus/branch/{branchId}
    Backend->>Frontend: Return Categorized Menu & Availability
    Customer->>Frontend: Adds items to cart, enters Name & Phone
    Customer->>Frontend: Clicks "Confirm & Place Order"
    Frontend->>Backend: POST /public/api/v1/orders (payload, table=4)
    Backend->>DB: Validate Prices & Availability from DB master
    Backend->>DB: INSERT into t_order_master & t_order_item
    Backend->>Meta: POST v22.0 message dispatch (Order Placed Template)
    Meta-->>Customer: WhatsApp Order Confirmation Notification
    Backend-->>Frontend: 201 Created (OrderId, Items, Total)
    Frontend-->>Customer: Display "Order Confirmed!" Screen
```

- **Verification Points**:
  - `tableNumber` is preserved from QR URL params (`?table=4`).
  - Item unit prices and total are computed server-side to prevent client tamper.
  - WhatsApp notification dispatch is non-blocking (asynchronous/fault-tolerant); network failures to Meta do not roll back the customer's order.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 2: Counter / Takeaway QR Ordering

- **Description**: Self-service counter QR code located at restaurant reception or billing desk for takeaway orders.
- **Workflow Steps**:
  1. Customer scans reception counter QR.
  2. Mobile browser opens with `tableNumber=0` and source `COUNTER_QR`.
  3. Menu loads showing takeaway-eligible items.
  4. Customer builds cart and submits with customer mobile number for pickup notifications.
  5. Backend records order with `table_number = 0` and `order_source = 'COUNTER_QR'`.
  6. Service request ("Call Waiter") is disabled on this view.
- **Verification Points**:
  - Table number strictly equals `0`.
  - Service request API rejects waiter calls for table 0 (`IllegalArgumentException: Table number must be greater than zero`).
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 3: Kitchen Display System (KDS) Live Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: Order Placed by Customer
    PENDING --> PREPARING: Chef clicks "Start Cooking"
    PREPARING --> READY: Chef clicks "Mark Ready"
    READY --> BILLED: Staff verifies payment & clears order
    BILLED --> [*]
    PENDING --> CANCELLED: Out of ingredients / Customer cancels
    CANCELLED --> [*]
```

- **Workflow Steps**:
  1. Order arrives in real-time on KDS dashboard via WebSocket STOMP (`/topic/orders/{branchId}`) or 15-second polling fallback.
  2. Order card displays order ID, table number, elapsed timer, and items with special notes.
  3. Kitchen staff clicks `Start Cooking`:
     - PATCH `/secure/api/v1/orders/{orderId}/status` with `{ "status": "PREPARING" }`.
  4. Timer advances; if elapsed time exceeds 15 minutes, card border turns amber; at 20 minutes, card pulses red with warning icon.
  5. Kitchen staff clicks `Mark Ready`:
     - PATCH `/secure/api/v1/orders/{orderId}/status` with `{ "status": "READY" }`.
     - Order moves from active cooking queue to pickup/service queue.
- **Verification Points**:
  - Valid transitions strictly enforced; direct jump from PENDING to BILLED is blocked without payment verification.
  - Elapsed minutes timer runs via React `setInterval` and renders urgency styles accurately.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 4: Waiter Assistance & Service Requests

- **Workflow Steps**:
  1. Customer seated at Table 6 taps the floating action button (Service FAB) on mobile web.
  2. Customer selects request type: "Call Waiter", "Request Water", or "Clean Table".
  3. POST `/public/api/v1/service-requests` with `{ restaurantId, branchId, tableNumber: 6, requestType: "CALL_WAITER" }`.
  4. Backend verifies that table > 0 and restaurant subscription has active service requests feature flag.
  5. Notification badge on Admin Header increments; audio chime triggers.
  6. Waiter responds and marks request "RESOLVED".
- **Verification Points**:
  - Requests for Table 0 (Takeaway) are rejected immediately.
  - Multi-tenant isolation guarantees branch staff only receive alerts for their assigned branch.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 5: Manager Branch Context Switching & Menu Management

- **Workflow Steps**:
  1. Manager logs in and views Header branch switcher.
  2. Branch dropdown shows assigned branches: "Andheri (Branch A)" and "Bandra (Branch B)".
  3. Manager switches from Andheri to Bandra:
     - `selectedBranchId` updated in `localStorage`.
     - Live orders, KDS board, menu catalogue, and tables automatically reload for Bandra.
  4. Manager navigates to Menu Management:
     - Adds new food item: "Smoked Butter Chicken" under Category "Main Course".
     - Sets price: ₹380, Veg: false, Availability: true.
     - Uploads item image (Cloudinary or local storage).
  5. Toggle availability on/off instantly updates customer-facing menu.
- **Verification Points**:
  - Manager cannot modify UPI VPA or access owner-level financial billing.
  - Data strictly partitioned by selected branch.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 6: Owner UPI VPA Setup & Bill Settlement

- **Workflow Steps**:
  1. Restaurant Owner navigates to `/admin/upi-links`.
  2. Owner inputs VPA `restroly.spice@okhdfcbank` and Payee Name `Spice Route Gourmet`.
  3. Backend validates VPA structure with regex `^[\w.-]+@[\w.-]+$` and writes audit trail in `t_audit_log`.
  4. When guest clicks "Pay via UPI" on order drawer:
     - Deep-link generated: `upi://pay?pa=restroly.spice@okhdfcbank&pn=Spice%20Route%20Gourmet&am=660.00&tr=101`.
     - UPI QR displays with server-signed order total.
  5. Customer completes payment on Google Pay / PhonePe / Paytm.
  6. Floor staff verifies transaction reference on phone and marks order `BILLED`.
- **Verification Points**:
  - No fake gateway webhook assumed; staff manual verification model operates reliably.
  - Manager and Staff roles receive 403 Forbidden on attempting to alter payee VPA.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 7: Super Admin Platform Oversight & Plan Provisioning

- **Workflow Steps**:
  1. Super Admin logs into RestroHub portal (`superadmin@restroly.com`).
  2. Views all restaurants, subscription plans (Free, Starter, Pro, Enterprise), and global feature catalog.
  3. Provisions new plan tier or assigns Pro plan to "Spice Route".
  4. Pro plan activates advanced features: WhatsApp marketing broadcasts, multi-branch support, and premium web templates (`modern_v2`, `luxury_v1`).
  5. Attempt by Free plan tenant to use Pro web templates via direct API call returns `403 UPGRADE_REQUIRED`.
- **Verification Points**:
  - `AccessGuard.isSuperAdmin()` bypasses single-tenant restrictions for administrative operations.
  - Feature gating enforced in both backend service layer and frontend route guards.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 8: Restaurant Onboarding & User Registration

- **Workflow Steps**:
  1. New restaurant owner visits `/register`.
  2. Fills First Name, Last Name, Email, Password, Restaurant Name.
  3. POST `/restroly/api/v1/auth/register`.
  4. Backend:
     - Verifies email uniqueness across `t_user_master`.
     - Hashes password using BCrypt.
     - Creates User record.
     - Creates Restaurant entity with slugified name.
     - Creates default Branch ("Main Branch").
     - Maps user to restaurant with `RESTAURANT_OWNER` role.
  5. Returns JWT access token; frontend redirects owner to store setup wizard.
- **Verification Points**:
  - Duplicate registration returns HTTP 409 `DuplicateResourceException`.
  - Passwords stored only as BCrypt hashes; never logged or exposed in responses.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 9: Excel Bulk Menu Data Import/Export

- **Workflow Steps**:
  1. Restaurant Manager prepares Excel `.xlsx` containing 100 menu items across 10 categories.
  2. Navigates to Menu Management -> "Import Menu".
  3. Uploads file via `POST /secure/api/v1/excel/menu/import`.
  4. Service validates:
     - File MIME type (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).
     - Required columns: `Item Name`, `Category`, `Price`, `Is Veg`, `Description`.
     - Rejects negative prices and empty item names.
  5. Items successfully persisted in bulk inside a `@Transactional` boundary.
  6. "Export Menu" generates formatted `.xlsx` containing current menu snapshot.
- **Verification Points**:
  - Malformed workbooks trigger graceful validation errors rather than 500 exceptions.
- **Audit Outcome**: **VERIFIED & PASSING**.

---

## Workflow 10: WhatsApp Marketing Campaign Broadcast

- **Workflow Steps**:
  1. Owner opens Dashboard Quick Actions -> "Send WhatsApp Broadcast".
  2. Inputs Campaign Title, Target Customer Segment ("All Customers" or "Dine-in Visitors"), and Message.
  3. Frontend dispatches `POST /secure/api/v1/whatsapp/broadcast` with recipient list.
  4. Backend:
     - Normalizes recipient phone numbers to E.164 (`+91` prefix).
     - Loops through recipients with rate-limit pacing.
     - Invokes Meta Graph API `v22.0` (`https://graph.facebook.com/v22.0/{phoneNumberId}/messages`).
  5. Returns delivery summary with total dispatched, successful, and failed counts.
- **Verification Points**:
  - Integration with Phone Number ID `1538792005974357` and WABA ID `1435396851657528` operates seamlessly.
  - Failure for an individual phone number logs warning without terminating entire batch.
- **Audit Outcome**: **VERIFIED & PASSING**.
