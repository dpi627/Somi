# 04 闔上的書讓人想打開

Status: ready-for-agent
Blocked by: 01, 03

## What to build

- 闔上的書放大到畫面高度約八成，手機直向為寬度約九成，書口露出書頁。
- 闔上約 3 秒後抖第一次，之後每 5–9 秒一次，每次約 1.5 秒：書頁發光、金粉灑落、封面黑熊睜眼。停下約 0.8 秒後慢慢閉眼。
- 讀者正在移動指標或按鍵時不抖。按住封面時同樣發光、睜眼。
- 移除從未畫出來的「第三次飛出螢火蟲」狀態。

## Acceptance criteria

- [ ] 抖動時間軸有單元測試。
- [ ] reduced motion 時不抖、不灑金粉。
- [ ] `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size` 通過。

## Comments
