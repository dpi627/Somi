# 01 在 iPhone 安裝 Somi

Status: ready-for-human

## 驗收

- [x] 網站提供適用於 iPhone 的不透明睡神圖示，模擬圓角後仍看得見四周的薄荷綠。
- [x] 從子目錄載入，安裝資訊指向同一個 Somi 首頁，使用獨立視窗。
- [x] 「關於 Somi」提供加入主畫面的說明，獨立視窗不顯示這段說明。
- [ ] 以 iPhone 實機確認安裝、圖示外框與主畫面啟動。

## Comments

- 2027-01-02 以 WebKit 和 Chromium 載入本機建置的 `/Somi/`，兩者皆能讀取兩張 Apple 圖示與三張 manifest 圖示。180 px 左右留 23、24 px，上下留 31 px。120 px 左右留 16 px，上下留 21 px。Chromium 的 manifest 和可安裝性檢查均無錯誤。
- 2027-01-02 通過型別檢查、248 個測試、建置、體積檢查。直向、橫向及窄螢幕模擬通過，從主畫面開啟的狀態以 `navigator.standalone` 模擬。Chromium 通過選曲、靜音、播放與暫停。Windows 測試版 WebKit 不提供 Web Audio，確認了錯誤提示。
- 實機待驗。以 iPhone Safari 加入主畫面後確認名稱、外框與留白，點圖示打開後確認沒有 Safari 工具列，查看「關於 Somi」及試播一首曲子。
