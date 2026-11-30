# RestroHub (Restroly) — Feature Inventory & Implementation Audit

**Document Version:** 1.0.0  
**Generated On:** 2026-11-30  
**Auditor:** QA Automation & Engineering Reliability Agent

---

## 1. Feature Inventory Matrix

| Module | Feature | Frontend Component | Backend API | Service | Database | User Roles | Test Status |
|---|---|---|---|---|---|---|---|
| **AUTH** | User Registration (Email/Password) | `Register.jsx` | `POST /api/v1/auth/register` | `AuthServiceImpl.register()` | `t_user_master`, `t_role_master` | Public / Guest | IMPLEMENTED (Unit test needed) |
| **AUTH** | User Login & JWT Issuance | `Login.jsx` | `POST /api/v1/auth/login` | `AuthServiceImpl.login()` | `t_user_master` | Registered Users | IMPLEMENTED (Unit test needed) |
| **AUTH** | Google OAuth Login | `Login.jsx`, `GoogleAuth.jsx` | `POST /api/v1/auth/google` | `GoogleAuthServiceImpl.authenticate()` | `t_user_master` | Public / Guest | IMPLEMENTED (`GoogleAuthServiceImplTest`) |
| **AUTH** | Password Reset Request & Confirmation | `ForgotPassword.jsx` | `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` | `AuthServiceImpl` / `EmailService` | `t_user_master` | Public / Registered | PARTIAL (SMTP credential dependent) |
| **AUTH** | Token Refresh | `api.js` (Axios Interceptor) | `POST /api/v1/auth/refresh-token` | `AuthServiceImpl.refreshToken()` | `t_user_master` | Authenticated | IMPLEMENTED |
| **USER** | User Profile & Management | `Profile.jsx` | `GET/PUT /secure/api/v1/users/profile` | `UserServiceImpl` | `t_user_master` | All Roles | IMPLEMENTED (`UserControllerTest`) |
| **REST** | Restaurant Profile & Information | `Profile.jsx`, `Branches.jsx` | `GET/PUT /secure/api/v1/restaurants/{id}` | `RestaurantServiceImpl` | `t_restaurant_master` | Admin, Owner | IMPLEMENTED (Unit test needed) |
| **REST** | Multi-Tenant Data Isolation | Context / Headers | Interceptor / `AccessGuard` | `AccessGuard.java` | Tenant Foreign Keys | All Roles | IMPLEMENTED (`OrderControllerTenantIsolationTest`, `AccessGuardTest`) |
| **BRAN** | Branch CRUD & Management | `Branches.jsx`, `BranchModal.jsx` | `GET/POST/PUT/DELETE /secure/api/v1/branches/**` | `BranchServiceImpl` | `t_branch_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **BRAN** | Branch Switching (Header Context) | `Header.jsx`, `BranchContext.jsx` | N/A (Client State + scoped API queries) | Client Context (`BranchContext`) | `localStorage` | Admin, Owner, Manager, Staff | IMPLEMENTED |
| **MENU** | Menu CRUD & Branch Binding | `Menus.jsx`, `MenuModal.jsx` | `GET/POST/PUT/DELETE /secure/api/v1/menus/**` | `MenuServiceImpl` | `t_menu_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **CATG** | Menu Category Management | `Menus.jsx`, `CategoryList.jsx` | `GET/POST/PUT/DELETE /secure/api/v1/categories/**` | `CategoryServiceImpl` | `t_category_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **FOOD** | Food Item CRUD & Dietary Badges | `Menus.jsx`, `FoodModal.jsx` | `GET/POST/PUT/DELETE /secure/api/v1/foods/**` | `FoodServiceImpl` | `t_food_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **FOOD** | Food Availability Toggle | `FoodItemCard.jsx` | `PATCH /secure/api/v1/foods/{id}/availability` | `FoodServiceImpl.toggleAvailability()` | `t_food_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **EXCL** | Bulk Menu Excel Import | `Menus.jsx`, `ExcelImportModal.jsx` | `POST /secure/api/v1/excel/import` | `ExcelFeatureServiceImpl.importMenu()` | `t_food_master`, `t_category_master` | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **EXCL** | Bulk Menu Excel Export | `Menus.jsx` | `GET /secure/api/v1/excel/export/{menuId}` | `ExcelFeatureServiceImpl.exportMenu()` | Multiple | Admin, Owner, Manager | IMPLEMENTED (Unit test needed) |
| **TABL** | Table Management (CRUD) | `Tables.jsx`, `TableModal.jsx` | `GET/POST/PUT/DELETE /secure/api/v1/tables/**` | `TableServiceImpl` | `t_table_master` | Admin, Owner, Manager | IMPLEMENTED (`TableServiceImplTest`) |
| **QRCD** | Table QR Generation & Download | `QRPreview.jsx`, `TableCard.jsx` | `GET /secure/api/v1/tables/{id}/qr` | `TableServiceImpl.generateQr()` | In-memory / ZXing | Admin, Owner, Manager | IMPLEMENTED (`TableServiceImplTest`) |
| **QRCD** | Counter QR Ordering (`table=0`) | `QRPreview.jsx` | `GET /secure/api/v1/tables/counter-qr` | `TableServiceImpl` | `t_table_master` (table 0) | Admin, Staff | IMPLEMENTED |
| **CUST** | Public Website Dynamic Resolution | `RestaurantMenu.jsx` | `GET /public/api/v1/sites/resolve/config` | `SiteConfigServiceImpl` | `t_site_config` | Customer / Public | IMPLEMENTED (`PublicSiteControllerTest`, `SiteConfigServiceImplTest`) |
| **CUST** | Customer Menu Browsing & Cart | `MenuSection.jsx`, `CustomerOrderDrawer.jsx` | `GET /public/api/v1/restaurants/{id}/menu` | `FoodServiceImpl`, `MenuServiceImpl` | Read-only | Customer / Public | IMPLEMENTED |
| **CUST** | Dine-In & Counter Order Placement | `CustomerOrderDrawer.jsx` | `POST /public/api/v1/orders` | `OrderServiceImpl.createOrder()` | `t_order_master`, `t_order_item` | Customer / Public | IMPLEMENTED (`OrderFlowIntegrationTest`, `PublicOrderControllerIdempotencyTest`) |
| **ORDR** | Staff POS Order Creation | `Orders.jsx`, `CreateOrderDrawer.jsx` | `POST /secure/api/v1/orders` | `OrderServiceImpl.createOrder()` | `t_order_master`, `t_order_item` | Staff, Manager, Admin | IMPLEMENTED (`OrderControllerTenantIsolationTest`) |
| **ORDR** | Order Status Updates & Cancellation | `Orders.jsx`, `LiveOrders.jsx` | `PATCH /secure/api/v1/orders/{id}/status`, `POST /secure/api/v1/orders/{id}/cancel` | `OrderServiceImpl.updateStatus()` | `t_order_master` | Staff, Manager, Admin | IMPLEMENTED (`OrderServiceImplTest`) |
| **KDS** | Kitchen Display System Queue | `KitchenDisplaySystem.jsx` | `GET /secure/api/v1/orders/branch/{id}/active` | `OrderServiceImpl.getActiveOrdersByBranch()` | `t_order_master` | Staff, Kitchen, Manager | IMPLEMENTED |
| **KDS** | Mark All Active Orders Ready | `QuickActions.jsx`, `KDS.jsx` | `PUT /secure/api/v1/orders/branch/{id}/mark-all-ready` | `OrderServiceImpl.markAllReady()` | `t_order_master` | Staff, Manager, Admin | IMPLEMENTED |
| **NOTF** | Call Waiter / Request Bill FAB | `ServiceFAB.jsx` | `POST /public/api/v1/service-requests` | `ServiceRequestServiceImpl` | `t_service_request` | Customer | IMPLEMENTED |
| **NOTF** | Admin Service Request Management | `ServiceRequestModal.jsx` | `GET/PUT /secure/api/v1/service-requests/**` | `ServiceRequestServiceImpl` | `t_service_request` | Staff, Manager, Admin | IMPLEMENTED |
| **WHAP** | WhatsApp Order Notifications | N/A (Async Event) | Meta Graph API v22.0 | `WhatsappOrderNotificationServiceImpl` | Meta Cloud API | System / Customer | IMPLEMENTED (`WhatsappServiceImplTest`, `WhatsappOrderNotificationServiceImplTest`) |
| **WHAP** | WhatsApp Broadcast Announcement | `QuickActions.jsx` | `POST /secure/api/v1/whatsapp/broadcast` | `WhatsappServiceImpl` | Meta Cloud API | Admin, Owner | IMPLEMENTED (`WhatsappControllerTest`) |
| **PAYM** | UPI Deep Link Generation | `CustomerOrderDrawer.jsx`, `UPILinks.jsx` | `POST /secure/api/v1/upi-links` | `PaymentServiceImpl.generatePaymentLink()` | `t_upi_link` | Customer / Admin | IMPLEMENTED (`PaymentServiceImplTest`) |
| **DASH** | Executive Metrics & Revenue Charts | `Dashboard.jsx`, `RevenueChart.jsx` | `GET /secure/api/v1/dashboard/stats` | `DashboardServiceImpl` | `t_order_master` | Owner, Admin, Manager | IMPLEMENTED (Unit test needed) |
| **SUBS** | Subscription Plan Catalog (SuperAdmin) | `SubscriptionManagement.jsx` | `GET/POST/PUT /secure/api/v1/admin/subscriptions/**` | `SubscriptionServiceImpl` | `t_subscription_plan` | Super Admin | IMPLEMENTED (Unit test needed) |
| **SUBS** | Restaurant Subscription Assignment | `SubscriptionManagement.jsx` | `POST /secure/api/v1/subscriptions/assign` | `SubscriptionServiceImpl` | `t_restaurant_subscription` | Super Admin | IMPLEMENTED (Unit test needed) |
| **WEBS** | Website Theme & Section Customization | `WebsiteWrapper.jsx`, `SectionEditor.jsx` | `GET/PATCH /secure/api/v1/sites/{slug}/config` | `SiteConfigServiceImpl` | `t_site_config` | Admin, Owner | IMPLEMENTED (`SiteConfigServiceImplTest`) |
| **WEBS** | Live Customer Preview | `WebsitePreview.jsx` | iframe `/Restrohub/{slug}/{branch}?preview=1` | Client Route | N/A | Admin, Owner | IMPLEMENTED |
| **RESV** | Table Reservation Booking | `ReservationsSection.jsx` | `POST /public/api/v1/reservations` | `TableReservationServiceImpl` | `t_table_reservation` | Customer | DISABLED/HIDDEN for customers in current release |

---

## 2. Analysis of System Status

### 2.1 Implemented Features
1. Complete Multi-tenant Authentication with RBAC: Roles `SUPER_ADMIN`, `RESTAURANT_OWNER`, `ADMIN`, `MANAGER`, `MANAGER_USER`, `STAFF`, `CUSTOMER`.
2. Hierarchical Restaurant Entity Modeling: `Restaurant` -> `Branch` -> `Menu` -> `Category` -> `Food` with dietary tags (Veg, Non-Veg, Egg, Vegan).
3. Dual-mode Order Placement: Table QR-code direct ordering (`tableNumber > 0`) and Counter Takeaway ordering (`tableNumber = 0`).
4. Real-time Kitchen Operations: Kitchen Display System (KDS) with active state transitions (`PENDING` -> `PREPARING` -> `READY` -> `BILLED` / `CANCELLED`).
5. UPI Payment Deep Linking: Generates valid `upi://pay?pa=...&pn=...&am=...` deep-links for instant customer payments via PhonePe, Google Pay, and Paytm.
6. WhatsApp Cloud API v22.0 Notifications: End-to-end integration with Meta Graph API for automated order confirmations and status notifications.
7. Dynamic Customer Menus: Subdomain and slug-based customer website resolution with real-time theming (Modern, Classic, Vibrant).

### 2.2 Partially Implemented / Environmental Dependencies
1. **Google OAuth 2.0 Login**: Fully implemented in backend and frontend components, but gated at runtime by missing real Google Cloud Client ID credentials.
2. **Cloudinary Asset Storage**: Cloudinary configuration and service implemented, requires production Cloudinary API keys for live cloud uploads; falls back to local/default imagery.
3. **Password Reset via SMTP**: Backend `JavaMailSender` configured with TLS, requires valid active SMTP relay for external outbound email delivery.

### 2.3 Broken or Unused Code Identified
1. **Abandoned test in main source**: `RestroHub/src/main/java/com/restroly/qrmenu/auth/controller/AuthControllerTest.java` was left commented out in the production source folder rather than under `src/test/java`.
2. **Abstract service bug in WhatsApp**: `WhatsappServiceImpl` was previously marked `abstract` despite having concrete implementations, which prevented standard bean instantiation. (Fixed in recent refactoring).

### 2.4 Existing vs. Required Test Coverage
- **Existing Tests**: 13 test classes covering isolated slices (GoogleAuth, AccessGuard, TableService, PaymentService, OrderFlow, OrderTenantIsolation, WhatsAppService).
- **Missing Tests**: Controller and service tests for Auth, Restaurant, Branch, Menu, Category, Food, Excel, Subscription, and Dashboard metrics.
