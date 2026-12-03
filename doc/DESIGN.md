# Somi — Design System Specification (`DESIGN.md`)

> **Style Direction:** Nocturnal Minimalism × Soft Companion Presence
> **Target Platforms:** Desktop Web & Windows 11 Desktop (Tauri v2) + Mobile Web (Responsive Bedside Use)
> **Primary Language:** Traditional Chinese (`繁體中文`) with subtle English brand & track subtitles

---

## 1. Visual Philosophy & Mood

Somi is a quiet nocturnal sleep companion—not a utilitarian media player and not a bright wellness dashboard. Every pixel is designed for dark-room bedside use where eye strain must approach zero.

* **Ultra-Low Luminance Canvas:** OLED-friendly near-black ground (`#080A0F`). Pure white (`#FFFFFF`) and high-saturation neons are strictly forbidden.
* **Organic Light over Hard Borders:** Depth is communicated through soft ambient radial glow, subtle frosted translucency, and generous breathing room—never harsh 1px high-contrast boxes or heavy drop shadows.
* **Blind-Operation Ergonomics:** Huge central touch target (the Breathing Orb), generous ≥ 44px controls, low visual density, zero clutter.
* **Subtle Anthropomorphism:** Inside the central luminous orb sit ultra-delicate, low-contrast sleeping/waking eye arcs—warm and human when awake, serenely closed when playing, completely dissolved into pure ambient light during Zen Mode.

---

## 2. Color System & Semantic Tokens

### 2.1 Base Dark Surfaces

| Token | Hex / Value | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#080A0F` | Primary full-bleed nocturnal background (OLED black-navy) |
| `--bg-surface-1` | `rgba(18, 22, 32, 0.72)` | Floating Control Dock pill, subtle frosted cards (`backdrop-filter: blur(20px)`) |
| `--bg-surface-2` | `rgba(22, 27, 40, 0.88)` | Popover & Mobile Bottom Sheet surface (`backdrop-filter: blur(28px)`) |
| `--border-hairline` | `rgba(220, 224, 234, 0.08)` | Ultra-subtle glass edge highlight |
| `--border-active` | `rgba(220, 224, 234, 0.18)` | Selected capsule / focus ring |

### 2.2 Text Hierarchy (Never Pure White)

| Token | Value | Usage |
| --- | --- | --- |
| `--text-primary` | `rgba(220, 224, 234, 0.85)` (`#DCE0EA` @ 85%) | Brand mark, primary greeting, active track title, timer readout |
| `--text-secondary` | `rgba(220, 224, 234, 0.52)` | English track subtitles, helper hints, inactive controls |
| `--text-muted` | `rgba(220, 224, 234, 0.30)` | Corner info icon (`i`), subtle metadata, inactive labels |

### 2.3 Three Soundscape Accent Themes (Low-Blue-Light Palette)

Each soundscape shifts the ambient background aura, the Breathing Orb core glow, and active control accents over a smooth `1.2s` transition:

| Soundscape | Primary Accent | Soft Aura Glow (12%–22% opacity) | Mood & Role |
| --- | --- | --- | --- |
| **深夜微霧 · Deep Mist** | Warm Amber `#C9A97E` | `#C9A97E` → `#6B4E2E` | Default / lowest blue light, warm enveloping drone |
| **緩慢潮汐 · Slow Tide** | Soft Indigo `#7B8CDE` | `#7B8CDE` → `#374480` | Deep oceanic calm, slow rhythmic tide |
| **窗邊微雨 · Quiet Rain** | Moonlit Sage `#7FA99B` | `#7FA99B` → `#34544B` | Quiet rainy window light, tranquil organic green-teal |

### 2.4 Stitch Design System Seed Mapping

* **Color Mode:** `DARK`
* **Color Variant:** `FIDELITY`
* **Custom / Primary Color:** `#C9A97E` (Warm Amber)
* **Secondary Color:** `#7B8CDE` (Soft Indigo)
* **Tertiary Color:** `#7FA99B` (Moonlit Sage)
* **Neutral Base:** `#080A0F` (Nocturnal Canvas)

---

## 3. Typography System

Harmonious pairing of clean geometric Latin sans-serif with refined Traditional Chinese readability:

* **Headline / Brand Font (Stitch: `MANROPE`):** `'Manrope', 'Noto Sans TC', sans-serif` — soft geometric warmth for `Somi` wordmark & English track subtitles.
* **Body & UI Font (Stitch: `NOTO_SANS`):** `'Noto Sans TC', 'Noto Sans', sans-serif` — crisp Traditional Chinese legibility at low contrast in dim light.
* **Numeric / Timer Font (Stitch: `INTER`):** `'Inter', 'Noto Sans TC', sans-serif` with `font-variant-numeric: tabular-nums` so countdown digits (`29:48`) never jitter horizontally.

| Level | Size (Desktop / Mobile) | Weight | Line Height | Tracking | Usage |
| --- | --- | --- | --- | --- | --- |
| `brand-wordmark` | `20px` / `18px` | `300` (Light) | `1.2` | `0.18em` | Top `Somi` brand signature |
| `greeting-body` | `15px` / `14px` | `300` (Light) | `1.65` | `0.04em` | Single-line nocturnal greeting |
| `track-title` | `14px` / `14px` | `400` (Regular) | `1.3` | `0.03em` | Track capsule primary label (`深夜微霧`) |
| `track-subtitle` | `11px` / `11px` | `400` (Regular) | `1.2` | `0.08em` | Subtle English subtitle (`Deep Mist`) |
| `timer-readout` | `13px` / `13px` | `400` (Regular) | `1.0` | `0.06em` | Tabular countdown (`29:48`) |
| `panel-heading` | `13px` / `14px` | `500` (Medium) | `1.4` | `0.04em` | Popover / Bottom Sheet section title |
| `hint-caption` | `12px` / `12px` | `300` (Light) | `1.5` | `0.04em` | Orb interaction hint (`輕觸光球開始陪伴`) |

---

## 4. Layout, Spacing & Elevation

### 4.1 Single-Screen Spatial Architecture (`100dvh`, Zero Scroll)

```text
┌──────────────────────────────────────────────────────────┐
│  [36px top safe / Phase 2 Tauri frameless drag region]   │
│         Somi                                      (i)    │  ← Top: Brand + Info
│         已經很晚了，讓 Somi 陪你把節奏放慢。               │  ← Gentle time-aware greeting
│                                                          │
│                                                          │
│                     ╭─────────╮                          │
│                    │  ◠   ◠  │  ← Breathing Orb         │  ← Center: Primary focus
│                     ╰─────────╯     & Play/Pause Hitbox  │     (≥ 240px desktop /
│                   輕觸光球開始陪伴                         │      ≥ 50vw mobile)
│                                                          │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │ (深夜微霧) 緩慢潮汐 窗邊微雨  |  🔊 ━━━●──  | ⏱ 30:00 | ≋ │  │  ← Bottom: Floating
│  └────────────────────────────────────────────────────┘  │     Control Dock
└──────────────────────────────────────────────────────────┘
```

* **Desktop Layout (`≥ 768px`):** Full-bleed centered composition with generous negative space (≥ 65% open nocturnal canvas). Floating glass Control Dock centered at bottom (`margin-bottom: 36px`, `max-width: 720px`). Popovers anchor smoothly `12px` above their trigger button.
* **Mobile Layout (`< 768px`):** Vertical bedside canvas (`100dvh` with `safe-area-inset` padding). Central Breathing Orb positioned slightly above vertical center (`44%` height) for comfortable thumb reach. Compact single-column or 2-row floating Control Dock at bottom (`padding: 16px`), with swipeable orb region for track switching and full-width rounded Bottom Sheets (`border-radius: 24px 24px 0 0`) for Timer & Noise controls.

### 4.2 Roundness & Shape Tokens

* **Stitch Roundness:** `ROUND_TWELVE` (Panels & Popovers: `16px`–`20px`; Mobile Bottom Sheet top corners: `24px`; Control Dock, Track Capsules, Slider Tracks & Orb: `9999px` full pill/circle).
* **Spacing Scale:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`.
* **Minimum Touch Target:** Every interactive button must be at least `44px × 44px`.

---

## 5. Signature Components

### 5.1 Somi Breathing Orb (Central Focal Element)

* **Visual Construction:** Multi-layered soft radial gradients (inner luminous core + mid diffused halo + wide atmospheric ambient glow fading seamlessly into `#080A0F`). No harsh ring strokes.
* **Light Anthropomorphism (Ultra-Minimal Facial Arcs):**
  * Drawn as ultra-fine rounded SVG strokes (`1.5px`–`2px` stroke, `stroke-linecap: round`, color `rgba(255, 248, 240, 0.42)`).
  * **Idle / Awake State:** Two gentle soft open-dot or calm crescent arcs suggesting quiet attentiveness; subtle warm pulse on hover.
  * **Playing / Resting State:** Two serene downward-curved closed-eye sleeping arcs (`︶   ︶`), gently rising and falling with the `4s inhale / 6s exhale` breathing cycle.
  * **Zen Mode State:** Facial arcs dissolve completely (`opacity: 0`), leaving only a dim, softly pulsing pure light orb so zero figure-ground focus keeps the user awake.
  * **Loading Reserve State:** Concentric ultra-soft outer ripple pulse around the orb (no spinning loader).
  * **Timer Completed State:** Softly dimmed ember halo (`opacity: 0.35`) with serene goodnight caption below.

