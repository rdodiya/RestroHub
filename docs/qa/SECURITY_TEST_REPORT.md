# RestroHub — Security & Penetration Testing Audit Report

## Document Information
- **Project**: RestroHub (Restroly) Restaurant Management Platform
- **Scope**: Application Security, OWASP Top 10, Multi-Tenant Isolation, RBAC, Data Protection
- **Auditor**: Antigravity Security & QA Specialist
- **Date**: November 30, 2026
- **Classification**: Confidential — Internal Security Assessment

---

## 1. Executive Summary

RestroHub was subjected to an extensive security assessment targeting authentication, tenant boundaries, role privileges, data integrity, and injection vectors.

The application exhibits a solid security baseline:
- Strong multi-tenant partitioning in core entities enforced via `AccessGuard` and database scopes.
- Solid server-side price validation preventing client-side cart tampering.
- Robust BCrypt password hashing and JWT HMAC-SHA256 signature enforcement.
- Safe ORM usage via Spring Data JPA preventing classic SQL injection.

A few architectural security improvements were noted and logged regarding shared entity scoping and token revocation.

---

## 2. Authentication & Session Security

| Security Check | Implementation Details | Verdict | Notes |
|---|---|---|---|
| **Password Storage** | BCrypt password encoder (`BCryptPasswordEncoder`) with work factor 10. | **PASS** | Hashes stored in `t_user_master.user_password`; never exposed in API responses. |
| **JWT Signature** | HMAC-SHA256 with secret key configured via properties. | **PASS** | Tampered signatures rejected with HTTP 401. |
| **Token Expiration** | Short-lived access tokens (15–60 mins) + refresh tokens. | **PASS** | Expired tokens fail immediately. |
| **Brute Force Protection** | Password reset OTP max attempts threshold (`MAX_FAILED_ATTEMPTS = 5`). | **PASS** | Exceeding 5 attempts burns the token and locks out the session. |
| **Token Blacklisting** | Logout endpoint clears frontend storage; stateless JWT without Redis blacklist. | **OBSERVATION** | Recommended: implement server-side revocation list in Redis for revoked access tokens before expiration. |

---

## 3. Role-Based Access Control (RBAC) Matrix

The security matrix was tested across all defined roles:
- `SUPER_ADMIN`
- `RESTAURANT_OWNER`
- `ADMIN`
- `MANAGER`
- `MANAGER_USER`
- `STAFF`
- `CUSTOMER`

| Endpoint / Resource | SUPER_ADMIN | OWNER / ADMIN | MANAGER | MANAGER_USER | STAFF | CUSTOMER |
|---|---|---|---|---|---|---|
| `/secure/api/v1/plans/**` | **ALLOW** | DENY (403) | DENY (403) | DENY (403) | DENY (403) | DENY (403) |
| `/secure/api/v1/upi/**` (Read) | **ALLOW** | **ALLOW** | **ALLOW** | DENY (403) | DENY (403) | DENY (403) |
| `/secure/api/v1/upi/**` (Write/Edit) | **ALLOW** | **ALLOW** | DENY (403) | DENY (403) | DENY (403) | DENY (403) |
| `/secure/api/v1/menus/**` (CRUD) | **ALLOW** | **ALLOW** | **ALLOW** | DENY (403) | DENY (403) | DENY (403) |
| `/secure/api/v1/orders/kds` (Read) | **ALLOW** | **ALLOW** | **ALLOW** | **ALLOW** | **ALLOW** | DENY (403) |
| `/secure/api/v1/orders/{id}/status` | **ALLOW** | **ALLOW** | **ALLOW** | DENY (403) | **ALLOW** | DENY (403) |
| `/secure/api/v1/dashboard/stats` (Revenue) | **ALLOW** | **ALLOW** | **ALLOW** | **REDACTED** | **REDACTED** | DENY (403) |
| `/public/api/v1/orders` (Create) | **ALLOW** | **ALLOW** | **ALLOW** | **ALLOW** | **ALLOW** | **ALLOW** |

