# 03 熱區層與移除畫面文字

Status: closed
Blocked by: 02

## What to build

- `deriveWorldState`、熱區投影、`useHotspotPlacement`。
- 唱盤、唱片箱、蚊香、電扇、貓頭鷹燈、立體書、書封改為透明熱區，保留無障礙名稱與手勢；刪除舊 SVG/CSS 視覺。
- 品牌、問候、狀態提示、曲名、晚安、計時數字改為 `sr-only`。
- 測試遷移。

## Acceptance criteria

- [x] Tab 走過每個物件時焦點框落在 3D 物件上。
- [x] 無可見文字結構測試通過。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-04：熱區層完成，DOM 矩形與 3D 投影誤差 ≤1 px；Tab 焦點框貼合唱盤的橢圓投影。舊 SVG/CSS 世界、`AnimalBadge`、`PaperDefs`、`world.css`、`bedside.css` 已刪除；`world/rng.ts` 移到 `paper/rng.ts`。新增 `App.hotspots`、`App.noVisibleText`、`App.reveal`、`worldState`、`useAnimalReveal`、`scenes/layouts` 測試（共 158 個測試通過）。
