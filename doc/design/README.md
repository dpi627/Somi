# Somi — Design Reference (`doc/design/`)

本頁保存第一版 MVP 的畫面與設計規格。新版介面見 [暗色聲景軌道](../DESIGN.md)。

This directory contains the Stitch-generated visual reference assets (screenshots and raw HTML prototypes) aligned to [doc/DESIGN.md](../DESIGN.md) for **Somi Phase 1 MVP** and **Phase 2 Tauri Reserve**.

## Stitch Source Metadata

* **Stitch Project:** `projects/7992789506931160642` (*Somi — Nocturnal Sleep Companion*)
* **Stitch Design System:** `assets/1914314910852988669` (*Somi Nocturnal Minimalism*)
  * **Color Mode / Variant:** `DARK` / `FIDELITY`
  * **Seed Palette:** Primary `#C9A97E` (Warm Amber), Secondary `#7B8CDE` (Soft Indigo), Tertiary `#7FA99B` (Moonlit Sage), Neutral `#080A0F` (Nocturnal Canvas)
  * **Typography:** `MANROPE` (headline/brand), `INTER` (body/label, paired with `Noto Sans TC` in production)
  * **Spacing Scale:** `margin: 2.25rem` (`36px`), `space-xl: 2rem`, `space-lg: 1.5rem`, `space-md: 1rem`, `gutter: 1rem`, `space-sm: 0.5rem`, `space-xs: 0.25rem`

---

## Screen Inventory

| # | Files | Stitch Screen ID | Viewport (PNG @2x) | Theme & State | Coverage |
| --- | --- | --- | --- | --- | --- |
| 1 | [screen-01-desktop-idle.png](./screen-01-desktop-idle.png) / [html](./screen-01-desktop-idle.html) | `projects/7992789506931160642/screens/d300d834ac8f4cf0a4733b0aaa8b1205` | Desktop (`2560×2048`) | **Deep Mist (`深夜微霧`)** · Idle (`#C9A97E`) | Full-bleed dark canvas, `Somi` wordmark + greeting + `(i)` info trigger, resting open-arc Breathing Orb (`260px`) with `輕觸光球開始陪伴`, and 720px floating Control Dock (`30:00`). |
| 2 | [screen-02-desktop-playing-popover.png](./screen-02-desktop-playing-popover.png) / [html](./screen-02-desktop-playing-popover.html) | `projects/7992789506931160642/screens/c9f4465e747e470ca6f708d399b3b750` *(edited from `f6cde6c115ef4e59bca0d520bc645020`)* | Desktop (`2560×2048`) | **Slow Tide (`緩慢潮汐`)** · Playing + Popover (`#7B8CDE`) | Expanded `280px` Breathing Orb with closed sleeping eye arcs (`︶ ︶`), active track label `緩慢潮汐 · Slow Tide`, `28:42` timer readout, and frosted glass Popover (`睡眠計時器` + Phase 2 `倒數結束後讓電腦進入休眠` toggle + `柔和底噪微調`). |
| 3 | [screen-03-desktop-zen-mode.png](./screen-03-desktop-zen-mode.png) / [html](./screen-03-desktop-zen-mode.html) | `projects/7992789506931160642/screens/859f5b4a8d664983971d96582ec8f14d` | Desktop (`2560×2048`) | **Quiet Rain (`窗邊微雨`)** · Zen Mode (`#7FA99B`) | 15s idle dimming state: header & Control Dock faded to `opacity: 0.12`, orb facial arcs completely dissolved (`opacity: 0`), subtle Moonlit Sage `#7FA99B` ambient glow over `#080A0F`. |
| 4 | [screen-04-mobile-playing.png](./screen-04-mobile-playing.png) / [html](./screen-04-mobile-playing.html) | `projects/7992789506931160642/screens/8b8849c7ae144fc4993a870ac36f8d66` | Mobile (`780×1768`, 390×884 CSS) | **Deep Mist (`深夜微霧`)** · Playing (`#C9A97E`) | Bedside vertical layout with `230px` (`~59vw`) thumb-friendly Breathing Orb, closed sleeping eyes, 3 swipe dot indicators (`● ○ ○`), `深夜微霧 · Deep Mist`, and `≥44px` thumb-zone dock (`29:15`, noise toggle). |
| 5 | [screen-05-mobile-bottom-sheet.png](./screen-05-mobile-bottom-sheet.png) / [html](./screen-05-mobile-bottom-sheet.html) | `projects/7992789506931160642/screens/ad36ffd5bd9e4d9fb270356610a776aa` | Mobile (`780×1768`, 390×884 CSS) | **Slow Tide (`緩慢潮汐`)** · Bottom Sheet (`#7B8CDE`) | Dimmed `200px` sleeping orb behind radial scrim + frosted Bottom Sheet (`24px` top radius, drag handle) containing `柔和底噪微調` (`粉紅噪音` active, `35%` slider) and `睡眠計時器` (`30 分` active). |

