# 03 書扣與同一本書的開闔

Status: ready-for-agent
Blocked by: 01

## What to build

- 移除紅書籤按鈕與封面下方的「翻開故事書」按鈕。
- 珊瑚紅扣帶固定在封底，繞過書口，用金色星星扣在封面圓框旁。攤開時平放在書的右側，點按闔上，滑過時微微翹起。
- 開與闔是同一本書的連續動作，中途改變主意也能從當下的角度折返。
- 手機直向縮小攤開的書，讓扣帶留在畫面內。
- 3D 無法顯示時，改用看得見的一般按鈕開闔。

## Acceptance criteria

- [ ] 滑鼠、觸控與鍵盤都能開闔，點按範圍至少 44 × 44px。
- [ ] 開闔時書的大小和位置連續，沒有閃白或跳動。
- [ ] 闔書仍以 1.5 秒淡出暫停音樂，開站仍直接進故事頁。
- [ ] context loss 後依最新狀態重建。reduced motion 時直接到位。
- [ ] `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size` 通過。

## Comments
