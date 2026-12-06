# 08 白海豚、藍鵲、穿山甲

Status: closed
Blocked by: 07

## What to build

- 中華白海豚（至少 80% 身體在水面上）、台灣藍鵲、穿山甲。

## Acceptance criteria

- [x] 剪影截圖讀得出特徵表的每一項；海豚水線檢查通過。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-06：中華白海豚躍出浪頭，只有尾鰭碰到浪，`__somiWorld.waterline()` 直接在圖上量身體露出水面的比例，結果是 0.961（規格 ≥ 0.8）。剪影中的胸鰭原本因為沒接到身體被 fromDrawing 丟掉，現在已補回。台灣藍鵲站在竹枝上身體前傾，長尾斜斜垂向左下，有白色尾端與黑色橫紋，美濃紙傘在旁邊。穿山甲鬆鬆地蜷著：鱗片排在身體外圈，讓輪廓呈鋸齒狀，看得到尖嘴與捲出的尾尖。海豚與藍鵲用單張卡（depth 0），因為 T-card 的側面卡從斜上方看會變成一根柱子。
