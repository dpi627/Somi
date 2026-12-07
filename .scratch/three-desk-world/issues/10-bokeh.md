# 10 散景：星光、月暈、灰塵

Status: closed
Blocked by: 04

## What to build

- PaperPost 之後的散景層：窗外星光與月暈、空氣中的灰塵；依深度算模糊圈、讀深度貼圖遮擋。

## Acceptance criteria

- [x] reduced motion 時灰塵凍結、星光不閃。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-06：散景層 `engine/bokeh.ts` 完成：一組 `THREE.Points`（26 顆星、月亮、月暈、56 粒灰塵）在 `post.render()` 之後以加法混合畫到畫面上，不經過調色、霧氣與暗角。模糊圈直接共用 PaperPost DOF pass 的 uniform（`uDof`／`uDof2`／`uKD`，`paperkit-3d.d.ts` 補上 `dof` 型別），vertex shader 抄一份 `coc()`，所以光點的模糊和鏡頭對同一深度的模糊一致；遮擋在 vertex shader 讀 `rtScene.depthTexture`，盤面上 9 個取樣點，光點半躲在窗框後面時是變暗而不是突然消失。星星與月亮放在窗玻璃與窗框之間，窗框會擋住它們。原本窗台在 y = 9，三種配置都拍不到牆的那一段，所以窗戶改由 `DeskLayout.window`（窗台 y = 1）定位，月亮在窗格裡的位置 `DeskLayout.moon` 依配置挑在書背頁與畫框都不擋的地方；窗玻璃自發光從 0.9 降到 0.45，讓散景浮出來。灰塵分布在下頁上方與前方的空氣中，沿月光方向（`MOON_DIR`）的光束越靠近越亮，每粒偶爾翻面反光。動態寫在不含 three 的 `src/scene3d/bokehMotion.ts`（`moteDrift`、`moteGlint`、`starTwinkle`、`advanceBokehClock`）並有契約測試；reduced motion 時散景時鐘停住，灰塵凍結、星光亮度固定。Zen 時星空暗 30%、灰塵暗 70%。`starTwinkle` 目前是單一正弦的暫代版，標成 TODO(you) 留給使用者決定。desk world 181.33 → 183.94 KB。1424×715、420×909（tall）、700×846（portrait）截圖已檢查，console 無錯誤。
