# Implicit state machines in Restroly

> Read from branch `feature/track-a-playwright-ui` (checkout `D:/projects/Restroly/.worktrees/track-a-ui`). Read-only analysis; nothing was run, built or tested. graphify was not used.

Path prefixes:
- `BE` = `RestroHub/src/main/java/com/restroly/qrmenu`
- `FE` = `RestroHub-FrontEnd/src`
- `DB` = `RestroHub/src/main/resources/db/migration/V1__baseline.sql`

Everything below was read in source, except items marked UNCONFIRMED.

## Ranking

| # | Machine | Severity |
|---|---|---|
| 1 | Order status | HIGH |
| 2 | Order payment status, the dead `PaymentVerification` machine, and the UPI payment link | HIGH |
| 3 | Password-reset OTP (verify / attempt counter) | HIGH |
| 4 | Subscription lifecycle | HIGH |
| 5 | Auth/token lifecycle (backend and frontend) | MEDIUM-HIGH |
| 6 | Registration (sign-up approval) | MEDIUM |
| 7 | Service request, plus the WebSocket and polling machines | MEDIUM |
| 8 | Soft-delete / isActive flag families | MEDIUM |
| 9 | UPI link default, customer checkout, site config | MEDIUM |
| 10 | Table, support ticket and other small ones | LOW |

---

## 1. Order status (HIGH)

**State lives in**
- `BE/order/entity/Order.java:44-47` holds status, default PENDING.
- There are two identical enums with 8 values: `common/enums/OrderStatus.java` and the deprecated `order/entity/OrderStatus.java`.
- Values: PENDING, CONFIRMED, PREPARING, READY, SERVED, COMPLETED, BILLED, CANCELLED.

**Backend transitions**
- Create sets PENDING (`order/builder/OrderDirector.java:41,71`).
- `OrderServiceImpl.updateOrderStatus` (:158-170) does `order.setStatus(status)` with no guard. The only input check is `@NotNull` in `order/dto/UpdateOrderStatusRequest.java:10`.
- `cancelOrder` (:172-181) has no guard either.
- `markAllActiveOrdersReady` (:240-269) moves PENDING, CONFIRMED and PREPARING straight to READY, skipping PREPARING.

**Frontend defines its own machine**
- `FE/components/admin/orders/orderComponents/OrderCard.jsx:122-172` is linear: PENDING/CONFIRMED -> PREPARING -> READY -> BILLED -> COMPLETED.
- Cancel is offered only from PENDING (`OrderCard.jsx:398`).
- KDS offers PENDING/CONFIRMED -> PREPARING -> READY (`kds/OrderCard.jsx:83-96`).
- SERVED is never reachable from any UI. CONFIRMED is never produced by any code.

**Illegal transitions confirmed possible**
- Any API client holding `ORDER_STATUS_UPDATE` can move CANCELLED or COMPLETED back to PENDING, or skip any step.
- `POST /orders/{id}/cancel` works on COMPLETED and BILLED orders (`OrderController.java:147-160`).
- `cancelOrder` does not call `notificationService.notifyOrderStatusChange`, unlike `updateOrderStatus` (compare `OrderServiceImpl.java:165-167` with :177-179).

**Backend/frontend disagreements**
- "Active" is defined three ways:
  - `getActiveOrdersByBranch` returns PENDING, CONFIRMED, PREPARING, READY, SERVED and BILLED (`OrderServiceImpl.java:145-152`).
  - Dashboard "live orders" counts PENDING, CONFIRMED and PREPARING only (`admin/dashboard/service/DashboardServiceImpl.java:129-139`).
  - The orders page uses the active list, and on COMPLETED/CANCELLED removes the order locally (`FE/.../OrdersGrid.jsx:104-110`).
- The "Cancelled" filter tab (`Orders.jsx:145-152`) is always empty. `/active` excludes CANCELLED, and the grid drops orders when they are cancelled.
- CONFIRMED and SERVED have no filter tab.
- `LiveOrders.jsx:33-41` has no SERVED or COMPLETED style. Unknown status falls back to the PENDING style, so SERVED orders render as "Pending".
- `OrderHistoryModal.jsx:100-106` has no COMPLETED style.
- Revenue is inconsistent. `OrderRepository.getTodayRevenue/ByBranch` (:49-67) includes CANCELLED orders, while `sumGrossValue` (:80-87) excludes them.

