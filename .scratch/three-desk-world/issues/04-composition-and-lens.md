# 04 構圖與鏡頭

Status: closed
Blocked by: 03

## What to build

- 直式／橫式桌面配置、`fitCamera`、45° 俯角、景深對焦、書封與桌面兩種取景。
- DEV 用 `?hotspots` 熱區外框。

## Acceptance criteria

- [x] 熱區外框與 3D 物件對齊；`__somiWorld.rects()` 與 DOM 矩形誤差在 2 px 內。
- [x] 390×844 下唱盤 ≥ 150 px、熱區 ≥ 44 px。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-04：三種配置：`tall`（寬高比 < 0.62，手機直式，各列往讀者方向拉開、近列收窄）、`portrait`、`landscape`。`fitView` 以二分搜尋求距離並把框點置中於邊界內；書封取景比桌面高 16°、更近。DEV `?hotspots` 顯示熱區外框。實測（以 stage 寬 330 px 模擬 390×844 比例）：唱盤本體約 180 px（盤面 126 px）、書寬 354 px、所有熱區 ≥ 44 px；1424×715 下熱區與投影誤差皆 ≤ 2 px。近景增益降到 0.45，唱片箱與燈只是微柔。
