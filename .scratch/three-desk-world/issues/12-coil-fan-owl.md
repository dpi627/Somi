# 12 蚊香、電扇、貓頭鷹燈

Status: closed
Blocked by: 04

## What to build

- 蚊香（燃燒進度、餘燼、煙）、電扇（扇葉轉速、琴鍵、指示燈）、貓頭鷹燈（暖光、眨眼、Zen 時打瞌睡）。

## Acceptance criteria

- [x] Chrome 實際操作檢查。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

### 2026-12-06 完成

三個 greybox 換成印刷紙藝，hotspot id、hull 與 `createOwlLamp(kit, light)` 簽名不變。

**蚊香**（`desk/mosquitoCoil.ts`）
- 綠色螺旋帶是一個自建 mesh（頂面、內外側壁、兩端切口），擺在深色鐵皮底座上。
- 燃燒進度不重印貼圖，而是用 **draw groups** 分三段材質：灰白的灰燼、餘燼處一小段焦黑、尚未燒的綠色。`burnFraction` 從外端往中心推進；外端切口在開始燒後變灰，內端只在燒完時變灰。
- `lit` 時餘燼（MeshBasic、亮度 >1，鏡頭會把它暈成小光點）會呼吸閃爍，四片奶油色紙捲煙圈面向鏡頭上升、旋轉、縮小消失。
- 燒完（`burnFraction = 1`）整圈是灰燼，沒有餘燼與煙。reduced motion 時餘燼靜止可見，煙隱藏。

**電扇**（`desk/retroFan.ts`）
- 搪瓷綠底座帶奶油色細線，三個琴鍵（關閉／粉紅／布朗）。目前的 `noiseType` 對應的鍵會壓下 0.22。
- `noiseType ≠ off` 時琥珀指示燈亮。
- 頭部有馬達殼、三片有攻角的紙扇葉、鏤空 32 格窗的護網卡（`deskKit` 的 `standingCard` 新增 `holes` 選項），後護網共用同一張印刷。
- 轉速 = 2π / `fanSpinSeconds(level)`，只在 `running` 時轉，像馬達一樣漸快漸慢。reduced motion 時立即停住。

**貓頭鷹燈**（`desk/owlLamp.ts`）
- 檜木底座上一盞和紙燈籠（竹骨透出），燈籠壁以自己的印刷當 emissiveMap 發暖光，木蓋不發光。原本的 PointLight 移到燈籠內。
- 領角鴞用書中動物同一套 T-card，眼皮重用 `sleeper.ts` 新匯出的 `lidPiece`。
- 醒著每 3.5–7 秒眨一次眼，琥珀眼睛微微發光。
- `lamp.on = false`（Zen）時燈籠與眼睛 0.8 秒內暗下，眼皮垂到幾乎全閉，頭以 5 秒週期慢慢點頭。reduced motion 時不眨眼、不點頭，狀態直接切換。

**開發工具**：`__somiWorld.preview(patch)`（只在 DEV）把一份局部 `WorldState` 合併後套到桌面，方便不走 UI 就檢查某個狀態；App 下一次 render 會蓋回自己的狀態。

**Chrome 驗證**（localhost:5199）
- 實際點唱盤播放：電扇 `running`，量到扇葉 2.56 rad/s（`level 0.35` 預期 2.51）；蚊香 `lit`，外端出現餘燼與煙。
- 實際點電扇面板選粉紅噪音：粉紅鍵壓下、指示燈亮。
- 閒置 15 秒進入 Zen：`lamp.on = false`，燈籠熄滅、貓頭鷹闔眼。
- 以 `preview` 檢查 `burnFraction` 0.4／0.75／1、布朗鍵、reduced motion（扇葉 0 位移、煙隱藏、餘燼靜止）。
- 1440×900 與 390×844 截圖皆正常。console 無 `papercraft:` 或 WebGL 錯誤（修掉貓頭鷹腳畫到 y < 0 造成的 `fromDrawing` 超框警告）。

**檢查**：typecheck、test（31 檔 167 個測試）、build 全過；check-size 首頁 105.56 KB／300 KB，桌面 chunk 191.18 KB／220 KB。

**留給後續工單**：390×844 版面中貓頭鷹燈落在畫面右下、被移軸景深糊掉，屬版面調整（工單 13 Zen 與整體打磨時一併看）。
