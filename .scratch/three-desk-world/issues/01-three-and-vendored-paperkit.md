# 01 three.js 與 papercraft 3D 函式庫

Status: closed

## What to build

- 安裝並鎖定 `three@0.187.0`、`@types/three@0.187.0`（不加 ^）。
- 把 papercraft skill 的 `paperkit-3d.js`、`paperkit-2d.js`、`paper-motion.js`、`paper-life.js` 原封不動複製到 `src/vendor/papercraft/`，加上與 `paper-sound.js` 相同的 vendor 標頭，並手寫只涵蓋實際用到 API 的 `.d.ts`。
- shader 修補金絲雀測試：`enableSoftShadows` 與 paper lights chunk 修補在 three 0.187.0 上成功。

## Acceptance criteria

- [x] 金絲雀測試通過。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments
