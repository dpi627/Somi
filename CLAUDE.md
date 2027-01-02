# CLAUDE.md

## 專案概要

Somi 是台灣風景立體故事書與睡眠、工作音樂播放器。React、Vite、TypeScript 與 Tailwind 負責介面，Three.js 繪製立體書，Web Audio 即時合成。產品與視覺規格見 `PRODUCT.md`、`DESIGN.md`、`doc/DESIGN.md` 和 `.scratch/story-islands/spec.md`。舊桌面規格是歷史記錄。

## 指令與體積預算

- 用 Node 24 跑 `npm ci`，再用 `npm run dev` 啟動開發站。單檔測試用 `npx vitest run src/scene3d/worldState.test.ts`，可加 `-t "<名稱片段>"`。
- 每張工單依 CI 順序跑 `npm run typecheck` → `npm test` → `npm run build` → `npm run check-size`。只有 push 到 main 或手動觸發才部署。
- 睡神圖示的尺寸與來源見 README。修改 scripts/hypnos.png 或 scripts/somi-icon.mjs 後跑 `npm run icons`，提交 public/icons/ 產物。Windows 透明 PNG 與 ICO 需另行成套更新。

`scripts/check-bundle-size.mjs` 讀取這次建置的 `dist/.vite/manifest.json`，逐檔以 gzip 等級 9 壓縮後加總（1 KB = 1024 bytes）。

| 項目 | 計入檔案 | 上限 |
| --- | --- | --- |
| 首頁 | `index.html`、入口 JS、遞迴靜態匯入的 JS 與相關 CSS | 300 KB gzip |
| 3D 桌面 | 動態入口 `src/scene3d/engine/createDeskWorld.ts` 及其靜態依賴與 CSS，扣除首頁已計入的檔案 | 210 KB gzip |

保留 Vite 的 `build.manifest: true` 與桌面動態入口。`dist/assets/` 內每個 JS、CSS 都要歸入上表其中一項，漏算的 chunk、缺檔或超限都會讓檢查失敗。

## 架構

### SomiApp 是狀態中樞

從 `src/App.tsx` 進入，預設翻開故事書。測試可注入 soundEngine、platform、deskWorld。舊偏好沿用 somi_prefs_v1，島嶼資料在 src/island/preferences.ts 正規化、儲存成 somi_island_v1。

### 場景與互動

- `src/scene3d/contract.ts` 定義 DeskWorld。DeskCanvas 傳入 WorldState，由 createDeskWorld 管理鏡頭、材質、陰影、逐幀更新和釋放。Three.js 僅能由動態入口匯入，模型與批次繪製在 `src/island/`。角色和肖像是否睜眼都只看 `WorldState.awake`。
- `src/bedside/` 與 `src/world/` 保留手勢、鍵盤和無障礙操作。三維書本、封面和書扣由投影熱區接收操作。播放鍵和曲目等控制由 DOM 直接繪製，WebGL 失效時仍可使用。
- 隱藏分頁時停止繪製。減少動態模式支援即時切換。操作驗收涵蓋手機直橫向和桌面、動物故事、播放中切模式、快速換頁、計時、Zen 和 context loss。

### 音訊引擎（`src/audio/`）

- UI 透過 `SoundEngine` 呼叫 `WebAudioSoundEngine`。維持主匯流排 mixBus → 3800 Hz lowpass → compressor（-3 dB、12:1）→ sleepFadeGain → masterGain，以及 1.5 秒淡變與 `0.0001` 淡出下限。
- `ScoreTrackSource.prepare()` 合成鋼琴音高，音與音之間用 `yieldToMain()` 讓出主執行緒並回報進度。`ScoreScheduler` 在前景預排 0.6 秒，背景預排 12 秒以因應計時器節流。
- 入睡弧線（`music/sleepArc.ts`）是純函式。計時器改變時，`SomiApp` 以「已播放秒數＋新弧長」呼叫 `engine.setSleepArcLength`，弧線不會從頭開始。
- `audioContextFactory.ts` 定義 `*Like` 介面，音訊程式碼只依賴這些介面，因此測試能換成 `FakeAudioContext`。

### 新增或改名曲目

TrackId 代表書頁，TrackMode 決定睡眠或工作專輯。曲目資料在 src/data/tracks.ts。圖鑑、故事、場景、動物、音源、封面縮圖與偏好遷移須同步更新。工作曲設定 steady，純環境音不啟動音符排程。

## 測試

- `src/test/setup.ts` 安裝 fake timers，時間從 `2026-01-01T23:00` 開始，並模擬 `yieldToMain`。互動測試用 `userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })`。
- jsdom 以 `FakeDeskWorld` 取代 `loadDeskWorld` 載入的引擎。用 `getWorld().state` 檢查場景狀態，`emitLayout()` 模擬投影，`pickResult` 模擬動物命中。`worldState.test.ts` 測純狀態推導，`App.hotspots.test.tsx` 測熱區、卸載與重建。
- `src/App.<feature>.test.tsx` 注入 `FakeSoundEngine` 與 `FakePlatformAdapter`，檢查記錄的呼叫。用 `FakeSoundEngine.deferPlay` 停在載入中。測真實引擎時可用 `vi.stubGlobal('AudioContext', FakeAudioContext)` 檢查 AudioParam 的 set／ramp／cancel 排程。
- 以無障礙名稱查詢元素，例如「播放 雲海檜林 · Cloud Forest」。共用查詢在 `src/test/somiQueries.ts`。修改 `src/data/copy.ts` 的介面文案時一併更新測試。

## 慣例

- 介面文案為繁體中文，曲目保留英文副標。程式碼註解用英文。
- Commit 訊息採 Conventional Commits，描述用繁中，例如 `feat(audio): 加入隨入睡弧線演進的程式作曲`。
- Issue、規格與 triage 慣例見 `AGENTS.md`（本機 `.scratch/<feature-slug>/`）。
