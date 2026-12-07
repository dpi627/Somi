# 13 狀態總檢

Status: ready-for-agent
Blocked by: 05, 06, 07, 08, 09, 10, 11, 12

## What to build

- Zen 燈光混合、completed（天燈、灰燼、蓋被）、loading、`still` 暫停 render loop、reduced motion 稽核、WebGL context lost 重建。

## Acceptance criteria

- [ ] `worldState` 測試涵蓋所有狀態。
- [ ] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments
