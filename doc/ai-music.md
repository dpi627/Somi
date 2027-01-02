# Somi 的 AI 配樂選擇與試聽方式

2027-01-02 查核。建議先拿工作模式的「溪畔咖啡」試做一首。想快速得到完整編曲，先用 Suno Pro。已有 Google AI Pro 的話，先用內含的 Flow Music Plus 試做，尤其適合逐段修改樂器。Somi 目前使用即時合成，尚無音檔匯入介面。

## 純器樂評比

[Artificial Analysis 的純器樂榜](https://artificialanalysis.ai/music/leaderboard/instrumental)讓評審在不知道模型的情況下，選出同一段提示生成的兩首器樂中較喜歡的一首。下表是查核當日的 Elo 分數與 95% 區間。Suno v6.1、v6 和 Mureka V9.6 的區間重疊，值得用同一首曲子的需求再比較。

| 模型 | 名次 | Elo | 適合 Somi 的用法 |
| --- | ---: | ---: | --- |
| Suno v6.1 | 1 | 1148 ± 22 | 先做一首有穩定鼓點的 Lo-fi 工作曲。 |
| Suno v6 | 2 | 1147 ± 18 | 已有喜歡的 v6 版本就保留，和新版對照。 |
| Mureka V9.6 | 3 | 1141 ± 20 | 用相同提示多做一版，比較哪個鋼琴音色更耐聽。 |
| Google Lyria 3 Pro | 8 | 1074 ± 18 | 當作 Google 前一代的聽感參考。 |
| Google Lyria 4 | 10 | 1070 ± 22 | 用段落編輯移除搶耳的鼓點，或只換一種樂器。 |

[WaytoAGI 的六場景配樂盲測](https://www.waytoagi.com/en/kb/ai-music/ai-film-scoring-model-comparison)也把 Suno v6.1 的音質列為第一，情緒配合度則以 Mureka V9.6 居首。該測試只聽每段前 15 秒。這兩份評比都無法判斷一首曲子聽滿半小時是否仍然舒服。

## 製作與授權

- **[Suno](https://suno.com/pricing)** 的 Pro 方案可用 v6.1、拆分樂器軌，每月可下載 20 首。用[網頁版取得 WAV](https://help.suno.com/en/articles/13926081)，按需[拆分鋼琴、鼓、貝斯](https://help.suno.com/en/articles/13925185)。預定商用的曲子，建議用自己的素材在付費期內創作並透過官方管道下載。免費試下載限個人非商業使用，共同持有的 Remix 另有限制。詳見 [Suno 條款](https://suno.com/terms)。
- **[Google Flow Music](https://www.flowmusic.app/pricing)** 可先用免費額度試作並下載 WAV。[Lyria 4](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/lyria-4/)可指定時間段修改或替換樂器。[Google AI Pro 的 Flow Music Plus 福利](https://support.google.com/googleone/answer/14534406?hl=zh-Hant)明列商業使用權。使用其他方案或入口請核對各自的條款。
- **[Mureka](https://www.mureka.ai/subscribe)** 的 Pro 方案提供 V9.6 與商用權，Premier 列出 WAV、MIDI 匯出及最多 12 軌拆分。若要交給混音師調整，可先確認所需格式。

發佈前請保留生成日期、使用方案、授權記錄和原始下載檔，確認第三方素材權利及網站提供音樂播放的使用範圍。平台授權與作品能否取得著作權保護是兩個問題。

## 先試兩種聲音

每個平台各做兩版，用相近音量匿名輪播。以下兩段可以直接作為生成提示。

**溪畔咖啡，工作模式**

> 原創 78 BPM 純器樂 Lo-fi，四拍子。溫暖的電鋼琴、靠後的鼓點和柔和的低音，維持穩定節奏。旋律稀疏，留出溪水聲的位置。不要人聲、環境音、突然的過門或結尾淡出，首尾便於循環。

**雲海檜林，睡眠模式**

> 原創 56 BPM 毛氈鋼琴，低音柔和，右手短句間保留長停頓。音量平穩，後半段逐步減少旋律，讓和聲自然延續。不要人聲、鼓、風聲、高音叮噹聲或戲劇性高潮。

1. 先在耳機和 iPhone 喇叭試聽，特別注意鼓聲和高音是否搶過手上的工作。循環三次，排除接點突兀、音量跳動、殘留人聲的版本，再連聽 15–30 分鐘。
2. 保存 WAV 母帶及從同一時間點開始的分軌。剪好循環點再做網頁播放用的壓縮版本，重新檢查接縫。保留 Somi 的獨立溪水、風聲與底噪。
3. 導入時可新增音檔版的 [TrackSource](../src/audio/trackSource.ts)，先接到[工作曲目](../src/audio/tracks/focus.ts)。同一段音樂要在[播放器](../src/audio/webAudioSoundEngine.ts)內再聽一次，因為共用的 3800 Hz 低通濾波器會改變高頻聽感。
4. 睡眠曲優先保留[入睡弧線](../src/audio/music/sleepArc.ts)。固定混音檔無法像即時樂譜那樣逐音減少旋律。若改用錄音，可分開控制旋律、伴奏、自然聲，或準備不同密度與速度的段落交叉淡化。
