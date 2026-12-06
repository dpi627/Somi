# 05 書的機構與開書儀式

Status: closed
Blocked by: 04

## What to build

- 舞台式約 100° 的書：前頁平放、後頁後仰、卡片鉸接在前頁。
- 書封 stir（掀起約 12°、暖光、螢火蟲）、開書（封面繞書脊轉 0→100°、卡片立起、相機滑入）。
- 換曲時前頁繞書脊翻起，50° 時換場景；`useSpreadTurn`。

## Acceptance criteria

- [x] 既有 `data-phase`／`data-scene` 測試通過。
- [x] reduced motion 時瞬間切換。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-04：書的機構完成（灰模卡片）。卡片往讀者方向倒平（`CARD_FLAT = +π/2`），所以卡高上限是到頁緣的距離，遠景高、前景矮。封面掀開時卡片隨角度由後往前錯開立起（`cardFold`）。換頁用一張雙面紙頁：往前翻是下頁帶著舊場景翻起、新場景在底下立起；往回翻是後頁帶著新場景往前倒下。目的地從 `turntable.trackId` 讀取，所以翻頁前半段就能先建出新場景。場景快取保留當前與前後各一頁。stir 時封面掀起 12°，縫隙漏出暖光，偶爾飛出一隻螢火蟲。
