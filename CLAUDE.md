# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案概要

Somi：紙雕立體書風格的台灣夜晚入睡陪伴 Web App（React 19 + Vite + TypeScript + Tailwind v4，部署到 GitHub Pages）。所有音樂都以 Web Audio 即時合成，不使用任何音檔。

文件權威順序：產品定位看 `PRODUCT.md`，視覺與互動規格看 `doc/DESIGN.md`，現行功能的規格與工單在 `.scratch/three-desk-world/`（three.js 紙藝桌面，表現層）與 `.scratch/papercraft-night-world/`（行為面：音樂、計時、偏好、快捷鍵）。`doc/spec.md` 與 `doc/design/` 是第一版「呼吸光球」MVP 的產物，與上述文件衝突時以上述文件為準。

## 指令

- `npm run dev`、`npm run build`、`npm run typecheck`、`npm test`
- 單一測試檔：`npx vitest run src/audio/music/sleepArc.test.ts`；單一案例再加 `-t "<名稱片段>"`
- `npm run check-size` 讀的是 `dist/`，要先 build；首頁產物上限 300 KB gzip。
- `npm run icons`：App 圖示的唯一圖稿是 `scripts/somi-icon.mjs`（書封上的 Somi），此指令產生 `public/icons/` 的 favicon.svg 與各尺寸 PNG（含 iOS apple-touch-icon、Android maskable）。改圖後執行並提交產物，CI 不會產生圖示。
- CI（`.github/workflows/deploy.yml`，Node 24）依序跑 typecheck → test → build → check-size；push 到 main 或手動觸發時才部署。

## 架構

### SomiApp 是狀態中樞

`src/App.tsx` 的 `SomiApp` 持有播放狀態（搭配 `useSleepTimer`、`useZenMode` 等 hook），並以 props 注入 `soundEngine` 與 `platform`；未注入時自行建立 `WebAudioSoundEngine` / `WebAdapter`。預設匯出的 `App` 是 `<SomiApp showCover />`（開場書封）；測試直接渲染 `SomiApp`，書本一開始就是翻開的。

桌上物件（`src/bedside/`）、立體書（`src/world/`）、設定紙條（`src/components/`）透過 callback 回報給 `SomiApp`，由它呼叫 `engine.*`。狀態以 DOM 屬性交給 CSS：`data-status`（立體書與唱盤，驅動動物的眼睛、呼吸與睡眠符號）、根元素的 `data-motion="still"`（分頁隱藏時凍結裝飾動畫）、`data-world-mode`。

### 音訊引擎（`src/audio/`）

- `SoundEngine`（`soundEngine.ts`）是 UI 唯一接觸的音訊介面，實作為 `WebAudioSoundEngine`。主匯流排固定為 mixBus → 3800 Hz lowpass → compressor（-3 dB, 12:1）→ sleepFadeGain → masterGain；這些數值與 1.5 秒淡變、`0.0001` 淡出下限都是 README「聲學安全設計」寫給使用者的承諾。
- 每首曲目是一個 `TrackSource`（`trackSource.ts`），factory 註冊在 `WebAudioSoundEngine` 建構子裡。五首曲目都是 `ScoreTrackSource`（`tracks/scoreTrack.ts`）的設定：一份寫好的 `Score`（`music/score.ts`）＋自然聲音床（`beds/`）＋低音 drone＋hall 殘響。
- `prepare()` 先合成所有鋼琴音高，每個音之間 `yieldToMain()` 讓出主執行緒並回報 loading 進度。
- `ScoreScheduler` 以 look-ahead 排程音符：可見時 0.6 秒，分頁隱藏時 12 秒，以對抗背景計時器節流。
- 入睡弧線（`music/sleepArc.ts`）是純函式。計時器改變時，`SomiApp` 以「已播放秒數＋新弧長」呼叫 `engine.setSleepArcLength`，弧線不會從頭開始。
- `audioContextFactory.ts` 定義 `*Like` 介面，音訊程式碼只依賴這些介面，因此測試能換成 `FakeAudioContext`。
- `src/vendor/papercraft/*.js` 是從 papercraft skill 原封複製的合成函式庫，保持原樣以便重新同步；客製化寫在 `audio/music/instruments.ts` 或 `audio/paperSfx.ts` 這層包裝裡。

### 新增或改名曲目

一首曲目橫跨四處：`TrackId` 聯集（`types/somi.ts`）→ `TRACKS` 中繼資料（`data/tracks.ts`）→ `audio/tracks/<id>.ts` 並註冊到 `WebAudioSoundEngine` 建構子 → `world/scenes/<id>.tsx` 並加進 `SCENES`。移除或改名 ID 時，在 `LEGACY_TRACK_IDS` 補上舊 ID 的對應，使用者已存的 `somi_prefs_v1` 偏好才能延續。

### 預留接縫

- `PlatformAdapter`（`src/platform/`）：Phase 2 Tauri v2 桌面版的接縫，目前只有 no-op 的 `WebAdapter`。
- `WorldMode` 的 `day` 與 `TrackMode` 的 `focus` 是未來白天／專注場景的預留型別，目前只實作 night／sleep。

## 測試

- `src/test/setup.ts` 在任何模組載入前全域安裝 fake timers，系統時間固定為 `2026-01-01T23:00`，設定 `globalThis.jest` 讓 RTL 自動推進假計時器，並 mock 掉 `yieldToMain`。測試一律在 fake timers 下進行；user-event 寫成 `userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })`。
- App 層測試依功能拆成 `src/App.<feature>.test.tsx`，注入 `FakeSoundEngine` / `FakePlatformAdapter`，再斷言 fake 上記錄的呼叫（`playCalls`、`sleepFadeCalls`…）。`FakeSoundEngine.deferPlay` 讓測試停在 loading 狀態。要跑真正的 `WebAudioSoundEngine` 時，用 `vi.stubGlobal('AudioContext', FakeAudioContext)`。
- 音訊測試檢查 `FakeAudioContext` 記錄的 AudioParam 排程事件（set／ramp／cancel）。
- 以無障礙名稱查詢元素，名稱是繁中字串（如「播放 雲海檜林 · Cloud Forest」）；共用查詢在 `src/test/somiQueries.ts`。介面文案集中在 `src/data/copy.ts`，改文案時連同測試字串一起改。

## 設計規則

- 色彩一律取自 `src/paper/tokens.css` 的 token（紙色取代白、墨色取代黑，完全不用 `#fff`／`#000`）；全站用襯線字型堆疊，不載入 web font。
- 會動的「生命」元素（螢火、雨絲、睡眠符號）放在不套 SVG filter 的圖層，只動畫 transform 與 opacity，讓瀏覽器不必重跑卡片陰影 filter。
- 每個桌上物件都要有無障礙名稱與鍵盤操作，並支援 `prefers-reduced-motion`。
- 台灣元素大量使用，但避開國旗與國旗配色；動物一律畫成可愛版。
- 視覺與音效風格依 `papercraft` skill；UI 設計與審查用 `impeccable` skill（`PRODUCT.md` 是它的 product schema）。

## 慣例

- 介面文案為繁體中文，曲目保留英文副標；程式碼註解用英文。
- Commit 訊息採 Conventional Commits，描述用繁中，例如 `feat(audio): 加入隨入睡弧線演進的程式作曲`。
- Issue、規格與 triage 慣例見 `AGENTS.md`（本機 `.scratch/<feature-slug>/`）。
