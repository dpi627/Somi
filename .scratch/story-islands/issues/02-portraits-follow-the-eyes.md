# 02 角色圖跟著睜眼、閉眼

Status: closed
Blocked by: 01

## What to build

- `scripts/render-friends.mjs` 為八個角色各畫睡眠、工作兩張圖，頭的大小與位置對齊。
- 下方五顆角色圖、播放器唱片、拖曳圖、載入時的預覽、右上旅伴、旅伴選單和星星圖鑑共用一個元件，依 `awake` 淡入對應的圖。

## Acceptance criteria

- [x] 切換專輯與計時結束時，所有角色圖與書上的眼睛一致。
- [x] 切換時沒有空白或跳動。
- [x] `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size` 通過。

## Comments

- 2027-01-02：工作版畫坐姿加筆電，不畫站姿。站起來會超出圓框，頭也得縮小，切換時就會跳。兩張圖共用睡眠版的裁切框，所以頭的位置與大小一致。
