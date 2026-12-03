# 08: 行動鎖屏 Media Session 保活與基礎 PWA 支援

**What to build:** 補強床頭手機使用體驗：播放助眠音景時同步將曲目資訊與控制權接入系統鎖屏與媒體通知列，透過無聲保活音訊橋接盡力維持手機鎖屏期間背景連續播放，並提供深色夜間 Web App Manifest 讓使用者可手動加入主畫面全螢幕開啟。

**Blocked by:** 03: 三首科學助眠音景切換、氛圍色同步與 1.5 秒無縫交叉淡化

**Status:** ready-for-agent

- [ ] 播放或切換曲目時更新瀏覽器 Media Session 中繼資料（顯示「Somi — 曲目名稱」與夜間視覺圖示）與播放狀態（playing／paused）
- [ ] 綁定 Media Session 的 `play`、`pause`、`previoustrack`、`nexttrack` 動作回呼，使鎖屏卡片、耳機線控與系統媒體鍵能直接驅動 Somi 平滑播放、暫停與交叉淡化切曲
- [ ] 實作低資源無聲保活音訊橋接（播放時啟用、暫停或計時結束時釋放），盡力防止行動端鎖屏掛起 Web Audio 合成輸出；於不支援 Media Session 或保活機制的環境優雅降級不報錯
- [ ] 提供完整的深色 Web App Manifest 與夜間主畫面圖示（背景與主題色皆採 `#080A0F`），支援手動加入手機主畫面以全螢幕開啟，且頁面絕不彈出主動式安裝推廣橫幅
- [ ] 測試驗證播放與切歌時 Media Session 中繼資料與動作回呼正確同步，以及在無 Media Session 的環境下可安全降級運作
