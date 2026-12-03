# 09: General Wellness 合規關於彈窗、桌面無邊框標題列預留與 CI/CD 發布

**What to build:** 完成正式上線與跨階段封裝的最後一哩：提供低調不打擾的關於與合規彈窗（呈現聲學原理、鍵盤快捷鍵與 General Wellness 非醫療聲明）、透過 `PlatformAdapter` 落實 Phase 2 桌面無邊框自訂標題列預留，並建立 GitHub Actions 自動化驗證與 GitHub Pages 部署管線，把關型別、測試與 300 KB 壓縮體積上限。

**Blocked by:** 06: Zen Mode 15 秒自動暗化、鍵盤全盲操作與省電無障礙機制; 07: 免登入偏好自動保存與異常資料安全回退; 08: 行動鎖屏 Media Session 保活與基礎 PWA 支援

**Status:** ready-for-agent

- [ ] 畫面右上角配置極低存在感資訊圖示（`i`），點擊展開深色霧面關於彈窗，內容包含 Somi 聲學原則簡述、完整鍵盤快捷鍵一覽，以及明確的 General Wellness 合規聲明（「僅用於放鬆與營造睡眠氛圍，非醫療器材，亦不具診斷或治療失眠功效」）；按 `Esc` 或點外部可關閉，且彈窗開啟期間暫停 Zen Mode 倒數
- [ ] 全站可見文案與 HTML 中繼描述皆經檢查符合 General Wellness 合規紅線，無任何失眠治療或醫療宣稱
- [ ] 頂部保留 36px 呼吸空間並透過 `PlatformAdapter` 條件渲染 Phase 2 桌面無邊框自訂標題列：`isDesktop` 為 `false`（Web）時完全隱藏任何視窗按鈕；`isDesktop` 為 `true` 時顯示低存在感拖曳區與「縮至系統匣／最小化／關閉」按鈕並正確呼叫對應平台方法
- [ ] 建立自動化 CI/CD 工作流，於推送時依序執行嚴格型別檢查、全部 Vitest 行為與聲學測試、相對路徑靜態建置與壓縮產物體積檢查（首頁核心壓縮體積 ≤ 300 KB），並自動發布至 GitHub Pages
- [ ] 頂層應用行為測試驗證關於彈窗開關、合規聲明呈現、`Esc` 關閉與暫停 Zen Mode，以及透過 `FakePlatformAdapter` 雙模式驗證桌面無邊框標題列顯示隱藏與按鈕動作
