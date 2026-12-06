# 10 散景：星光、月暈、灰塵

Status: ready-for-agent
Blocked by: 04

## What to build

- PaperPost 之後的散景層：窗外星光與月暈、空氣中的灰塵；依深度算模糊圈、讀深度貼圖遮擋。

## Acceptance criteria

- [ ] reduced motion 時灰塵凍結、星光不閃。
- [ ] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments
