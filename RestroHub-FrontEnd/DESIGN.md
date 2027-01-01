# Restroly Admin Design System

Direction defined from the reference dashboard (`SaaS Dashboard - Web Admin Panel`) and product brief, applying `ui-ux-pro-max`, `unslop`, and `impeccable` principles.

## Direction

- **Product:** Restaurant operations and analytics admin panel for owners, managers, and kitchen staff to monitor orders, revenue trends, menu availability, tables, UPI payments, and branches in one workspace.
- **Character:** Calm, exact, operational.
- **World:** Crisp daytime instrument panel — matte light canvas, deep charcoal hardware frame, azure and turquoise indicator readouts.
- **Moments:**
  1. The **Azure Hero KPI Card** (`#1B87E1`) anchoring the primary daily metric with white slab-serif numerals and rounded pill bars.
  2. The **Primary Analytics Chart** with azure/turquoise series, hatched active indicators, and a deep charcoal floating tooltip.
  3. The **Dark Charcoal Accent Rail & Summary Card** (`#222026`) framing the light workspace with crisp high-contrast white active states.
- **Signature Detail:** Segmented vertical-tick progress bars and a subtle live-sync turquoise status dot in the top bar.

## Color Palette

All colors are stored as RGB channel CSS variables in `src/styles/theme.css` so Tailwind opacity modifiers work everywhere.

### Light Mode (Default)

| Token                         | Hex       | Role                                                      |
| ----------------------------- | --------- | --------------------------------------------------------- |
| `--ui-surface`                | `#F5F7FA` | Main app canvas                                           |
| `--ui-canvas` / `--ui-raised` | `#FFFFFF` | Cards, panels, active controls                            |
| `--ui-surface-2`              | `#ECEFF4` | Subtle wells, tab tracks, inactive ticks                  |
| `--ui-line`                   | `#E5E9F0` | Quiet hairline borders                                    |
| `--ui-line-strong`            | `#D2D8E2` | Inputs and interactive borders                            |
| `--ui-rail`                   | `#222026` | Left navigation rail & dark accent cards                  |
| `--ui-rail-2`                 | `#312E37` | Hover/subtle surface inside dark rail                     |
| `--ui-rail-fg`                | `#FFFFFF` | Primary text/icons on dark rail                           |
| `--ui-rail-muted`             | `#A6A4AE` | Inactive icons/labels on dark rail                        |
| `--ui-fg`                     | `#222026` | Primary text & KPI numerals                               |
| `--ui-fg-2`                   | `#525866` | Secondary text                                            |
| `--ui-fg-3`                   | `#747B89` | Muted metadata & captions                                 |
| `--ui-accent`                 | `#1B87E1` | Primary Azure Blue (buttons, hero card, main chart)       |
| `--ui-accent-hover`           | `#1570BD` | Hover state for primary Azure                             |
| `--ui-accent-ink`             | `#1266AE` | Accessible Azure text on white (AA)                       |
| `--ui-accent-soft`            | `#EBF4FC` | Soft Azure pill/badge background                          |
| `--ui-turq`                   | `#43E7D4` | Bright Turquoise highlight (progress ticks, chart series) |
| `--ui-turq-ink`               | `#0F766E` | Accessible Turquoise text on white (AA)                   |
| `--ui-turq-soft`              | `#E6FBF8` | Soft Turquoise pill/badge background                      |

### Dark Mode (`.dark` / `.admin-dark`)

- Canvas `#141317`, cards `#1E1D23`, rail `#111014`, elevated `#24232A`
- Hairline borders `#2E2D36` / `#3E3C47`
- Accents `#3BA0F2` (azure) and `#43E7D4` (turquoise)

## Typography

- **Display / KPI Numerals (`font-display`):** `Arbutus Slab` (400) — used for primary page greetings/titles and large KPI figures with `tabular-nums`.
- **UI & Body (`font-ui`):** `Plus Jakarta Sans` (400, 500, 600, 700) — clean geometric sans-serif for navigation, labels, tables, buttons, and tooltips.
- **Rules:**
  - Sentence case across labels, section headers, and table columns (avoid `uppercase tracking-wider`).
  - `tabular-nums` on every numeric KPI, price, count, and chart tick.
  - Keep body/meta readable (`>= 12px`, `>= 11px` only for compact badges).

## Layout & Spacing

- **4px Grid:** All padding, gaps, and heights sit on multiples of 4.
- **Shell:** Floating dark charcoal vertical rail on desktop (`rounded-[20px]` inside a padded shell, collapsible between `248px` and `76px`), calm light sticky header bar, fluid content capped at `max-w-screen-2xl`.
- **Nested Border Radii:** Outer cards `rounded-[20px]`, inner tiles/controls `rounded-xl`, small buttons/inputs `rounded-lg`.
- **Motion:** Single curve `cubic-bezier(0.22, 1, 0.36, 1)`, short `150–200ms` transitions on explicit properties only (`color`, `background-color`, `border-color`, `opacity`, `transform`). No decorative `animate-pulse` on non-live elements. Respects `prefers-reduced-motion`.
