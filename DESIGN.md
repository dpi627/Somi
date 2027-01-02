---
name: "Somi"
description: "一本漂浮在雲上的台灣立體書，陪你工作，也陪你入睡。"
colors:
  teal: "#08776c"
  mint: "#33b797"
  coral: "#fa6349"
  honey: "#ffb448"
  star: "#ffcf41"
  sky: "#65cdf5"
  dusk: "#a798dc"
  night: "#202c61"
  focus: "#234776"
  ink: "#563626"
  tint: "#806044"
  cream: "#fff9e7"
  oat: "#f4e8c9"
  toast: "#674222"
  linen: "#fffbed"
  ivory: "#fffde7"
  sand: "#f6e9cb"
typography:
  display:
    fontFamily: "Fredoka Variable"
    fontSize: "clamp(39px, 4vw, 59px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "23px"
    fontWeight: 800
    letterSpacing: "0.04em"
  title:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.35
    letterSpacing: "0.05em"
  subtitle:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.75
  story:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  track:
    fontFamily: "Fredoka Variable, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    letterSpacing: "0.03em"
rounded:
  option: "16px"
  story: "28px"
  panel: "32px"
  button: "55px"
  tray: "60px"
  circle: "50%"
spacing:
  compact: "6px"
  icon: "8px"
  tools: "16px"
  panel: "24px"
  touch: "44px"
components:
  button-play:
    textColor: "{colors.ivory}"
    rounded: "{rounded.button}"
    width: "70px"
    height: "70px"
    padding: "0 0 5px"
  button-settings:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    width: "54px"
    height: "54px"
    padding: "0 0 4px"
  album-switch:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.tint}"
    rounded: "{rounded.tray}"
    padding: "6px 6px 9px"
  option:
    backgroundColor: "{colors.oat}"
    textColor: "{colors.toast}"
    rounded: "{rounded.option}"
    padding: "8px 2px"
    typography: "{typography.label}"
  option-selected:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.linen}"
    rounded: "{rounded.option}"
    padding: "8px 2px"
    typography: "{typography.label}"
  timer:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    height: "{spacing.touch}"
    padding: "0 12px"
  noise-range:
    height: "{spacing.touch}"
    width: "100%"
  story:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.story}"
    typography: "{typography.story}"
    width: "342px"
    padding: "15px 22px 17px"
  panel:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "22px 24px 28px"
  player:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tray}"
    height: "96px"
    padding: "0 22px 4px 20px"
---

# Somi 設計系統

## Overview

**雲上的立體書**

Somi 的書頁有厚度，書脊微微下陷，金色書角露在草地外。台灣黑熊坐在檜林小屋前，身邊是讀者選的旅伴。遠處有雲、太陽和熱氣球，近處是伸手就能按的播放鍵。

每一頁都畫出一個生活片段。從「雲海檜林」切到「森林程式」，小熊睜開眼睛，站起來打開筆電，身旁多了一疊書和一筒彩色鉛筆。兩個場景共用同一間小屋，讀者一眼就能認出自己還在阿里山。

- 讓每一頁的主角、旅伴與地景構成完整的 3D 小世界。
- 把曲目畫成圓形動物肖像，讓選曲和翻頁指向同一隻動物。
- 用奶油色底座和有厚度的按鍵，讓播放控制在四季和日夜之間都容易辨認。

## Colors

- **操作**　深湖綠標示已選的設定，薄荷綠標出底噪啟用和可放下唱片的位置。播放鍵由淺橘漸變到珊瑚橘，與兩張專輯的顏色區隔。
- **專輯與收藏**　睡眠用青綠漸層搭配月亮，工作用蜂蜜黃漸層搭配筆電。星星用金色填面和橙色描邊，尚未收集的動物連同星星一起轉成灰階。
- **背景**　春日天藍往下暈開成薄荷色，書後留一片暖光。夏天加深天藍，秋天換成杏橘，冬天轉為冰藍並飄雪。黃昏以暮紫接桃橘，星夜以深藍接淡紫，太陽換成彎月。夜間的曲目標籤換成淺色。
- **文字與表面**　可可棕用於奶油白底上的主文字和圖示，烤杏仁棕留給英文副標與未選專輯。鍵盤焦點使用靛藍外框。

