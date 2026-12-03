# Somi 軟體開發規格書（v1.0 定案版）

* **專案名稱：** Somi（擬人化科學助眠音樂應用）
* **文件版本：** v1.0 Final（由 [spec-draft.md](./spec-draft.md) 經設計訪談定案）
* **目標平台：** Phase 1 Web（GitHub Pages，雙端響應式）／ Phase 2 Windows 11 桌面版（Tauri v2）
* **核心定位：** 無需登入、極簡低刺激、結合心理聲學與柔和呼吸動效的夜間助眠夥伴

---

## 1. 產品願景、合規邊界與核心設計原則

Somi 是一位安靜、不打擾的夜間陪伴者，透過無縫的科學助眠音景、輕度擬人微表情與緩慢的視覺呼吸節奏，協助使用者在睡前卸下緊繃感。

* **雙端無負擔體驗：** 開啟即用，無帳號註冊、無廣告、無促銷彈窗。以**桌面沉浸式畫面為主**並完整適配**手機床頭 RWD 體驗**，支援暗處盲操作。
* **聲學科學為本：** 嚴格控制頻譜（衰減 4 kHz 以上高頻）、統一響度與動態包絡、指數級平滑淡入淡出，杜絕任何爆音與突兀聲響。
* **低視覺刺激（Nocturnal Minimalism）：** 以 OLED 友善夜幕黑 `#080A0F` 為底，拒絕純白高對比，搭配 15 秒自動暗化（Zen Mode）與 `prefers-reduced-motion` 無障礙降級。
* **合規紅線（General Wellness）：** 所有文案、關於頁與專案說明一律定位為「放鬆與營造睡眠氛圍」，**禁止宣稱任何醫療、診斷或治療失眠功效**。

---

## 2. 決策總覽（已定案設計基準）

| 面向 | 定案規格 |
| --- | --- |
| **裝置與版面** | 雙端兼顧：桌面沉浸式版面為主 + 手機 RWD 適配；Tauri Win11 為深色無邊框可縮放桌面視窗 |
| **音源策略** | Phase 1 以 Web Audio API 純即時合成完成 MVP（零素材阻塞、秒開）；音訊引擎與 UI 預留預錄 OGG/M4A 音檔非同步載入與混合擴充介面 |
| **底噪微調 UI** | 收納於「音景微調」彈出面板（桌面 Popover / 手機 Bottom Sheet）；提供「無／粉紅／布朗噪音」＋疊加強度滑桿；主音量統一控制整體輸出 |
| **Somi 擬人程度** | 輕度擬人：呼吸光球內含極低對比度細緻微表情線條（待機微睜、播放閉眼陪睡，進入 Zen Mode 後微表情淡隱成純光暈） |
| **介面語系** | 繁體中文為主＋極簡英文副標點綴（品牌 `Somi`、曲目英文副標、`tabular-nums` 倒數數字）；文案集中抽離至 `src/data/copy.ts` 以便日後 i18n |
| **三曲目色票** | 深夜微霧 `#C9A97E`（暖琥珀）／ 緩慢潮汐 `#7B8CDE`（柔靛藍）／ 窗邊微雨 `#7FA99B`（月霧鼠尾草青） |
| **行動鎖屏與 PWA** | Media Session API ＋ 無聲 `<audio>`／MediaStream 保活橋接 ＋ 基礎 Web App Manifest（不主動彈安裝橫幅） |
| **前端技術棧** | React + TypeScript + Vite + Tailwind CSS + GSAP（光球採多層 SVG + CSS 徑向漸層，不使用 WebGL） |
| **Phase 2 必備** | 深色無邊框自訂標題列、右下角系統匣、計時結束自動休眠電腦（單次生效防誤觸）、系統媒體鍵；全數經 `src/platform/adapter.ts` 隔離 |

---

## 3. 系統架構與技術選型

前端採純靜態單頁架構（Static SPA），所有音訊運算與偏好設定皆於用戶端執行，透過單一程式碼庫同時支援 GitHub Pages 與 Tauri v2。

| 技術層級 | 定案選型 | 選型理由 |
| --- | --- | --- |
| **建置工具** | Vite + TypeScript（Strict） | GitHub Pages 與 Tauri v2 官方最佳搭配，設定 `base: './'` 確保跨環境相對路徑相容 |
| **前端框架** | React + Tailwind CSS | 元件結構清晰，能將 Stitch MCP 設計稿無痛轉化為可維護元件 |
| **動效與渲染** | GSAP + SVG / CSS Radial Gradients | 精準控制 4s/6s 呼吸緩動與交叉過渡；相較 WebGL 極低耗電且易壓在 300 KB 預算內 |
| **音訊引擎** | Web Audio API（模組化雙軌介面） | 支援即時合成器（Phase 1）與可插拔的 `AudioBufferSourceNode` 預錄音檔解碼（未來擴充）、平滑淡出與低通濾波 |
| **本地儲存** | `localStorage`（key: `somi_prefs_v1`） | 免登入還原偏好設定，具 schema 版本驗證與損毀自動回退機制 |
| **自動化測試** | Vitest（+ Testing Library 視需要） | 驗證睡眠計時器、淡出排程、音訊引擎狀態機、偏好讀寫與時段問候邏輯 |
| **CI/CD 部署** | GitHub Actions → GitHub Pages | 推送自動執行 typecheck、unit test、production build 與靜態發布 |
| **Phase 2 桌面封裝** | Tauri v2（Rust + WebView2） | 原生系統匣、無邊框視窗、系統休眠指令與本地打包，體積小於 15 MB |

---

## 4. 功能規格規劃

### 4.1 階段功能對照表

| 功能模組 | Phase 1：Web MVP（GitHub Pages） | Phase 2：Win11 桌面版（Tauri v2） |
| --- | --- | --- |
| **核心播放** | 3 首即時合成科學助眠音景、永不重複無縫播放、1.5s 平滑啟停與切曲交叉淡化 | 同左，原生獨立執行、完全離線可用 |
| **音景微調** | 單一主音量滑桿 ＋ 彈出面板微調「無／粉紅／布朗噪音」與疊加強度 | 保留並支援系統實體媒體鍵控制 |
| **睡眠計時器** | 15 / 30 / 45 / 60 分鐘與無限播放，最後 60 秒指數曲線淡出 | 計時器面板啟用「倒數結束後讓電腦進入休眠」單次開關 |
| **擬人陪伴** | 輕度擬人呼吸光球（睜眼待機／閉眼播放）＋ 4 時段溫和問候語 | 支援右下角系統匣（System Tray）快速開關與還原視窗 |
| **夜間防干擾** | 播放閒置 15 秒自動進入 Zen Mode（UI 淡出至 ~12%、微表情淡隱） | 支援 Windows 11 深色無邊框自訂標題列與最小化至系統匣 |
| **行動端體驗** | RWD 佈局、Bottom Sheet 抽屜、光球左右滑動切曲、Media Session 與 Manifest | — |

### 4.2 三首精選助眠音景（Curated Soundscapes）

| ID | 中文名稱 | 英文副標 | 氛圍強調色 | 聲學與合成特徵 |
| --- | --- | --- | --- | --- |
| `deep-mist` | 深夜微霧 | Deep Mist | 暖琥珀 `#C9A97E` | 無拍子溫暖低頻長音（失諧雙正弦／三角波 Drone）＋低通濾波柔和粉紅霧聲，適合思緒繁雜時使用 |
| `slow-tide` | 緩慢潮汐 | Slow Tide | 柔靛藍 `#7B8CDE` | 約 55 BPM（或同步呼吸緩慢 LFO 調變）的極柔和海浪起伏包絡，搭配溫暖和聲泛音引導心率放慢 |
| `quiet-rain` | 窗邊微雨 | Quiet Rain | 月霧鼠尾草青 `#7FA99B` | 多層帶通／低通濾波雨聲紋理＋極慢起音（Slow Attack）低音域五聲音階環境和弦，遮蔽外界雜音 |

### 4.3 智慧啟停、交叉淡化與睡眠計時器

* **啟動解鎖：** 遵循瀏覽器 Autoplay 政策，`AudioContext` 初始為 `suspended`，於使用者首次點擊光球或操作播放鍵時執行 `resume()`。
* **平滑啟停與切曲：**
  * 播放淡入：`1.5s` 平滑漸強。
  * 暫停淡出：`1.5s` 平滑衰減至靜音後掛起節點，避免爆音（Click/Pop）。
  * 曲目切換：`1.5s` 音訊交叉淡入淡出（Crossfade），與 UI 強調色 `1.2s` 過渡同步。
* **睡眠計時器（15 / 30 / 45 / 60 分鐘 / 無限）：**
  * 最後 `60 秒` 啟動 `GainNode.exponentialRampToValueAtTime`（安全下限 `0.0001` 後歸零）進行指數衰減。
  * 若剩餘時間本身小於 60 秒或使用者提前取消，立即取消既有排程（`cancelScheduledValues`）並恢復目標音量。
  * 倒數歸零後進入 **Timer Completed** 狀態，停止音訊輸出並顯示靜謐晚安畫面。
* **Phase 2 自動休眠防誤觸規範：**
  * 「倒數結束後讓電腦進入休眠」開關僅在 Tauri 環境顯示，且**不寫入永久偏好**（採單次生效，每次重新開啟或完成一次倒數即自動重置為關閉）。
  * 啟用時於計時器倒數旁顯示極低調的睡眠提示圖示，避免使用者忘記已勾選。

### 4.4 免登入偏好儲存（`localStorage`）

儲存鍵值為 `somi_prefs_v1`，結構如下（讀取失敗或格式不符時安全回退預設值）：

```ts
interface SomiPreferencesV1 {
  version: 1;
  trackId: 'deep-mist' | 'slow-tide' | 'quiet-rain';
  masterVolume: number;       // 0.0 ~ 1.0，預設 0.65
  noiseType: 'off' | 'pink' | 'brown'; // 預設 'off'
  noiseLevel: number;         // 0.0 ~ 1.0（疊加比例），預設 0.35
  timerMinutes: 15 | 30 | 45 | 60 | null; // null 代表無限播放，預設 30
}
```

---

## 5. 聲學與音訊工程規格

### 5.1 聲學處理基準

* **頻譜保護：** 主匯流排統一串接低通濾波器（`BiquadFilterNode`, `lowpass`, 截止頻率約 `3.5–4.0 kHz`, 溫和斜率），衰減刺耳高頻並保留溫暖中低頻。
* **響度一致性：** 三首合成曲目與底噪疊加經由內部校準增益（Trim Gain）與柔和峰值限制（`DynamicsCompressorNode` 作為安全防削波保護），目標體感響度約 `-16` 至 `-18 LUFS`，杜絕切歌音量跳動與數位削波（`> -1.5 dBTP`）。
* **動態包絡：** 禁止任何瞬態敲擊聲；所有合成和弦與切換均採慢起音（Slow Attack ≥ 1.2s）與長釋音（Long Release ≥ 2.5s）。

### 5.2 雙軌可擴充音訊架構（Phase 1 合成 + 未來預錄介面）

```text
[ TrackSource (SynthTrackSource | AudioFileTrackSource) ] ──┐
                                                             ├─▶ [ Lowpass + Safety Limiter ] ─▶ [ MasterGain (Timer + Volume) ] ─▶ Destination
[ NoiseGenerator (Off | Pink | Brown) ] ─▶ [ NoiseGain ] ───┘                                                                     └─▶ (Mobile Keep-Alive Bridge)
```

* **Phase 1（`SynthTrackSource`）：** 使用 Web Audio 振盪器、濾波噪音緩衝區（循環長度 ≥ 4 秒以消除週期感）與慢速 LFO 即時合成 3 首音景。
* **未來擴充介面（`AudioFileTrackSource`）：** 介面預先定義 `prepare(): Promise<void>` 與 `onLoadProgress(ratio: number)`，支援未來替換為預錄 **OGG (Opus/Vorbis)** ＋ Safari 備援 **M4A (AAC)** 透過 `AudioBufferSourceNode` 無縫循環，且自動驅動 UI 的 Loading 狀態。

### 5.3 行動端鎖屏播放與 PWA

* **Media Session API：** 播放時更新 `navigator.mediaSession.metadata`（顯示「Somi — 曲目名稱」與專屬視覺圖示）並綁定 `play`、`pause`、`previoustrack`、`nexttrack` 動作，支援鎖屏與耳機線控。
* **背景保活機制：** 搭配極低資源的無聲 `<audio>` 循環或 `MediaStreamAudioDestinationNode` 橋接，盡力避免 iOS Safari / Android Chrome 在鎖屏後暫停 `AudioContext`。（若特定系統版本仍限制純 Web 合成背景執行，將於專案文件中明確說明此為平台級限制。）
* **基礎 PWA Manifest：** 提供 `manifest.webmanifest` 與深色啟動圖標，支援使用者自行加入主畫面全螢幕啟動；不彈出安裝推廣橫幅。

---

## 6. UI/UX 互動與動效規範

詳細視覺 Token、元件尺寸、色票與 5 張 Stitch 畫面藍圖請見 [DESIGN.md](./DESIGN.md)。本節定義互動邏輯與行為規格：

### 6.1 五大介面狀態與轉換

