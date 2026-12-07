# 07 T-card 工具組、黑熊、樹蛙

Status: closed
Blocked by: 06

## What to build

- T-card 動物工具組、剪影與穿插檢查 dev 工具。
- 台灣黑熊、莫氏樹蛙；呼吸、眼皮、被子。

## Acceptance criteria

- [x] 剪影截圖讀得出特徵表的每一項；`clips()` 回傳空陣列。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-06：`animals/sleeper.ts` 是共用的動物工具組：身體是 T-card（前卡加一張垂直的側面卡）或單張卡、會依 status 闔上的眼皮卡、從腳底起算的呼吸（4 秒吸、6 秒吐）、可選的被子與道具；書頁摺起時側面卡會跟著收攏。台灣黑熊（胸前 V 字、淺褐口鼻、客家花布被）與莫氏樹蛙（坐在溪石上，芋葉傘移到左後上方，不擋住兩顆眼睛）完成。dev 工具在 `engine/devtools.ts`，只在 DEV 動態載入，不進 production bundle：`__somiWorld.silhouette()` 把當前動物畫成墨色剪影鋪在畫面上，`clips()` 回報動物卡片與其他卡片的穿插，五個場景都是 `[]`。另外驗證過把熊推進紅檜時 `clips()` 確實會回報。
