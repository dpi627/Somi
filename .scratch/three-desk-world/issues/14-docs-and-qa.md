# 14 文件與最終 QA

Status: ready-for-agent
Blocked by: 13

## What to build

- 重寫 `doc/DESIGN.md`；更新 `PRODUCT.md`、README、CLAUDE.md（scene3d、`FakeDeskWorld`、預算、新增曲目的步驟）；校準體積預算。

## Acceptance criteria

- [ ] 完整截圖矩陣。
- [ ] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments
