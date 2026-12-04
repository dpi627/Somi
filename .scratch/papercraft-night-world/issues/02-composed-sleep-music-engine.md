# 02 作曲式入睡音樂引擎

Status: ready-for-human
Blocked by: 01

## What to build

- `music/feltPiano.ts`：毛氈鋼琴、豎琴、暖鐘、hall IR（移植 paper-music.js）。
- `music/sleepArc.ts`：`arcAt(elapsedSec, arcLenSec)` 純函式。
- `music/scoreScheduler.ts`：look-ahead 排程、人性化、每輪變奏、套用入睡弧線；隱藏時加大預排視窗。
- `beds/natureBeds.ts`：風、溪、潮汐、雨、滴水、蟲、蛙。
- `tracks/scoreTrack.ts` 與五首曲目設定；引擎註冊；`playSfx` 紙張音效。

## Acceptance criteria

- [ ] 五首皆可播放、交叉淡變、暫停，無殘留節點。
- [ ] `sleepArc`、排程器、鋼琴合成、音床皆有單元測試。

## Comments

- 2026-12-04（Claude）：引擎、排程器、音床、五首曲目與紙張音效都已完成並有單元測試。剩下兩件需要人來做：
  1. `src/audio/music/sleepArc.ts` 的 `arcProgress()` 曲線形狀（目前是線性的暫代實作，標有 `TODO(you)`）。
  2. 親耳試聽五首，確認響度一致、紙張音效不突兀。
- 2026-12-04（Claude，依使用者要求代寫）：`arcProgress()` 改為「先維持再 ease-out」：前 `min(3 分鐘, 弧線 15%)` 不變，之後 `1 - (1 - t)²`。新增兩個形狀測試。剩下的人工項目只有親耳試聽。