### 5.2 Floating Control Dock

A sleek, low-contrast frosted glass pill (`background: rgba(18, 22, 32, 0.72)`, `border: 1px solid rgba(220, 224, 234, 0.08)`, `border-radius: 9999px`):

1. **Track Selector (3 Capsules):** `深夜微霧` / `緩慢潮汐` / `窗邊微雨` — active pill gets a faint tinted wash (`14%` of active track accent) and subtle accent text glow; inactive labels stay muted. On mobile, displays either compact 3-segment pill strip or active track pill with subtle left/right dot indicators matching orb swipe.
2. **Master Volume Slider:** Thin `3px` horizontal track (`rgba(220, 224, 234, 0.14)`), active fill tinted with current track accent, soft `12px` circular thumb with subtle glow; paired with low-contrast mute speaker icon.
3. **Sleep Timer Trigger:** Minimal moon/clock icon + tabular countdown badge when active (e.g., `29:48`, or `∞` when infinite).
4. **Ambient Noise Mixer Trigger:** Minimal wave/grain icon with a subtle accent dot indicator when Pink or Brown noise is active.

### 5.3 Popover (Desktop) & Bottom Sheet (Mobile)

* **Sleep Timer Panel:**
  * Segmented pill choices: `15 分` / `30 分` / `45 分` / `60 分` / `無限`.
  * Subtle caption: `最後 60 秒指數級柔和淡出`.
  * **Phase 2 Tauri Reserve Row (Desktop Spec Illustration):** Separated by a hairline divider, a muted toggle switch: `倒數結束後讓電腦進入休眠` with helper note `僅本次生效（防誤觸）` (hidden in Web build, shown in Tauri Win11 build).
* **Ambient Noise Panel (`柔和底噪微調`):**
  * 3-option pill selector: `關閉` / `粉紅噪音` / `布朗噪音`.
  * Single fine blend slider: `底噪疊加比例` (`0%–100%`), dimmed/disabled when `關閉` is selected.
  * Subtle note: `由主音量統一控制整體大小`.

### 5.4 Phase 2 Frameless Window Header (Desktop Reserve)

* Top `36px` transparent drag region.
* On Web: completely invisible (pure open breathing space).
* On Tauri Win11: ultra-low-opacity (`35%`, `75%` on hover) minimalist monochrome icons at top-right: minimize-to-tray, minimize, close—never a bright white or high-contrast native titlebar.

### 5.5 General Wellness Info Modal (`i`)

* Triggered by a discreet `i` button at top-right (`opacity: 0.35`).
* Compact dark glass modal showing: Somi's acoustic design approach, desktop keyboard shortcuts cheat sheet, and the required General Wellness disclaimer (`本應用僅提供放鬆與營造睡眠氛圍之用，非醫療器材，亦不具診斷或治療失眠之功效。`).

---

## 6. Motion & Zen Mode Design Rules

| Interaction | Motion Spec | Purpose |
| --- | --- | --- |
| **Initial Entrance** | `0.8s`, `power2.out`, `y: 12 → 0`, `opacity: 0 → 1` | Calm night-curtain arrival |
| **Breathing Cycle** | `4s` inhale (`scale: 1 → 1.07`) + `6s` exhale (`scale: 1.07 → 1`), `sine.inOut` | Guides 6 breaths/min parasympathetic relaxation |
| **Theme Crossfade** | `1.2s`, `power3.inOut` ambient radial glow & accent tint transition | Synchronized with 1.5s audio crossfade |
| **Zen Mode Dimming** | Triggered after `15s` idle while playing: Header & Dock fade to `opacity: 0.12`, Orb facial lines fade to `opacity: 0` (`1.4s`). Wake gently in `0.6s` on pointer/touch movement | Eliminates screen glare without breaking audio |
| **Reduced Motion** | Disable scale & translate; keep gentle `opacity: 0.85 ↔ 1.0` glow pulse only | Accessibility compliance |

---

## 7. Stitch MCP Screen Blueprints (5 Target Screens)

When generating UI via Stitch MCP, create a single project using this Design System (`DARK`, `#C9A97E` primary, `#7B8CDE` secondary, `#7FA99B` tertiary, `#080A0F` neutral, `MANROPE` + `NOTO_SANS` + `INTER`, `ROUND_TWELVE`) and generate these **5 screens** to cover all themes, states, overlays, and viewports:

1. **Screen 1 — Desktop: Idle State (`深夜微霧 · Deep Mist`, Warm Amber `#C9A97E`)**
   * `deviceType: DESKTOP`
   * Full nocturnal canvas (`#080A0F`), top `Somi` wordmark + discreet `i` icon, gentle greeting `「已經很晚了，讓 Somi 陪你把節奏放慢。」`.
   * Center: Soft warm-amber glowing Breathing Orb with ultra-delicate open-resting eye curves, quiet caption below: `輕觸光球開始陪伴`.
   * Bottom: Frosted dark glass floating Control Dock with 3 track capsules (`深夜微霧` active in warm amber tint, `緩慢潮汐`, `窗邊微雨`), thin volume slider, `30:00` timer button, and ambient noise mixer icon.

2. **Screen 2 — Desktop: Playing + Open Popover (`緩慢潮汐 · Slow Tide`, Soft Indigo `#7B8CDE`)**
   * `deviceType: DESKTOP`
   * Background radial aura shifted to calm low-saturation Soft Indigo `#7B8CDE`.
   * Center: Expanded breathing orb with serene closed sleeping eye arcs (`︶   ︶`), gently glowing; subtle active playback label `緩慢潮汐 · Slow Tide`.
   * Bottom: Control Dock with `緩慢潮汐` active, countdown running (`28:42`), and a refined frosted glass **Popover** anchored above the right controls showing **睡眠計時器** (`15 分 / 30 分 / 45 分 / 60 分 / 無限` + Phase 2 subtle toggle `倒數結束後讓電腦進入休眠（僅本次生效）`) and/or **柔和底噪微調** (`關閉 / 粉紅噪音 / 布朗噪音` + blend slider) cleanly organized with generous dark whitespace.

3. **Screen 3 — Desktop: Zen Mode Dimmed (`窗邊微雨 · Quiet Rain`, Moonlit Sage `#7FA99B`)**
   * `deviceType: DESKTOP`
   * Ultra-dark meditative state demonstrating 15-second auto-dimming.
   * Background aura in soft Moonlit Sage `#7FA99B` at very low luminance.
   * Center: Pure softly breathing luminous orb with **facial lines completely dissolved**—just quiet, organic translucent light in the dark.
   * Top header and bottom Control Dock faded to ~12% whisper-level opacity, proving zero light-pollution bedside aesthetics.

4. **Screen 4 — Mobile: Playing State (`深夜微霧 · Deep Mist`, Warm Amber `#C9A97E`)**
   * `deviceType: MOBILE`
   * Bedside vertical phone screen (`#080A0F`), top `Somi` wordmark, discreet `i` icon, and soft 1-line greeting.
   * Center-upper focus: Large blind-operation warm-amber Breathing Orb (≥ 55% viewport width) with serene closed sleeping eyes; subtle swipe dot indicators underneath (`● ○ ○`) and `深夜微霧 · Deep Mist`.
   * Bottom thumb-zone: Ergonomic dark glass floating dock with comfortable ≥ 44px touch targets for volume slider, `29:15` timer pill, and ambient noise toggle.

5. **Screen 5 — Mobile: Bottom Sheet Controls (`緩慢潮汐 · Slow Tide`, Soft Indigo `#7B8CDE`)**
   * `deviceType: MOBILE`
   * Upper viewport shows dimmed Soft Indigo sleeping Breathing Orb behind a soft nocturnal backdrop.
   * Lower viewport shows a sleek rounded frosted dark glass **Bottom Sheet** (`24px` top radius, subtle drag handle) containing two clean, airy sections:
     * **柔和底噪微調**：pill selector (`關閉` / `粉紅噪音` / `布朗噪音` with `粉紅噪音` active in Soft Indigo) + sleek blend slider (`35%`).
     * **睡眠計時器**：pill grid (`15 分` / `30 分` / `45 分` / `60 分` / `無限` with `30 分` selected) + calm note `最後 60 秒漸進淡出`.