---

## 2. Order payment status and the payment machines (HIGH)

**`Order.paymentStatus`** (UNPAID, LINK_SENT, VERIFIED_BY_STAFF)
- It lives at `Order.java:62-65`, DB `payment_status` at `DB:162`.
- Nothing ever writes it. A grep for `paymentStatus` and the enum values in `BE` finds only the default, the mapper and the read queries. LINK_SENT and VERIFIED_BY_STAFF are unreachable.
- Consequence: dashboard "collected" (`OrderRepository.sumVerifiedCollected` :89-96, used at `DashboardServiceImpl.java:59`) is always 0. "Unpaid" (`countUnpaid` :98-107, `DashboardServiceImpl.java:49`) equals all non-cancelled orders.
- The UI only filters on it (`OrderHistoryModal.jsx:17,317`).

**`PaymentVerification`** (PENDING, SUCCESS, CANCELLED)
- `payment/entity/PaymentVerification.java:33-35`, DB column named `verified` (`DB:185`).
- `newPayment`, `markPaymentAsVerified`, `markPaymentAsCancelled` and `verifyPayment` (`payment/service/PaymentServiceImpl.java:38-148`) have no callers outside tests. The whole machine is dead.
- If it were used, there is no guard: CANCELLED can follow SUCCESS (:127-140), and `order_id` is unique, so there is one row per order.
- `UPITestModal.jsx:18` checks `status === 'VERIFIED'`, a value that exists nowhere.

**Payment link goes to a placeholder UPI ID (money-misdirection risk, confirmed)**
- `OrderServiceImpl.java:115` sets the transient `paymentId` to the branch UPI ID after save.
- The idempotent replay path (`findByIdempotencyKey`, :119-123) maps from the DB, so `paymentLink` is null.
- `PublicOrderController.java:75-80` builds a link whenever the amount is non-null, with no UPI check.
- `PaymentServiceImpl.java:93` then substitutes `payee@upi` for a null or blank ID.
- So a retry or double click, or a branch with no UPI link, returns a pay link to a placeholder VPA. The staff path guards this (`OrderController.java:55`).

---

## 3. Password-reset OTP (HIGH)

**State**
- `auth/entity/PasswordResetToken.java:53-66` has `isOtpVerified`, `isResetCompleted`, `failedAttempts` and `expiryDate`.
- Implicit states:
  - OTP_PENDING: (F,F)
  - OTP_VERIFIED: (T,F)
  - DONE/BURNED: completed=T
  - EXPIRED: derived from the timestamp

**Transitions**
- `forgotPassword` (`BE/auth/service/AuthServiceImpl.java:169-212`) marks all previous tokens completed (:182, `invalidateAllTokensForUser` in `auth/repository/PasswordResetTokenRepository.java:27-29`) and creates a new one.
- `verifyResetCode` (:215-286) runs verify -> sets verified, issues a UUID and extends expiry to 15 minutes.
- `resetPassword` (:289-345) sets completed.

**Confirmed defect**
- `verifyResetCode` is `@Transactional` (:215) and signals every failure by throwing `BusinessException`, a `RuntimeException` (`exception/BusinessException.java:10`).
- No `noRollbackFor`. The increments of `failedAttempts` (:257-260) and the "burn token" saves (:242-243, :251, :263-266) are rolled back with the exception.
- The 5-attempt lockout therefore never persists.
- Mitigation: `security/spam/SpamProtectionFilter.java:17-24,50` limits `/verify-reset-code` to 10 requests per minute per IP (:33-34). An OTP is 6 digits with a 10-minute life, so this is a weakened defense, not a missing one.
- UNCONFIRMED: `resetPassword` compares user IDs with `!=` (:324). If `getUserId()` is a boxed `Long`, that is an identity comparison.
- The FE wizard step state (`FE/pages/public/ForgotPassword.jsx:129-345`) is fine, except a failed reset leaves the user stuck on the "reset" step with no automatic path back (:312-320). Low.

---

## 4. Subscription lifecycle (HIGH)

**State**
- `subscription/entity/RestaurantSubscription.java:35-36` is a free `String` status (ACTIVE, EXPIRED, CANCELLED) plus `endDate` and `isAutoRenew`.
- The values come from properties (`SubscriptionServiceImpl.java:26-33`), but the repository hard-codes `'ACTIVE'` (`subscription/repository/RestaurantSubscriptionRepository.java:15`).

**Transitions**
- Assign (`SubscriptionServiceImpl.java:140-194`) cancels the current ACTIVE row (:156-163) and inserts a new ACTIVE row.
- That is the only transition. EXPIRED is never assigned: `STATUS_EXPIRED` is unused and there is no `@Scheduled` anywhere in `BE`.
- `isAutoRenew` is stored and mapped to the DTO (:177,277) but never read otherwise.

**Illegal or impossible states, confirmed**
- An ACTIVE subscription never ends. `findActiveSubscriptionByRestaurantId` ignores `endDate`. `getFeatureValue` (:216-227) and `isFeatureEnabled` therefore grant plan features forever.
- There is no unique or partial index preventing two ACTIVE rows (`DB:239-249`). The `Optional` query would then throw.
- `deletePlan` (:118-123) hard-deletes a plan that active subscriptions reference.
- `assignPlanToRestaurant` ignores `plan.isActive` (:150-154).
- Feature `isActive` is ignored in `isFeatureEnabled`.
- No cancel-without-replacement path exists.
- Newly approved restaurants get no subscription. The frontend treats a 404 as the free plan (`SubscriptionServiceImpl.java:203-206`).

---

## 5. Auth/token lifecycle (MEDIUM-HIGH)

**Backend**
- Tokens are stateless.
- `logout` is a no-op (`AuthServiceImpl.java:136-140`).
- `refreshToken` (:98-134) returns a new pair but never invalidates the old refresh token. The old access token also stays valid until expiry.
- Mitigation: `JwtAuthenticationFilter.java:35-45` reloads the user on every request, and `CustomUserDetailsService.java:37-46` rejects inactive or locked users. Deactivation takes effect immediately, and role changes are reflected per request.
- `login` (:53-60) authenticates and puts the result in the `SecurityContext` before `registrationService.assertCanLogin`. This is a thread-local only.
- The account has no way to become locked: `isLocked` is never set to true anywhere (grep). `AuthServiceImpl.java:156` only sets false, and the filter and user-details check can never fire.

**Frontend**
- `refreshToken` is stored (`FE/services/common/authStorage.js:36-43`) but no code calls `/auth/refresh`.
- `api.js:40-50`: a 401 logs out only if the response body is empty or starts with "Authentication required", and only if the URL has no `/public/`.
- `ProtectedRoute.jsx:8-20` checks token presence only, not expiry.
- Roles are a snapshot taken at login (`Login.jsx:230-232`, `utils/auth.js:10-18`). They are never refreshed, while the backend recomputes them per request. Role changes show up only after the next login or a 401.
- Storage can end up split between local and session storage: `getAuthItem` prefers local over session storage.
- `selectedBranchId` in localStorage is not cleared on logout (`authStorage.js:45-50`). `BranchContext` repairs it after a successful fetch (`BranchContext.jsx:34-41`), but on a fetch error the stale ID is used (:47-50 plus :71-75). This contradicts the comment at :70.
- Google login: `Login.jsx:270` posts to `/auth/google`, but the controller mapping is commented out (`AuthController.java:167-225`). The result is a 404.
- Logout (`Header.jsx:42-54`) always clears local state and hard-reloads. Fine.

---

## 6. Registration (MEDIUM)

**Machine**
- `registration/RegistrationRequest.java:34-36`. States: EMAIL_PENDING -> PENDING_APPROVAL -> APPROVED or REJECTED.
- Transitions in `registration/RegistrationService.java`:
  - `open` :46-60 -> EMAIL_PENDING
  - `resend` :66-76, guarded
  - `verifyEmail` :79-108 -> PENDING_APPROVAL (token cleared :89-90)
  - `approve` :139-175
  - `reject` :177-184
- `pending()` (:193-204) guards approve and reject.
- Login gate: `assertCanLogin` (:111-126).

**Findings**
- REJECTED is terminal. The user row stays active, so re-registering with the same email hits `DuplicateResourceException` (`AuthServiceImpl.java:146-148`), and `user_id` is unique in the request table (`RegistrationRequest.java:25`). The email is burned. No re-open path exists.
- "Join vs new restaurant" is decided at `open` time (`RegistrationService.java:49-50`) and read at approve (:143). Two separate sign-ups with the same new restaurant name, or a restaurant created in between, give duplicate restaurants.
- Join approval does not verify that the restaurant still exists (:162-163).
- Approve and reject are read-then-write with no `@Version` or lock. A double approval race is UNCONFIRMED.
- Approving a new restaurant creates no `SiteConfig` and no subscription. A grep shows `SiteConfig` is built only in a test. It is created only by seed SQL (`scripts/db/02_seed_demo_data.sql`).
- `SiteConfig.isPublished` is also never set true in code.
- The result is that the public site and the website editor 404 ("Site not found", `SiteConfigServiceImpl.java:60-61`) for restaurants created through the app. A 404 on the `SiteConfigServiceImpl` read path for such restaurants is inferred from the lookup, not run.
- `FE/pages/public/VerifyEmail.jsx:10-25` posts the token again on reload. The token is single-use, so the user sees "Verification failed" for an already-verified account. In dev, `<React.StrictMode>` (`FE/index.jsx:9`) double-fires the effect and can show the error right after a success.

---

## 7. Service request, realtime, polling (MEDIUM)

**Service request**
- `notification/entity/ServiceRequest.java:33-42`, transitions in `notification/service/ServiceRequestService.java`:
  - create -> PENDING (:67-75)
  - acknowledge (:105-116) -> ACKNOWLEDGED
  - complete (:121-133) -> COMPLETED + `resolvedAt`
- There are no guards. Confirmed:
  - ACKNOWLEDGED can be set on a COMPLETED request, which reopens it and leaves `resolvedAt` set.
  - COMPLETED can be set straight from PENDING.
  - A repeated complete overwrites `resolvedAt`.
- There is no dedupe. A customer can create unlimited PENDING requests for the same table.
- Only creation is broadcast (:79-80). Acknowledge and complete are never pushed, so other admin sessions go stale.
- `FE/components/customer/ServiceFAB.jsx:26,39-49` hard-codes restaurant 1. On any fetch failure it fails open (`serviceEnabled=true`, `restaurantId=1`), so requests may go to the wrong tenant. Backend `ServiceRequestService.java:55-64` also silently bypasses the restaurant check when the restaurant is not found ("demo mode").
- `FE/hooks/useWebSocketNotifications.js:128-155`: acknowledge and complete update local state regardless of the HTTP result (`fetch` does not throw on 4xx).
- That hook has no polling fallback and no resync after reconnect. The initial fetch (:61-67) and the WS message (:92) are not deduplicated.

**Order stream (`FE/hooks/useOrderStream.js:55-116`)**
- Implicit states: polling (initial) -> connected (WS, polling stopped) -> closed (polling again, auto-reconnect 5s).
- There is no immediate refetch on connect, so events in the gap are lost. `onStompError` is not handled.
- `restaurantIdPromise` is cached at module level (:36-48); hard reloads on logout and 401 limit the impact. Low.
- The dashboard `LiveOrders.jsx:58-71` does not use the stream. It polls every 30s plus a DOM event.
- `LiveOrders.jsx:79-89` uses `fetchRestaurantId`, which returns the first role's restaurant and its first branch, including soft-deleted ones (`user/controller/UserController.java:258-274`). It ignores the selected branch.

**WebSocket security**
- `common/config/WebSocketConfig.java:14-25` has no authentication or channel interceptor.
- Topics are guessable ID paths: `order/service/OrderEventPublisher.java:41-43`, and `ServiceRequestService.java:79` (not tenant-scoped).
- `SecurityConfig.java:47` lists `/ws/**`; I did not read which matcher group it sits in, so whether it is `permitAll` is UNCONFIRMED.

---

## 8. Soft-delete and isActive flag families (MEDIUM)

**Menu (`isDeleted`)**
- `menu/service/MenuServiceImpl.java:205-264`.
- `restoreMenu` always fails when the menu has a branch. The duplicate check `existsByMenuNameAndBranch_BranchId` (:251-253, `menu/repository/MenuRepository.java:33`) has no deleted filter, so it matches the menu itself.
- The create duplicate check (:54-59) also counts soft-deleted menus, so a deleted menu's name can never be reused.
- `PUT` can flip `isDeleted` (`menu/mapper/MenuMapper.java:106-108`). The frontend exposes this as an "Active/Deleted" toggle (`FE/.../MenuFormModal.jsx:605-655`).
- `hardDeleteMenu` works in any state (:222-234).
- The UI shows "Deleted" badges (`MenusGrid.jsx:418-428`) but all list calls exclude deleted menus (`MenuRepository.java:28`, `MenusGrid.jsx:1169`), so deleted menus are unreachable and there is no frontend restore.
- Derived schedule state: `MenuRepository.java:64-69` + `MenuServiceImpl.java:131-159` (start/end date plus `dayOfWeek` CSV). I saw no `start <= end` validation (UNCONFIRMED).

**Branch (`isDelete`)**
- `branch/service/BranchServiceImpl.java:208-263`.
- Soft delete sets only the flag (:219). Tables, UPI links, menus and orders are untouched.
- `createOrder` checks the branch (:67-73) but looks the table up without the branch (:76-82).
- Lists exclude deleted branches (`:145`), so `BranchCard.jsx:28-41,162` "Deleted/Restore" is unreachable from the list.

**Category (`isDelete`)**
- `category/service/CategoryServiceImpl.java:85-87,101-134`.
- `PUT` can flip the flag. `getAllCategories` (:63-69) uses `findAll`, so it returns deleted ones, while `getActiveCategories` exists (:136-140).

**Food**
- `isDelete` is never set to true. Delete is a hard delete (`food/service/FoodServiceImpl.java:223-232`).
- `isAvailable` is a separate flag (:209-213).
- `createOrder` loads foods with `findByFoodIdInAndIsDeleteFalse` only (`OrderServiceImpl.java:85-92`, `food/repository/FoodRepository.java:23-24`). Sold-out items can be ordered; only the customer UI blocks them (`FE/components/customer/MenuSection.jsx:40,183,205`).
- `FE/.../BulkActions.jsx:31-68`: "Copy yesterday's menu" sets every unavailable item to available and reports success even though `allSettled` swallows failures.
- `BulkActions.jsx:74-110`: "Hide sold out" re-sets items that are already false (a no-op that reports success).
- Whether `/foods` is tenant-scoped is UNCONFIRMED. CLAUDE.md says Food has no tenant owner.

**Restaurant**
- `isActive` (`restaurant/entity/Restaurant.java:40-42`) is never read in `BE`.
- Delete is a hard delete with no cascade (`restaurant/service/RestaurantServiceImpl.java:111-120`).

**User and Role flags**
- User `isActive` toggles are unguarded: `UserServiceImpl.java:207-209, 311-320`. No audit, no self-lock guard (unconfirmed which callers).
- `Role.isActive` (`user/service/RoleServiceImpl.java:110-112,143-154`; `RoleInitializer.java:55-60` deactivates legacy roles) is not checked when building authorities (`CustomUserDetailsService.java:50-54`).
- Deactivating a role therefore does not revoke it. It only filters the role listing (`RoleServiceImpl.java:86`).
- `RegistrationService.findRole` (:213-218) also ignores it.

---

## 9. Other machines worth knowing

**UPI link default and the mirrored branch UPI ID**
- `payment/service/UpiLinkServiceImpl.java:51-174`; entity flags `isDefault` and `isActive` at `UpiLink.java:46-52`.
- Intended invariant: exactly one active default per branch, mirrored into `branch.branchUpiId` (:97,134,168-170).
- It is held only by code. No DB uniqueness exists.
- The `branchId` argument to `setDefaultUpiLink` is ignored. The branch comes from the link (:109-115).
- Frontend `UPIGrid.jsx:83-95` removes a deleted link locally without refetching. When the deleted link was the default, the backend promotes another one (:158-173) but the UI shows none.

**Customer checkout**
- `FE/context/CustomerOrderContext.jsx:62-66`: cart, `isCartOpen`, `isSubmitting`, `placedOrder`.
- The drawer is visible when `isCartOpen || placedOrder` (`CustomerOrderDrawer.jsx:26`). On success `isCartOpen=false` but `placedOrder` is set, so the drawer stays on the confirmation view.
- The idempotency key persists across failed attempts and cart edits (:66,161-165). Only success clears it. If an attempt actually created the order and the user then edits the cart, the retry returns the old order and the cart is cleared silently. This is a replay hazard.
- `placeOrder` has no `if (isSubmitting) return` guard (:145). The unique index `uq_order_idempotency_key` (`DB:168`) covers duplicates.
- `restaurantId` defaults to `'1'` (:33,54).
- The cart is not persisted. Only `tableInfo` is, in sessionStorage.
- The customer cannot see the order status after placing. `placedOrder` is static.

**Site config and theme**
- `FE/context/SiteContext.jsx:358-407`: on load failure it sets `error` and falls back to `defaultSiteData`, so `siteData` and `error` coexist.
- `updateSiteConfig` (:439-481) writes the theme to localStorage before the PATCH succeeds, and a localStorage override beats the API theme (:386-391).
- Failed saves and edits from other devices are therefore masked indefinitely in that browser.
- `fetchSlug` falls back to `'rajkot-dhaba'` (:502-504), so the PATCH would target another site. Whether the backend `access.site` check blocks it (`security/AccessGuard.java:98-100`) is UNCONFIRMED.
- `Theme.isActive` and `isDefault` are set straight from the DTO with no uniqueness rule (`SiteConfigServiceImpl.java:140-141`).

---

## 10. Low-severity machines

- **Table.**
  - `status` (available/occupied/reserved) is validated and lower-cased (`table/dto/TableRequestDTO.java:26-28`, `TableServiceImpl.java:109-111`). It is only set manually from the form.
  - Orders never read or write it. `createOrder` checks only `isActive` (`OrderServiceImpl.java:78`).
  - The UI adds a derived "inactive" state when `isActive=false` (`FE/.../TableCard.jsx:36`).
  - `deleteTable` is a hard delete (`TableServiceImpl.java:85-91`). UNCONFIRMED: orders keep `table_id` with no FK, so orphaned orders may fail to load.
  - `Orders.jsx:264-265` falls back to using `tableNumber` as `tableId`.
- **Support ticket.**
  - OPEN -> RESOLVED only (`support/SupportTicketService.java:79-87`).
  - No guard: a repeated resolve overwrites `resolvedAt`, and there is no reopen.
  - The creator cannot see ticket status.
  - `useSupportTickets.js:28,43-46` marks everything unread and removes items locally.
- **DB naming.** Menu uses `is_deleted` (`DB:112`) while branch, category and food use `is_delete` (`DB:37,125,143`).

---

## DB: status-like columns

- Every status column is an unconstrained `VARCHAR`. A grep for `CHECK` finds none, and the only unique indexes are on order idempotency and on registration user/token (`DB:168`, `DB:340-341`).
- Columns:
  - `t_order_master.status` VARCHAR(255) (`DB:158`)
  - `payment_status` VARCHAR(32) NOT NULL DEFAULT 'UNPAID' (`DB:162`)
  - `t_payment_verification_master.verified` VARCHAR(255), actually storing `PaymentStatus` (`DB:185`)
  - `t_table_master.status` VARCHAR(20) default 'available' (`DB:51`)
  - `t_service_request_master.status` (`DB:208`) and `resolved_at` (`DB:210`)
  - `t_restaurant_subscription_master.status` VARCHAR(255) NOT NULL (`DB:245`)
  - registration `status` VARCHAR(32) NOT NULL (`DB:332`)
  - support ticket `status` VARCHAR(16) (`DB:350`)
- Flags: `is_active`/`is_default` on themes (`DB:276-277`), `is_published` (`DB:293`), `is_active`/`is_locked` on users (`DB:64-65`).

---

## Areas checked where I found no machine or no defect

- Order creation idempotency. A unique index plus replay handling is sound (`PublicOrderController.java:50-73`), apart from the frontend key reuse above.
- Registration email token. Single-use, expiry enforced (`RegistrationService.java:85-90`).
- The `SpamProtectionFilter` paths match the real constants: `PUBLIC_API_VERSION = "/public/api/v1"` (`common/util/ApiConstants.java:11`).
- The `ProtectedRoute` role matrix mirrors `Permission.java` by its own comment (`utils/auth.js:26`). I did not compare it with `Permission.java`.
- `ThemeContext`, the dashboard stats cards and the Header search and menu toggles. UI-only toggles, no transition rules. `AdminThemeContext` just re-exports `ThemeContext`.
- Simple independent on/off flags: `Header` open/closed flags, `ServiceFAB.isOpen/isLoading/toast`, `UserRoleManagement` loading and filters, `Register` `showVerificationScreen`/`isResending`.

## Not checked

- `MenusGrid.jsx` internals (1483 lines): selection, date filter, drag and drop. Only the delete and list calls were read.
- `FoodItemFormModal`, `SectionEditor`, `ThemeSelector`, `WebsitePreview`, `Landing`, `ContactSection`, `ReservationsSection`, `QRStyleSelector`, `Profile*` cards.
- `SubscriptionManagement.jsx` flows beyond its state list, `UserRoleManagement` submit flows, and the `Header` notification panel.
- Backend: `GoogleAuthService` (commented out), `JwtTokenProvider` expiry and claims, `Permission.java` and `AccessGuard` logic beyond the two spots cited, Excel import (`MenuExcelServiceImpl.java:319`), WhatsApp and email services, `AuditLogService`, `RoleAssignmentController` and service, address and restaurant creation internals, and `OrderBuilderImpl` pricing.
- `SecurityConfig` matcher groups, and the tests under `src/test`.
- DB scripts other than `V1__baseline.sql` (only a grep for `t_site_config`).
- UNCONFIRMED items are marked inline. The main ones are the double-approve race, the WS `permitAll` status, the `Long` `!=` compare, and the tenant scoping of `/foods`.

---

## Fix status

Fixed on branch `fix/state-machine-guards` (off `gssoc_develop`). Items not listed here were not changed.

Two UNCONFIRMED items were settled while fixing:
- `User.userId` is a primitive `long`, so the `!=` in `resetPassword` is correct. No defect.
- `/ws/**` is in the public matcher list in `SecurityConfig.java` (same array as `/public/api/v1/**`). WebSocket subscriptions are unauthenticated.

### 1. Order status
- **Fixed:** transition guard. `OrderStatus.canTransitionTo` is the only transition table, and `updateOrderStatus` and `cancelOrder` both check it. Disallowed moves return 409 `INVALID_ORDER_STATUS_TRANSITION`. Allowed moves:
  - PENDING -> CONFIRMED, PREPARING, READY, CANCELLED
  - CONFIRMED -> PREPARING, READY, CANCELLED
  - PREPARING -> READY, CANCELLED
  - READY -> SERVED, BILLED, CANCELLED
  - SERVED -> BILLED, COMPLETED
  - BILLED -> COMPLETED
  - COMPLETED and CANCELLED are final
  - Re-sending the current status is allowed (double click).

  This covers the order card, the KDS, the UI cancel from PENDING and "mark all ready".
- **Fixed:** `cancelOrder` now calls `notifyOrderStatusChange`, like `updateOrderStatus` does.
- **Fixed:** today's revenue (`getTodayRevenue` / `getTodayRevenueByBranch`) now excludes CANCELLED orders.
- **Fixed (from section 8):** `createOrder` rejects sold-out food (`isAvailable = false`) and tables that belong to a different branch.
- **Not fixed:** the three definitions of "active", the always-empty Cancelled tab, and the missing SERVED/COMPLETED styles in `LiveOrders.jsx` / `OrderHistoryModal.jsx`. These are UI/product choices about what each screen should show.

### 2. Payment
- **Fixed:** the public order endpoint builds a pay link only when the branch has a UPI ID, the same rule as the staff path. The idempotent replay path now sets the branch UPI ID, so a retry gets the same link as the first response. With no UPI ID the response has no pay link instead of a `payee@upi` link.
- **Not changed:** the `payee@upi` fallback is still in `PaymentServiceImpl.buildUri`, but no caller can reach it now: both order callers guard, and `generateUPIQR` has no production caller. I left it to avoid reformatting that whole file under the Spotless ratchet.
- **Not fixed:** `Order.paymentStatus` is never written and `PaymentVerification` is dead code. Fixing this needs a staff "mark paid" flow and UI, which is a product feature, so the dashboard "collected" and "unpaid" figures stay wrong until it exists. The `UPITestModal` `'VERIFIED'` check is part of the same dead flow.

