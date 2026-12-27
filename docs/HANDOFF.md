# kr-delivery-box 接手紀錄

## 目標與分類定位

- **專案名稱**：`kr-delivery-box`（편의점 반값택배·우체국 비교 / Korea Parcel Rate Finder）
- **地區限定類別**：**(A) 硬法規／硬格式地區限定 App**，地區代碼 **`KR`**（公開清單須標記 `data-region="KR"`）。
- **版本標記**：`v001 · Beta`（主頁頂部以純文字顯示 `v001 · Beta by TaiOne`，不可點擊）。
- **UI 語系例外**：依 `webapp-kit/languages.md` (A) 類豁免條款，產品內文 UI 僅做 **`ko`** 與 **`en`**，其餘語系回退至 `en`；`tools/directory-names.json` 已填齊全部 18 語系公開名稱（附 `(KR)` 適用地區註記）。

## 施工前查核與適用條件（2026-12-26）

- 已閱讀 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`webapp-kit/languages.md`、`webapp-kit/publishing.md`、`webapp-kit/docs/TASTE.md`、`webapp-kit/design.md`、`webapp-kit/docs/KNOWLEDGE.md`。
- **裝置優先**：行動裝置與桌面全裝置共用（手機單手輸入與速查為主、桌機雙欄並排）；不需相機／麥克風／Siri 捷徑；URL hash `#w=&d=&h=&wt=&u=&z=` 支援參數直達但不覆寫既有 `localStorage` 偏好。
- **分享歸類（R053）**：屬於帶參數試算比較工具，主頁結果區提供「複製／分享比較結果」按鈕（含純文字摘要與參數連結，優先 `navigator.share`，失敗降級至 `clipboard.writeText` / `execCommand`＋Top-Layer `#toast` 提示）。
- **防誤觸（R099）**：`Reset / 초기화` 按鈕採中性次要樣式，點擊後於 `#toast` (`popover="manual"`) 提供 4 秒「되돌리기 / Undo」復原。

## 費率與規格依據（2025–2026 公開基準）

- **CU 알뜰택배**：세 변 합 ≤ 100 cm、한 변 < 100 cm、무게 ≤ 5 kg；내륙·동일권 `1,800 / 2,100 / 2,700원`（~500g / ~1kg / ~5kg），내륙↔제주 `3,500 / 3,800 / 4,400원`。
- **GS25 반값택배**：세 변 합 ≤ 80 cm、무게 ≤ 5 kg、가액 50만원 이하（30만원 초과 시 고가할증 500원 별도）；내륙·동일권 `1,900 / 2,300 / 2,700원`，내륙↔제주 `3,600 / 4,000 / 4,400원`。
- **우체국 창구 등기소포**（과학기술정보통신부 고시 국내소포 요금표）：세 변 합 ≤ 160 cm、한 변 ≤ 100 cm、무게 ≤ 30 kg；**중량 구간과 크기 구간 중 더 높은 단계 적용**；육지 익일 `4,000 ~ 13,000원`（8단계），제주 익일 `+2,500원`（D+2 보통은 육지와 동일），간편사전접수 3% 할인 예상치 병기。
- **免責聲明**：結果區與「？」說明頁均明確標示「僅供本機試算參考，非正式法律／商業／契約意見」。

## 預覽、測試與建置指令

```powershell
Set-Location C:\projects\webApp\kr-delivery-box
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
Set-Location C:\projects\webApp\webapp-kit
node tools/stability-lint.mjs kr-delivery-box
node tools/stability-smoke.mjs kr-delivery-box
```

## GitHub 發布狀態與一鍵補推指令（待 GH 發布員統一建倉發布）

- **目前狀態**：已完成本機 `v001 · Beta` 實作、完整自動化驗收、`catalog.mjs` 本機清單登記與乾淨的本機 `main` 提交。
- **暫緩原因**：依照多 App 批次產線解耦指示及當前 `gh-throttle.mjs` 冷卻狀態（`kr-annual-leave-dev` 觸發之 GitHub `createRepository` 速率限制冷卻中，至 `2026-12-26T08:42:47.589Z`），本開發對話不自行建倉或推送，交由 **GH 發布員** 單線排隊處理。
- **預計發布資訊**：
  - GitHub 儲存庫：`peterkuo/kr-delivery-box`（Public）
  - 分支與 Pages 來源：`main` 根目錄 `/`
  - 正式網址：`https://peterkuo.github.io/kr-delivery-box/`
  - 公開清單標記：`data-region="KR"`、低調 `Beta` 標籤、`tools/directory-names.json` 已填齊 18 語系。
- **GH 發布員一鍵補推與投遞指令**（待 `gh-throttle.mjs` 冷卻結束後依序執行）：

```powershell
Set-Location C:\projects\webApp\webapp-kit
node tools/gh-throttle.mjs wait
Set-Location C:\projects\webApp\kr-delivery-box
gh repo create peterkuo/kr-delivery-box --public --source=. --remote=origin --push
gh api -X POST repos/peterkuo/kr-delivery-box/pages -f build_type=legacy -f "source[branch]=main" -f "source[path]=/"
Set-Location C:\projects\webApp\webapp-kit
node tools/publish-app.mjs kr-delivery-box --publish --queue
```

## 已知限制與待實機項目

- 實機（iPhone Safari、Android Chrome）加入主畫面名稱與安全區間距尚未實機手動點測（已於無頭 Edge 通過 `desktop 1280×800`、`mobile-portrait 390×844`、`mobile-landscape 844×390` 零溢位、離線與按鈕互動驗收）。
- 目前為 `Beta` 試作版，轉正式版前建議補充各超商 APP 預約折扣選項（選用）與 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T09:33:13.429Z
- **GitHub 儲存庫**：https://github.com/peterkuo/kr-delivery-box（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/kr-delivery-box/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs kr-delivery-box --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
