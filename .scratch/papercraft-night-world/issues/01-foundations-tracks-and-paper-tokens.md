# 01 基礎：五首曲目資料、偏好轉換、音訊介面擴充、紙張設計 token

Status: closed

## What to build

- `TrackId` 擴為五首，`TrackMetadata` 加入 `animal`、`habitat`、`mode`、`palette`；新增 `WorldMode`。
- `src/data/tracks.ts` 存放五首曲目資料；`copy.ts` 只留介面文案。
- `normalizePreferences` 支援舊 ID 對照（deep-mist→cloud-forest、slow-tide→moon-tide、quiet-rain→bamboo-rain）。
- `AudioContextLike` 新增 `createConvolver`、`createStereoPanner`，fake 同步擴充。
- 紙張設計 token（配色、`--paper-up`／`--paper-down`、襯線字型）、纖維貼圖產生器。

## Acceptance criteria

- [ ] 型別檢查通過；舊偏好轉換有單元測試。
- [ ] fake AudioContext 支援新節點。

## Comments

- 2026-12-04（Claude）：完成。五首曲目資料在 `src/data/tracks.ts`；`normalizePreferences` 的舊 ID 轉換由 `App.preferences.test.tsx` 驗證（v1 紀錄中的 `quiet-rain` 會還原成 `bamboo-rain`）；`AudioContextLike` 與 fake 已擴充；紙張 token 在 `src/paper/tokens.css`，纖維貼圖在 `src/paper/paperTexture.ts`。