### 3. Password-reset OTP
- **Fixed:** `verifyResetCode` and `resetPassword` now use `@Transactional(noRollbackFor = BusinessException.class)`. Failed-attempt increments and token burns are saved before the exception is thrown, so they now survive it, and the 5-attempt lockout persists. The success path throws nothing, and no failure path writes anything else first.
- **Not a defect:** the `!=` user-ID compare (see above).
- **Not fixed:** the FE wizard getting stuck after a failed reset (low).

### 4. Subscription
- **Fixed:** an ACTIVE subscription past its `endDate` no longer grants plan features or shows as the current plan, unless `isAutoRenew` is true. No billing or scheduler exists, so auto-renewing rows never lapse. `assignPlanToRestaurant` still finds and cancels a lapsed ACTIVE row, so no duplicate is created.
- **Fixed:** assigning an inactive plan is rejected (400).
- **Fixed:** inactive features are ignored by `getFeatureValue` / `isFeatureEnabled`.
- **Fixed:** `deletePlan` is refused (409) while any subscription row references the plan. Deactivate the plan instead.
- **Not fixed:**
  - EXPIRED status is still never written, and there is no expiry job (needs a scheduler and billing decision).
  - There is no DB guard against two ACTIVE rows. A partial unique index needs a V2 migration that would fail on dev databases that already have duplicates, so that call is left to the team.
  - There is no cancel-without-replacement path.
  - New restaurants get no subscription.

### 5. Auth/token lifecycle
- **Fixed:** `selectedBranchId` is cleared with the auth keys on logout and login (`authStorage.js`). The pre-commit Prettier hook also reformatted that file's quotes.
- **Not fixed:**
  - Refresh-token rotation and revocation, and logout invalidation (needs a token store, which is a design decision).
  - The FE never calling `/auth/refresh`.
  - `ProtectedRoute` not checking expiry.
  - The role snapshot taken at login.
  - Google login 404 (the controller is commented out on purpose).
  - `isLocked` never being set.

### 6. Registration
- **Not fixed:**
  - The REJECTED email is burned (needs a re-apply policy).
  - The duplicate-restaurant race and the approve race.
  - No `SiteConfig` or subscription is created on approval (feature work).
  - `VerifyEmail` re-posts the token on reload.

### 7. Service request and realtime
- **Fixed:** the "demo mode" bypass is removed. An unknown `restaurantId` is now a 404 instead of a request saved for a non-existent tenant.
- **Fixed:** a COMPLETED request can no longer be acknowledged (409). A repeated complete is a no-op that keeps the first `resolvedAt`. PENDING -> COMPLETED stays allowed as "dismiss".
- **Fixed (partly):** `ServiceFAB` no longer fails open to restaurant 1. On any lookup failure the button stays hidden. **Not fixed:** it still looks up `/restaurants/1`, because no public branch-to-restaurant lookup is wired into it.
- **Not fixed:**
  - Request deduplication.
  - Broadcasting acknowledge and complete.
  - The `useWebSocketNotifications` optimistic updates.
  - The order-stream gap refetch.
  - WebSocket authentication: the STOMP connect needs the token from the frontend plus a channel interceptor, and customer pages also subscribe.

### 8. Soft delete / flags
- **Fixed:** menu duplicate-name checks (create, update, restore) ignore soft-deleted menus. `restoreMenu` no longer matches itself, and a deleted menu's name can be reused.
- **Fixed:** sold-out food can no longer be ordered (see section 1).
- **Not fixed:**
  - `isDeleted` can be flipped through PUT, and deleted menus and branches can't be reached in the UI (UI/product).
  - Branch soft delete does not cascade.
  - `getAllCategories` returns deleted categories (the admin may want them).
  - The `BulkActions` reporting.
  - `Restaurant.isActive`.
  - `Role.isActive` is not enforced. `RoleInitializer` deactivates legacy roles that users may still hold, so enforcing it could lock people out without a data migration.

### 9 and 10. Other
- **Fixed:** resolving an already-resolved support ticket is a no-op that keeps the first `resolvedAt`.
- **Not fixed:** UPI default uniqueness, the customer checkout idempotency-key reuse, the `SiteContext` theme masking and slug fallback, and the table status. These are UI or product decisions.
