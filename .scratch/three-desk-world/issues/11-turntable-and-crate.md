# 11 唱盤與唱片箱

Status: closed
Blocked by: 04

## What to build

- 唱盤（轉動、每首曲目的標籤圖案、唱臂、旋鈕、靜音鍵）、唱片箱（選中抬高、3D 拖曳唱片、拖到唱盤上方時微亮）。

## Acceptance criteria

- [x] Chrome 實際操作檢查。
- [x] 每張工單都要通過 `npm run typecheck`、`npm test`、`npm run build`、`npm run check-size`；視覺類工單另需 390×844 與 1440×900 截圖，console 不能有 `papercraft:` 或 WebGL 錯誤。

## Comments

- 2026-12-06：唱盤與唱片箱改成印刷紙卡。共用工具在 `engine/desk/deskKit.ts`（`lyingCard` 平躺卡片、`standingCard`、以 `prismFold` 折成的 `paperBox`，`paperkit-3d.d.ts` 補上 `prismFold` 型別），印刷圖樣在 `deskArt.ts`（檜木紋、錫、毛氈、牛皮紙、唱片刻紋、每首曲目的客家花布圓標、封套小夜景）。唱片 `record.ts` 是一張刻紋唱片加五張預印的圓標，`show(id)` 換標。唱盤：檜木紙盒底座（嵌線、音量刻度點、唱臂底板都印在蓋上），錫製轉盤側面有頻閃點，上面是毛氈墊、唱片與軸心；唱臂擺到 `armDeg`，擺到唱片上方且唱盤轉動時才落下，回到支架時平放；旋鈕移到唱臂外側的右前角（底座加寬到 10.6），指針半量時朝後、靜音時指左下、最大時指右下；靜音鍵下沉並換成朱紅叉號的貼紙。轉速依 DESIGN.md 改為約 8 rpm，reduced motion 為 30 秒一圈。唱片箱：牛皮紙開口箱（前面印手把孔）、五張封套各露出一截唱片，選中的封套抬高。拖曳時唱片離開封套，由 `Kit.camera` 把指標投到桌面上方 3.2 的平面上跟著走，封套大小，到唱盤上方放大到接近盤面並讓毛氈墊亮起暖光；放在唱盤上就換成那張唱片，放在別處就滑回封套。Chrome 實測：點唱片播放／唱臂落下與轉動、拖曳中途與唱盤上方截圖、放下換曲（書同步翻頁）、沒放到唱盤時滑回、靜音鍵、旋鈕 Home／End／方向鍵與焦點框。desk world 183.94 → 188.85 KB。1424×715 與 420×909 截圖已檢查，console 無錯誤。