---

## Visual Review & Fixes

* **Screen 2 Popover Overlap Fix:** The original Stitch generation (`f6cde6c115ef4e59bca0d520bc645020`) anchored the `320px` dual-section Popover directly over the right edge of the center axis, clipping the `"Tide"` in `• 緩慢潮汐 · Slow Tide`. Screen 2 was edited once via Stitch `edit_screens` (`c9f4465e747e470ca6f708d399b3b750`) to offset the center orb (`-mt-16`) and shift/compact the Popover (`translate-x-[160px]`, `p-4`, `gap-3`), leaving the orb and full track caption completely unobstructed.

---

## Extracted Measurements & Implementation Alignment

Implementers should align layout geometry to these measurements while treating [doc/DESIGN.md](../DESIGN.md) as the canonical source of truth where Stitch's auto-generated Material 3 palette diverges:

### 1. Canvas, Surfaces & Color Normalization

* **Background Ground:** Always use `#080A0F` (`--bg-canvas`, matching Screens 3 & 5). *(Note: Stitch's M3 Tailwind theme in Screens 1, 2, 4 resolved `surface-container-lowest` to `#0c0e13` and `surface` to `#111319`; normalize to `#080A0F` in React/CSS.)*
* **Zero Pure White:** Never use `#FFFFFF`. Normalize text tokens to `#DCE0EA` at `85%` (primary), `52%`–`58%` (secondary), and `30%`–`38%` (muted).
* **Soundscape Accents (`doc/DESIGN.md`):**
  * **Deep Mist:** `#C9A97E` (active pill wash `rgba(201, 169, 126, 0.14)`–`0.15`, outer aura `#C9A97E` → `#6B4E2E`).
  * **Slow Tide:** `#7B8CDE` (as directly applied in Screen 5: `rgba(123, 140, 222, 0.14)` wash, `rgba(123, 140, 222, 0.40)` border, `#7B8CDE` text/thumb; *(Note: Screen 2 used M3 tonal `#b9c3ff` via Tailwind `secondary` — use `#7B8CDE` in production)*).
  * **Quiet Rain:** `#7FA99B` (as directly applied in Screen 3: `rgba(127, 169, 155, 0.14)` wash, `#7FA99B` text/slider, `rgba(52, 84, 75, 0.06)` outer aura).
* **Frosted Glass Surfaces:**
  * **Control Dock:** `rgba(18, 22, 32, 0.72)`, `backdrop-filter: blur(20px)`, `border: 1px solid rgba(220, 224, 234, 0.08)`, `border-radius: 9999px`.
  * **Popover / Bottom Sheet:** `rgba(22, 27, 40, 0.88)`, `backdrop-filter: blur(28px)`, `border: 1px solid rgba(220, 224, 234, 0.08)`.

### 2. Layout & Spatial Dimensions

* **Desktop Outer Frame (Screens 1–3):** `h-screen` / `100dvh`, `overflow-hidden`, `px-9 py-9` (`36px` outer margin, accommodating Phase 2's `36px` top window drag region and `36px` bottom dock offset).
* **Desktop Control Dock:** `max-width: 720px`, height `56px` (`h-14` in Screen 1) with `px-3` / `px-4`, `py-2`, internal `gap-2` to `gap-4`.
* **Desktop Popover (Screen 2):** `width: 320px`, `border-radius: 20px`, `bottom: calc(100% + 12px)` above trigger button, `padding: 16px`–`24px`. In production (`spec.md`), Sleep Timer and Ambient Noise open in separate single-purpose Popovers above their respective buttons, keeping panel height compact and centered over the right trigger cluster without colliding with the orb.
* **Mobile Frame (Screens 4–5):** `px-6` (`24px` horizontal padding), `pt-safe` / `pb-safe`, `pt-4 pb-8`. *(Note: Screen 4's inner flex wrapper omitted `flex-1`, leaving extra empty space below the dock; add `flex-1` / `min-h-dvh` in production so the dock rests cleanly at the bottom thumb zone above safe-area insets.)*
* **Mobile Bottom Sheet (Screen 5):** Full width, `border-radius: 24px 24px 0 0`, `px-6 pt-3 pb-8` + safe-area inset; drag handle `36px × 4px` (`w-9 h-1`) centered with `mb-6`; `32px` (`my-8`) spacing around the `1px` hairline divider (`rgba(220, 224, 234, 0.08)`).
* **Mobile Option Grids (Screen 5):** `grid-cols-3 gap-2.5` (`10px` gap) for both the 3 noise pills and 5 timer pills (`rounded-full`, `min-h-[44px]`).

### 3. Breathing Orb & Micro-Controls

* **Orb Dimensions:**
  * Desktop Idle / Zen: `260px × 260px` (`w-[260px] h-[260px]`).
  * Desktop Playing: `280px × 280px` (`w-[280px] h-[280px]`).
  * Mobile Playing: `230px × 230px` (`59%` of `390px` viewport width; satisfies `≥ 55%`).
  * Mobile Sheet Backdrop: `200px × 200px` outer + `144px × 144px` inner layer.
* **Orb Gradient Rendering:** Follow Screen 3 & Screen 5 (`radial-gradient` layers fading to `rgba(8, 10, 15, 0)` at `100%`) rather than Screen 1/2's `bg-gradient-to-b` inner circle so the orb melts organically into `#080A0F` with zero hard edge.
* **Facial SVG Arcs:** `stroke-width: 1.5`–`1.75`, `stroke-linecap: round`, `rgba(255, 248, 240, 0.42)` / `rgba(220, 224, 234, 0.42)`.
  * Idle: gentle upward crescent arcs.
  * Playing: serene downward-curved closed eyes (`︶ ︶`).
  * Zen Mode: removed / `opacity: 0`.
* **Touch Targets & Sliders:**
  * Every button (`info`, track capsules, mute, timer, noise toggle, timer/noise pills, Phase 2 sleep switch) enforces `min-width: 44px; min-height: 44px` (`w-11 h-11` / `min-h-[44px]`).
  * Volume & Noise Sliders: `3px` (`h-[3px]`) horizontal track inside a `44px` (`h-11`) hit container; `12px × 12px` circular thumb (`14px` in Mobile Bottom Sheet).

### 4. Typography & Zen Dimming

* **Brand Wordmark (`Somi`):** `Manrope`, `20px` (`line-height: 28px`), weight `300`, tracking `0.18em`.
* **Body / Greeting / Track Title:** `14px` (`line-height: 20px`) in Stitch HTML (`15px` desktop greeting in `doc/DESIGN.md`).
* **Labels / Subtitles / Timer Readout:** `12px` (`line-height: 16px`), weight `500` (`11px` track subtitle in `doc/DESIGN.md`), with `font-variant-numeric: tabular-nums` on countdowns (`30:00`, `28:42`, `22:10`, `29:15`) and percentages (`18%`, `35%`).
* **Zen Mode Opacity (Screen 3):** Header and Control Dock at `opacity: 0.12`; orb facial arcs at `opacity: 0`.
