# 05 文件與驗收

Status: closed
Blocked by: 01, 02, 03, 04

## What to build

- README、DESIGN.md、doc/DESIGN.md、PRODUCT.md 改寫書扣、抖動、姿勢和兩套角色圖。
- 桌面、手機直向、手機橫向的前後對照截圖。

## Acceptance criteria

- [x] 動物故事、播放中切換模式、快速換頁、計時結束、Zen、context loss 都實際操作過，console 沒有錯誤。
- [x] `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size` 通過。

## Comments

- 2027-01-02：在實際瀏覽器逐項操作過故事、播放中切換專輯、連翻四頁、翻頁途中闔書、闔著時換曲、Zen、工作計時結束，以及攤開和闔上兩種狀態的 context loss，狀態都正確，console 沒有錯誤。開闔與抖動在內顯、2 倍像素密度下維持 60 fps。
