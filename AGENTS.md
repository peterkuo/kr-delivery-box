# kr-delivery-box 專案規則

此為獨立的 GitHub Pages Web App，適用共用工作區規範 `../webapp-kit/AGENTS.md` 及其章節（無法存取時參閱 [WEBAPP-RULES.md](docs/WEBAPP-RULES.md)）。用繁體中文溝通。

## 本專案特有規格與例外

- **地區與類別標記**：屬於 [languages.md](../webapp-kit/languages.md) 定義之 **(A) 硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`KR`**（韓國國內宅配費率與 규격 基準），公開清單需標記 `data-region="KR"`。
- **語系豁免條款**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI **只做目標國母語（`ko`）＋英文（`en`）**，其餘瀏覽器首選語系安全回退至 `en`。公開清單用 `tools/directory-names.json` 仍完整維護 18 語系簡短名稱（含適用地區標示）。
- **目前版本狀態**：`v001 · Beta`（頁面頂部版號旁顯示低調 `· Beta` 與不可點擊純文字 `by TaiOne`）。轉正式版前須補齊實機測試與必要評估。
- **法規與費率免責**：結果區與「？」說明頁須保留「僅供本機試算參考，非正式法律／商業／契約意見」與所依據 2025–2026 年公開費率來源說明。
- **預覽與驗證指令**：
  - `node tools/prepare-preview.mjs`
  - `node --test tools/verify.mjs`
  - `node ../webapp-kit/tools/stability-lint.mjs kr-delivery-box`
  - `node ../webapp-kit/tools/stability-smoke.mjs kr-delivery-box`