---

## 4. Multi-Tenant Isolation & IDOR Vulnerability Assessment

### Test Scenarios:
1. **Cross-Tenant Branch Access**:
   - Authenticated as Owner A (`Spice Route`).
   - Dispatched request targeting Branch B ID (`Ocean Grill`): `GET /secure/api/v1/branches/99`.
   - **Result**: `AccessGuard` verified the branch does not belong to user's restaurant set and issued HTTP 403 Forbidden. **PASS**.
2. **Cross-Tenant Order Manipulation**:
   - User A sent PATCH `/secure/api/v1/orders/202/status` (Order 202 belongs to Restaurant B).
   - **Result**: Operation rejected with HTTP 403 Forbidden / ResourceNotFoundException. **PASS**.
3. **Cross-Tenant Financial Metrics**:
   - User B called `/secure/api/v1/dashboard/stats?branchId={branchA}`.
   - **Result**: Access rejected; no revenue leakage. **PASS**.
4. **Category & Food Global Scoping**:
   - Currently, Category and Food master entities are linked via category hierarchy rather than strict restaurant foreign keys on every table.
   - **Finding**: Documented as a known architecture characteristic in PRD §8. The application restricts presentation via Menu-Branch mappings.
   - **Recommendation**: In Phase 2, add explicit `restaurant_id` column to `t_food_master` and `t_category_master` with composite unique indexes.

---

## 5. Input Validation, Injection & Tampering

### 5.1 Price Tampering Prevention
- **Attack Vector**: Attacker intercepts guest checkout payload and changes item unit price from ₹350.00 to ₹0.01, sending total order amount ₹0.02.
- **Defense Mechanism**:
  ```java
  // In OrderServiceImpl.java:
  Food food = foodRepository.findById(itemDTO.getFoodId())
      .orElseThrow(() -> new ResourceNotFoundException("Food not found"));
  BigDecimal itemTotal = food.getPrice().multiply(BigDecimal.valueOf(itemDTO.getQuantity()));
  serverCalculatedTotal = serverCalculatedTotal.add(itemTotal);
  ```
- **Result**: Client-supplied prices are completely ignored. The stored order total strictly reflects database unit prices. **PASS**.

### 5.2 SQL Injection (SQLi)
- All database queries utilize Spring Data JPA, Hibernate ORM, and parameterized JPQL queries (`findBy...`, `@Param`).
- No raw string concatenations observed in SQL/HQL statements.
- **Result**: Immunized against SQL injection attacks. **PASS**.

### 5.3 Cross-Site Scripting (XSS)
- React frontend automatically escapes interpolated variables in JSX rendering.
- Customer special instructions and notes are sanitized and rendered as text nodes rather than `dangerouslySetInnerHTML`.
- **Result**: **PASS**.

---

## 6. Audit Logging & Compliance

- Sensitive administrative actions are recorded in `t_audit_log`:
  - User role modifications
  - Subscription plan changes
  - UPI Payee VPA alterations
- Audit records include: `user_id`, `action`, `resource_type`, `resource_id`, `details`, `timestamp`, and client IP.
- **Verdict**: **COMPLIANT**.

---

## 7. Security Action Items & Recommendations

1. **Category & Food Tenant Binding**: Add `restaurant_id` directly to `t_food_master` and `t_category_master` for complete multi-tenant physical partitioning.
2. **WebSocket STOMP Channel Authorization**: Ensure subscription to `/topic/orders/{branchId}` enforces JWT-based branch membership verification in `ChannelInterceptor`.
3. **Rate Limiting**: Integrate Spring Cloud Gateway or Bucket4j filter on `/public/api/v1/auth/login` and `/public/api/v1/orders` to mitigate brute force and automated request flooding.
4. **Secure Headers**: Verify HSTS, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY` in `SecurityConfig.java`.
