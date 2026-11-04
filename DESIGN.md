# RAVEN Design System & Engineering Style Specification

## 1. Identity & Mood
- **Product:** RAVEN (Bounded Security Regression Engine for LLM Applications).
- **Character:** Calm, disciplined, precise mission control for security engineers.
- **Atmosphere:** Deep obsidian and titanium surfaces with a singular, high-contrast teal accent for confirmed verification states.
- **Avoidance:** No marketing fluff, no generic AI blue-to-purple gradients, no floating pills without state, no auto-scrolling tickers, and no soft decorative shadows.

---

## 2. Antislop Dials
- **ENERGY:** `1` (Calm, authoritative, low decoration, high data density).
- **RHYTHM:** `2` (Clear structure, section hierarchy, alternating text and concrete technical console blocks).
- **MOTION:** `1` (Subtle 150ms state transitions, no endless looping animations, respects `prefers-reduced-motion`).

---

## 3. Color Tokens & Hierarchy (R-01, R-29)
The palette is capped at 3 primary base tones and 1 focused action accent:
- **Base Ground (`--bg-base`):** `#0A0D12` (Deep matte obsidian; dark theme chosen for extended developer terminal/log analysis sessions).
- **Card Surface (`--bg-surface`):** `#11151C` (Hairline-bordered titanium containers for logs, tables, and metric blocks).
- **Raised Accent Surface (`--bg-raised`):** `#161B24` (Interactive hover states and input fields).
- **Primary Accent (`--accent`):** `#2DD4BF` (Teal; strictly used for validated security assertions, active status signals, and primary user execution CTAs).
- **Hairline Borders (`--border-hairline`):** `rgba(255, 255, 255, 0.08)` (Crisp 1px division, zero blurry shadows).

### Status Palette (Semantic Signals Only):
- **Breach / Vulnerable Failure:** `#EF4444` (Red-500)
- **Attack Blocked / Defended:** `#22C55E` (Emerald-500)
- **Supervisory Human Gate:** `#F59E0B` (Amber-500)
- **Verified Frontier:** `#2DD4BF` (Teal-400)

---

## 4. Typography (R-06)
- **Body & Headlines:** `Inter` (Sans-serif; neutral legibility across tabular records, breadcrumbs, and long prose).
- **Code, Evidence, & Log Assertions:** `JetBrains Mono` / monospace (Zero ligatures, fixed character widths for diff alignment, SHA-256 hashes, and regex tokens).

---

## 5. Component Geometry (R-11)
- **Interactive Controls (Buttons, Inputs, Selectors):** `rounded-lg` (8px radius; disciplined engineering geometry instead of generic rounded-full pills).
- **Cards, Code Panels, & Viewports:** `rounded-xl` (12px radius with hairline `border-white/10`).
- **Status Badges & Chips:** `rounded` (4px radius, compact padding `px-2 py-0.5`, no decorative pulsing pings).
