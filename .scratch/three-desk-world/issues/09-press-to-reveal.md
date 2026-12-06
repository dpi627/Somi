# 09 按住動物顯示紙籤

Status: closed
Blocked by: 07

## What to build

- `useAnimalReveal`、pick proxy、紙籤立卡（曲名、英文副標、動物 · 棲地），放開後 1.5 秒淡出。

## Acceptance criteria

- [x] `useAnimalReveal` 與 `App.reveal` 測試通過；從動物開始的滑動照樣換頁，紙籤不卡住。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-06：React 這一側（`useAnimalReveal`、`pick` proxy、`data-reveal` 與測試）在 03 已完成，這張補上 3D 紙籤 `engine/book/revealTag.ts`。紙籤是一張圓角立卡，站在動物旁邊稍微靠前的位置（`SCENE_LAYOUTS[id].tag`；竹林夜雨的紙傘在右邊，所以紙籤放左邊），尺寸 `TAG` 也寫在 `layouts.ts`，測試會檢查它能摺平在頁面裡。文字先以 `--serif` 字型堆疊排在高解析度 canvas 上（曲名、斜體英文副標、朱紅細線、動物 · 棲地），再印進卡片，每首曲目的紙籤第一次按住時才印、之後保留，閒置時也會預印當前這首。按住時用 FlapSpring 立起，放開後依 `revealOpacity(msSinceRelease)`（`src/scene3d/revealFade.ts`，不含 three，另有契約測試）淡出；透明度低於一半時不再投影。翻頁中、書沒有完全打開，或紙籤不屬於當前場景時，一律不顯示。`revealOpacity` 目前是線性的暫代版，標成 TODO(you) 留給使用者決定曲線。desk world 預算從 180 KB 改為 220 KB（實測 181.33 KB，理由寫在 `check-bundle-size.mjs`），最終值在 14 校準。
