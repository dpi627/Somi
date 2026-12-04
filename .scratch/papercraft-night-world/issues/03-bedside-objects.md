# 03 床頭物件互動

Status: closed
Blocked by: 01

## What to build

- 唱盤（播放／暫停、左右滑換曲、唱臂、音量旋鈕）、唱片箱（拖曳與點選）、蚊香計時、復古電扇底噪、領角鴞關於。
- 全部接上 App 既有狀態與 hooks，保留無障礙名稱與鍵盤快捷鍵。

## Acceptance criteria

- [ ] App 整合測試全數通過（更新播放與曲目名稱）。
- [ ] 每個物件可用鍵盤操作，有可見焦點。

## Comments

- 2026-12-04（Claude）：完成。唱盤（點按、滑動、唱臂、旋鈕、靜音）、唱片箱（點選與拖放）、蚊香、電扇、領角鴞都接上 App 狀態。無障礙名稱與快捷鍵由 App 整合測試驗證，純函式由 `src/bedside/bedsideMath.test.ts` 驗證。
