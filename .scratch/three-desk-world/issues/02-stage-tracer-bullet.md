# 02 3D 舞台曳光彈

Status: closed
Blocked by: 01

## What to build

- `src/scene3d/` 的 contract、timings、`loadDeskWorld`、`DeskCanvas`；`engine/` 的 stage、lens、mood、PaperPost、灰模桌面。
- `FakeDeskWorld` 與 `src/test/setup.ts` 的全域 mock；`SomiApp` 的 `deskWorld` prop；根元素 `data-world`。
- `check-size` 改為首頁／3D 世界雙預算與漏網檢查。

## Acceptance criteria

- [x] `DeskCanvas` 測試：factory 收到 container 與初始狀態、狀態改變時 `setState`、unmount 時 dispose、factory 丟錯時 `unavailable`。
- [x] dev 模式看得到 3D 灰模桌面。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-04：灰模舞台完成。`createDeskWorld` 組起 stage／camera（`fitView` 二分搜尋距離＋置中）／mood（`MOODS.night`）／PaperPost；書、唱盤、唱片箱、蚊香、電扇、貓頭鷹燈都是灰模零件（`Part` 介面：place／apply／tick／hulls）。check-size 改讀 manifest：首頁 105 KB、3D 世界 148 KB（預算 180 KB）、無漏網 chunk。Chrome 實測最窄視窗為 500 px，直式驗證改用 500×659。