**專輯與天色各自獨立。** 切換專輯保留時光和季節。即使在冬天的星夜，工作鍵仍亮起蜂蜜黃，旅伴和書上的積雪也都留在原處。

## Typography

Somi 字標使用 Fredoka Variable，略向左傾（−6°），用米白描邊托住深棕字，左側搭配金色彎月、紫髮和白翼的睡神。窄螢幕僅顯示睡神，按鈕名稱維持「關於 Somi」。英文與數字沿用 Fredoka，繁體中文依序使用蘋方、微軟正黑體、Noto Sans TC 與系統無襯線字型。

面板標題最醒目（23px），小節標題次之（17px）。面板內文與故事同為 15px，短故事行高略緊。桌面播放器把中文曲名放在上方（20px），英文副標放在下方（16px）。手機直向縮至 17px 和 14px。倒數時間使用等寬數字，讓每秒更新時按鈕保持穩定。

**曲名始終可讀。** 短螢幕可以收起肖像下的文字，播放器仍要保留當前曲目的中英文名稱。

## Layout

畫面占滿可視高度，頂端和底部保留裝置安全區域。字標、專輯切換與旅伴設定靠上，播放器靠下，五個動物肖像排在播放器上方。讓書頁使用中間的空間，書角、角色和右側的紅色扣帶都要看得見。手機直向會縮小書本，留出扣帶的位置。

| 視窗條件 | 排列方式 |
| --- | --- |
| 一般桌面 | 播放器置中，寬度取 860px 與視窗 94% 中較小者。曲名和黑膠唱片在左，播放鍵居中，音量、底噪和計時在右。 |
| 寬度不超過 767px | 專輯切換移到第二排。播放器寬度上限 476px，第一排放曲名與切歌、播放鍵，第二排放音量、底噪和計時。 |
| 高度不超過 600px 且寬度至少 550px | 優先採用橫向排列。五個肖像移到左側直排，隱藏曲目標籤，播放器改成單排（高 70px）。 |
| 高度不超過 600px 且寬度小於 550px | 保留雙排播放器，壓低至 108px。高度不超過 480px 時使用 104px 並隱藏肖像下的標籤。 |

桌面版的設定與旅伴面板置中，寬度上限 460px。底噪與計時面板在播放器上方展開。當寬度小於 768px，或觸控裝置的高度不超過 480px，面板從底部滑入，寬度上限 520px。內容過長時只捲動面板，保留頂端把手和關閉按鈕。

## Elevation & Depth

書頁從裝訂處向外拱起，沿著前緣露出一層層紙張。書下用柔和的橢圓陰影拉開與雲海的距離。雲朵緩慢移動，讓視線留在有實際光影的動物和小屋上。

奶油色底座共用一組上緣亮光、下緣內陰影和兩層棕色投影。故事浮在書頁上方，設定對話框則以半透明暗色遮罩隔開背景。桌面底噪與計時面板保留周圍亮度，方便邊聽邊調整。

**按鍵有厚度。** 底座的上緣接光，下緣留陰影。按下時讓按鍵往下沉，放開後回到原位。

## Shapes

唱片、動物肖像、音量旋鈕和設定鍵都用圓形。橫向排列的專輯切換與播放器兩端收圓。對話框四角較大（32px），故事框略小（28px），框內的選項再縮一級（16px）。底部面板只保留上方兩個圓角。紅色扣帶的末端收成半圓，扣著金色星星，和書角的金色包邊呼應。

圖示使用 24 × 24 的畫布，線端和轉角收圓。按鈕最小點按範圍為 44 × 44px，鍵盤焦點框寬 3px，向外留 3px。扣帶的焦點框要包住翹起的末端。

## Components

### 立體書與曲目

開啟 Somi 就看見攤開的書、動物、旅伴和可用的播放器。首次預設為春天、晴日、睡眠專輯和米米兔。等候 3D 場景或裝置無法顯示時，以該頁動物肖像補位。

兩張專輯共用五頁。點肖像、左右滑動書頁或使用上一首和下一首都能換頁。選中的肖像放大並加上綠色外圈。將肖像拖到播放鍵上，看到薄荷綠虛線圈再放開，就能播放該曲。

### 書扣與闔上的書

扣帶平放在攤開的書旁，滑鼠移上去或鍵盤聚焦時末端翹起。點一下就闔上書並暫停播放：場景收進書頁，封面翻過書脊，書拿起來正對讀者，扣帶繞過書口扣在黑熊的圓框旁。翻開時原路倒回，中途改變主意也能折返。

闔上的書約占畫面高度八成，手機直向占寬度九成。靜置時每 5–9 秒抖一次，書頁從三邊透出暖光，金粉灑落，黑熊睜眼張望，停下一會兒才慢慢閉上。讀者正在移動指標時不打擾。按住封面會發光，滑開就恢復原狀。

### 角色的姿勢與節奏

| | 睡眠 | 工作 |
| --- | --- | --- |
| 姿勢 | 坐著閉眼，旅伴也一起睡 | 站起來拿著筆電。藍鵲張開雙翅，白海豚用尾巴撐起上半身。旅伴坐著張望、踢腳 |
| 節奏 | 跟著 10 秒一次的呼吸起伏 | 約 5 秒一個循環，打字、左右看、擺尾 |

切換專輯約 1 秒內睜眼、起身、打開筆電，入睡時倒著走，慢一些。所有肖像和書上的角色同時睜眼、閉眼。工作計時結束時，角色坐下休息，肖像也跟著閉眼。

### 播放器

按下珊瑚橘播放鍵即可開始聆聽。準備期間顯示進度和停止圖示，播放後改成暫停圖示。桌面黑膠唱片每 14 秒轉一圈。滑鼠移入按鈕時上移 3px，按下則下移 2px 並縮至 94%。系統要求減少動態時停用 CSS 動畫和轉場。

轉動音量旋鈕時顯示百分比，鍵盤可用滑桿調整。底噪滑桿用深湖綠顯示比例，關閉底噪時滑桿變淡並停用。計時器以淺沙色顯示待機，倒數或展開時轉為淺綠。播放睡眠曲且沒有開啟面板時，靜置 15 秒後畫面漸暗，恢復操作就亮起。

### 故事與旅伴

點書裡的動物或播放器曲名就能讀故事。上方寫動物和棲地，中間留一句故事，下方放星星與進度。每個地點只收一顆星，換專輯能讀另一段故事。五顆星集齊後，旅伴戴上小皇冠。

「我的旅伴」以三張肖像選擇米米兔、橘子貓或奶油犬，性別可選「不指定」。「場景設定」把時光與季節分成兩列，各自提供「自動」。選項以底色、前景文字和按下狀態共同表達選擇。

## Do's and Don'ts

### Do

- 用同一頁的睡眠、工作畫面對照，檢查動物的眼睛與姿勢、肖像、道具、曲名與專輯選取狀態。
- 在手機直向和橫向各試一次選曲、播放與調音量，確認扣帶和播放鍵都能點到。
- 讓讀者用鍵盤開啟故事與設定，關閉面板後將焦點送回原來的按鈕。

### Don't

- 勿在首次播放前要求翻開封面、選角色或完成收集任務。
- 勿把切換睡眠專輯等同於切換星夜，也勿用整頁變暗表示選到了睡眠曲。
- 勿讓拖曳成為唯一操作方式，或讓 3D 載入失敗擋住播放器。
