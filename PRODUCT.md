# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Co-equal audiences, each with a distinct situation:
- **Diner (public, no login):** scans a table QR or counter QR (table 0) on their phone, or visits `<restaurantname>.restroly.in`. Browses the menu, orders as a guest with name and mobile number only, pays by UPI link, can call a waiter from a table.
- **Restaurant Admin (owner):** registers the restaurant and, once Super Admin approves, runs everything: branches, tables and QR codes, menus, Excel import/export, UPI VPA, website customization, KDS, orders, analytics. Often on a phone or counter PC in a busy setting.
- **Manager:** runs daily operations, menus, tables and live orders; sees financials; no restaurant settings, UPI or plan access.
- **Staff (kitchen/waiter):** primary KDS operator; moves orders Pending, Preparing, Ready, Billed and acknowledges table service alerts; cannot edit menus or settings and sees no financial fields.
- **Super Admin (platform owner):** reviews registrations, links user to restaurant to branch to role, manages plans, the feature catalog and tenant subscriptions.

Target venues: dhabas, street stalls and food trucks, QSRs, cafes, multi-branch fine dining.

## Product Purpose

Restroly (repo: RestroHub) is a multi-tenant digital restaurant operating platform for Indian food businesses. It gives each restaurant a branded website and digital menu, dual-mode QR ordering (table QR and counter/takeaway QR), direct UPI payment links, WhatsApp order notifications via Meta Cloud API, a Kitchen Display System, multi-branch and table management, analytics, and subscription plans. Success: a restaurant goes digital and keeps its customers and margin without aggregator commissions (20-30%) or technical setup.

## Positioning

Own your customers and your margin. Branded site, QR ordering and direct diner-to-restaurant UPI payment work together as one offer: no Zomato/Swiggy commission, no payment-gateway fees, no merchant onboarding. The platform deliberately does not verify UPI payments; staff mark orders Billed.

## Operating Context

- Four app roles: SUPER_ADMIN, ADMIN (owner), MANAGER, STAFF. Users self-register with no role; Super Admin links User, Restaurant, Branch and Role, and unlinked users get no operational tools.
- Strict tenant isolation: a user linked to restaurant A never sees restaurant B. Financial fields (amounts, payment links, revenue) are removed server-side for roles without financial access, not just hidden in the UI.
- Order lifecycle: Pending, Preparing, Ready, Billed (or Cancelled). Staff verify payment at the counter or table.
- Admin header has a notification bell (new orders, waiter calls) with sound; admin and KDS support light and dark mode.
- Diner site sections: Hero, story, contact, menu, cart drawer, language dropdown, sticky table banner, "Call Waiter" action (disabled for counter QR).
- Public sites resolve per restaurant by subdomain (`<restaurantname>.restroly.in`); real-time updates run over WebSocket. Money is INR.
- Free plan: 2 default website templates; paid tiers (Starter, Pro, Enterprise) unlock features such as WhatsApp, KDS, multi-branch, Excel, custom templates, advanced analytics.

## Capabilities and Constraints

- Frontend: React 18, Vite, Tailwind CSS, React Router v6. Prefer Tailwind utilities; mobile-first, 320px to 4K.
- Performance: public menu and site under 1.5s on Indian 4G.
- No diner behavioral tracking (heatmaps, bounce, funnels) by design; no customer accounts.
- Menu: menus, categories, foods, availability toggle, dietary markers (Veg, Non-Veg, Egg, Vegan), Excel bulk import/export.
- Built: theme editor, content editor and live preview for the website customizer.
- Not yet built or wired (do not present as shipped): subdomain routing, admin-header branch switcher, Order History view in the UI, dashboard KPIs and charts wiring, Free-tier template limit in the UI, extended template marketplace.
- Open product decisions: exact Manager vs Staff scope (a default model is implemented), WhatsApp payment-link resend rule, Free vs paid plan limits, per-branch staff assignment, restaurant-level user management, whether categories are per restaurant.
- Open source (MIT, GSSoC 2026).

## Brand Commitments

- Name stays "Restroly".
- Tagline: "Empowering Indian Restaurants to Go Digital: Simple, Fast & Powerful."
- Indian context: INR, UPI apps (GPay, PhonePe, Paytm, BHIM), Indian cuisine, dietary markers, multi-language menu.

## Evidence on Hand

Product requirements are in `agent/PRD.md`. No real testimonials, customer counts, pricing or benchmarks exist. Future work must not fabricate any.

## Product Principles

1. Zero friction for diners: no login, name and mobile only.
2. Commission-free by design: direct UPI, no middleman, no payment tracking.
3. Usable in the rush: phone-first, glanceable, large touch targets for service and kitchen use.
4. Tenant safety first: isolation and role limits are enforced on the server, and the UI reflects them.
5. Respect privacy: no intrusive tracking.
6. One restaurant, one identity: diner, owner and kitchen surfaces feel like the same product.

## Accessibility & Inclusion

Target WCAG 2.1 AA, with large touch targets for phone and kitchen use. Full dark and light mode across admin and KDS.