| 狀態 | 視覺與光球表現 | 使用者互動行為 |
| --- | --- | --- |
| **Idle（待機）** | 光球靜止微亮，微表情雙眼輕睜；上方顯示時段問候，光球下方輕提示「輕觸光球開始陪伴」 | 點擊光球或按 `Space` 淡入播放；可先切換曲目預覽氛圍色、設定計時與底噪 |
| **Playing（播放中）** | 光球以 4s 吸氣／6s 吐氣節律呼吸，雙眼緩緩閉合；底部顯示控制列與倒數剩餘時間 | 點擊光球或 `Space` 暫停；15 秒無任何輸入自動進入 Zen Mode |
| **Zen Mode（15s 暗化）** | 上方文字與底部控制列淡出至 `12%` 透明度；光球微表情淡隱至 `0%`，僅保留純呼吸光暈 | **移動滑鼠或點擊空白處僅以 0.6s 喚醒 UI（不中斷音訊）**；直接點擊光球本身仍可立即暫停 |
| **Loading（預錄預留態）** | 光球外緣呈現緩慢柔和的同心波紋脈動，不使用旋轉 Spinner | 音檔非同步載入完成後自動平滑接續進入 Playing |
| **Timer Completed** | 60 秒指數淡出歸零後，光球柔和回落至微弱餘暉，顯示靜謐晚安句（如「願你有個安穩的夜晚」） | 單擊光球即可重新以相同設定開始播放 |

### 6.2 暗處盲操作、快捷鍵與手勢

* **觸控熱區：** 中央光球點擊區桌面 `≥ 240px × 240px`、手機 `≥ 50vw`；底部控制列所有按鈕觸控高度 `≥ 44px`。
* **桌面鍵盤快捷鍵：**
  * `Space`：播放／暫停
  * `←` / `→`：切換上一首／下一首曲目
  * `↑` / `↓`：微調主音量（每次 `±5%`）
  * `M`：靜音／解除靜音
  * `Z`：手動立即進入或退出 Zen Mode
  * `Esc`：關閉目前開啟的 Popover／關於彈窗
* **手機手勢：** 於中央光球區左右輕滑（水平位移 ≥ 48px）直接切換上一首／下一首，免於在暗處精準點按小膠囊。

### 6.3 時段問候語規則

依本機時間分 4 個時段，於進入頁面或切換跨時段時由 `src/data/copy.ts` 挑選一句柔和短句（不主動彈通知）：
* **日間（06:00–17:59）：** 例如「午後的喧囂先放一邊，讓 Somi 陪你片刻喘息。」
* **傍晚（18:00–21:59）：** 例如「今天辛苦了，把白天的思緒慢慢收起來吧。」
* **深夜（22:00–01:59）：** 例如「已經很晚了，讓 Somi 陪你把節奏放慢。」
* **凌晨（02:00–05:59）：** 例如「夜還很深，不用急著睡著，我會安靜陪著你。」

### 6.4 GSAP 動效與無障礙降級

* **進場動畫：** `gsap.fromTo`（`power2.out`, `0.8s`），微幅上浮 `12px` 淡入。
* **呼吸光球時間軸：** 循環 `gsap.timeline`，`4s` 吸氣緩慢放大（`scale: 1 → 1.07`、光暈半徑柔和擴張）＋ `6s` 吐氣緩慢收縮（`scale: 1.07 → 1`），緩動採 `sine.inOut`（6 次／分鐘副交感放鬆節律）。
* **微表情切換：** 播放時眼部弧線以 `0.8s` 平滑閉合；進入 Zen Mode 時表情群組於 `1.2s` 淡出至 `opacity: 0`。
* **曲目氛圍過渡：** `1.2s`（`power3.inOut`）平滑過渡背景徑向環境光與光球漸層色相。
* **減弱動態（`prefers-reduced-motion: reduce`）：** 停用所有縮放、位移與波紋擴散，僅保留極緩慢的透明度呼吸變化（`opacity: 0.85 ↔ 1.0`）。

### 6.5 合規關於彈窗與 Phase 2 UI 預留

* **關於／合規彈窗：** 畫面右上角（或手機頂部右側）保留極低存在感的資訊圖示 `i`（預設透明度 40%），點擊展開極簡彈窗說明 Somi 聲學原理、快捷鍵提示與 General Wellness 免責聲明。
* **Phase 2 無邊框視窗預留：** 桌面版頂部保留 `36px` 視覺呼吸空間；Web 環境下不顯示任何視窗按鈕，Tauri 環境下由 `platformAdapter.isDesktop` 啟用拖曳區（`data-tauri-drag-region`）與極簡「縮至系統匣／最小化／關閉」按鈕。

---

## 7. 非功能性需求與效能標準

* **背景極致省電（必備）：** 監聽 `document.visibilitychange`。分頁隱藏、視窗縮小或螢幕關閉時，立即呼叫 `gsap.globalTimeline.pause()` 停止所有視覺渲染與動畫運算，同時確保 Web Audio 音訊持續流暢輸出；返回可見時無縫 `resume()`。
* **載入體積控制：** Phase 1 核心前端（React + Tailwind + GSAP + AudioEngine）經 Vite 打包壓縮（gzip）後總體積控制在 **300 KB 以內**。
* **跨階段架構隔離：** 禁止寫死絕對網域路徑；所有與作業系統相關的功能（視窗控制、系統匣、電腦休眠、原生媒體鍵）統一透過 `src/platform/adapter.ts` 介面注入 `WebAdapter`（Phase 1）或 `TauriAdapter`（Phase 2）。

---

## 8. 建議專案目錄結構與開發里程碑

```text
Somi/
├── doc/
│   ├── spec-draft.md               # 原始草案（歷史留存）
│   ├── spec.md                     # 本定案規格書
│   └── DESIGN.md                   # Stitch MCP 設計系統與 5 畫面藍圖
├── public/
│   ├── manifest.webmanifest        # PWA Manifest
│   └── icons/                      # 深色夜間圖示（供瀏覽器／主畫面／Media Session）
├── src/
│   ├── audio/
│   │   ├── types.ts                # TrackSource 雙軌介面（合成／預錄預留）
│   │   ├── AudioEngine.ts          # Web Audio 主引擎（啟停、交叉淡化、低通、限幅）
│   │   ├── NoiseGenerator.ts       # 即時粉紅／布朗噪音合成器
│   │   ├── SleepTimer.ts           # 計時狀態機與最後 60s 指數淡出協調
│   │   ├── MobileKeepAlive.ts      # Media Session + 行動鎖屏音訊保活
│   │   └── synths/                 # 3 首曲目的即時合成音景模組
│   ├── components/
│   │   ├── TitleBar.tsx            # Phase 2 Tauri 無邊框自訂標題列（Web 隱藏）
│   │   ├── GreetingHeader.tsx      # 品牌字標、時段問候與「關於」入口
│   │   ├── BreathingOrb.tsx        # Somi 呼吸光球、輕度擬人 SVG 與 GSAP 動畫
│   │   ├── ControlDock.tsx         # 底部極簡控制列（曲目、主音量、計時、微調）
│   │   ├── SoundscapePanel.tsx     # 底噪微調 Popover / Bottom Sheet
│   │   ├── SleepTimerPanel.tsx     # 睡眠計時器 Popover / Bottom Sheet（預留休眠開關）
│   │   └── AboutModal.tsx          # 合規聲明（General Wellness）與快捷鍵說明
│   ├── data/
│   │   ├── tracks.ts               # 3 首曲目中英名稱、色票與合成參數
│   │   └── copy.ts                 # 集中化繁中文案與 4 時段問候語庫
│   ├── hooks/
│   │   ├── useZenMode.ts           # 15 秒閒置偵測與喚醒邏輯
│   │   ├── usePreferences.ts       # somi_prefs_v1 讀寫與安全回退
│   │   └── useShortcuts.ts         # 鍵盤快捷鍵與行動手勢
│   ├── platform/
│   │   └── adapter.ts              # WebAdapter / 未來 TauriAdapter 橋接介面
│   └── App.tsx
├── src-tauri/                      # Phase 2 引入 Tauri v2 後產生
└── .github/workflows/
    └── deploy.yml                  # CI（typecheck + vitest）與 GitHub Pages 自動部署
```

### 開發與設計里程碑（Roadmap）

1. **Milestone 0 — UI 設計定案（Stitch MCP）：** 依 [DESIGN.md](./DESIGN.md) 建立 Somi Design System，生成 5 張桌面＋手機核心畫面並確認最終視覺方向。
2. **Milestone 1 — 音訊與狀態核心（1 週）：** 建立 Vite + React + TS + Tailwind 專案骨架，實作 Web Audio 即時合成 3 首音景、底噪疊加、1.5s 交叉淡化、60s 計時淡出與 Vitest 單元測試。
3. **Milestone 2 — 夜間 UI、動效與 Web 上線（1–2 週）：** 依 Stitch 設計稿實作雙端響應式介面、輕度擬人呼吸光球（GSAP）、Zen Mode、`visibilitychange` 省電暫停、Media Session 保活與 GitHub Pages 自動部署。
4. **Milestone 3 — Tauri v2 Windows 11 桌面封裝（1 週）：** 初始化 Tauri v2，實作 `TauriAdapter`（無邊框視窗、系統匣、單次生效自動休眠、系統媒體鍵）並打包 Win11 `.msi` / `.exe`。
