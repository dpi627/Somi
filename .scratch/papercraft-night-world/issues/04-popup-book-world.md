# 04 紙雕立體書世界

Status: closed
Blocked by: 01

## What to build

- 開書儀式、翻頁換曲、各層紙卡依序立起。
- 五個場景與五隻可愛動物（呼吸由 `--breath` 驅動），生命動畫（螢火、星星、雨、Zzz、天燈、煙）。
- idle／loading／playing／zen／completed 的場景表現。

## Acceptance criteria

- [ ] 390×844 與 1440×900 擷圖符合紙雕規格 QA 項目。
- [ ] reduced-motion 改為淡入淡出。

## Comments

- 2026-12-04（Claude）：完成。開書儀式、五個場景、五隻動物、生命動畫與各狀態表現，已在 Chrome 以 390×844 與 1440×900 逐一截圖檢查。減少動態效果時呼吸改為透明度漸變（`pc-breathe-fade`），已用 `getComputedStyle` 確認。
