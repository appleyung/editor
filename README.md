# Web Visual IDE — 多語言線上診斷、可視化編輯、翻譯與試算表

## 簡介
純前端 PWA 網頁應用，所有檔案喺瀏覽器本地處理，唔上傳伺服器。支援桌面與 iPhone 17（402×874 px），具備 iPhone 圓角與瀏海安全區適配（`viewport-fit=cover` + `env(safe-area-inset-*)`）。

## 核心功能
- **多語言診斷與編輯**：HTML+CSS+JS（預設）、Python、CMD/BAT、PowerShell、Swift/Xcode、C#、C++、Rust、DLL
- **編輯器**：預設 CodeMirror 6，手機可切換 Monaco（切換彈警告、載入一個卸載另一個釋放記憶體）；行號、代碼摺疊 `+/-`、自動縮排（括號內 2 空白鍵、嵌套 4 空白鍵）、錯誤高亮
- **可視化預覽編輯**：自由拖動元素、0–4 分層（超出拒絕、原 z-index 排序後重新映射）、5px/10px 格線磁吸、元素樹／屬性面板、雙向同步防無限循環
- **Snippet 快速加入**：常用 HTML/CSS/JS 片段、參數化、快捷展開（如 `!btn` + Tab）、自訂儲存
- **模擬測試**：HTML + 1 CSS + 3 JS + 1 Python（Pyodide 預設未載入）；JS 預設未選取；fetch 預設禁止可切換；console 擷取、錯誤捕捉
- **即時翻譯**：繁中（左大）／英文（右上）／印尼文（右下），停手 2 秒後翻譯；Transformers.js → ONNX Runtime Web → Google iframe 三層後備；模型快取
- **CSV / Excel / 試算表**：HyperFormula + SheetJS + 自建輕量 UI；多檔分頁、公式支援、編碼偵測、BOM 切換、CMD 字碼頁（65001/950/936/932/949/437）
- **匯出／下載**：PDF（pdf-lib，繁簡中字型按需載入 + 子集化）、xlsx、xls、csv、tsv、json、md、txt、xml、yaml、yml、ini、sql、py、log、diff、svg、ZIP（可選 AES 密碼，預設唔加密）
- **ZIP 上傳**：內容清單、選擇打開、密碼不記住、防 zip bomb 與路徑穿越
- **無障礙**：WCAG AA、鍵盤導航、focus ring、ARIA、skip-link、對比度檢查與自動修正建議
- **主題與語言**：深色模式跟系統可切換；介面語言繁中／英文（留位擴充）

## 檔案限制
| 項目 | 限制 |
|---|---|
| 手機上傳 | 50MB 硬上限 |
| 電腦上傳 | >50MB 警告但可繼續，不設硬上限 |
| ZIP 解壓 | 手機上限 200MB、電腦不設上限；解壓後 >30MB 警告 |
| 草稿儲存 | localStorage >10MB 提示 |
| 版本歷史 | 手動建立，保留最近 5 個 |
| 翻譯模型 | 首次下載約 600MB，下載前提示 |

## 快捷鍵（桌面）
`Ctrl/Cmd+S` 儲存／匯出、`O` 開啟、`F` 搜尋、`H` 取代、`Z/Y` 復原／重做、`/` 註解、`B` 格式化、`Shift+P` 命令面板、`F5` 模擬測試、`1..9` 切換分頁、`W` 關閉分頁、`Esc` 關閉彈窗、`Tab/Shift+Tab` 縮排、`Alt+↑/↓` 移動行、`D` 選取下一個相同字

手機：撳快捷鍵按鈕會彈出 2 秒內可點擊執行提示。

## 目錄結構
- `index.html`：主入口
- `css/`：11 個分離樣式檔（style、variables、reset、layout、editor、preview、snippets、diagnose、translate、spreadsheet、zip）
- `js/`：按模組分離（ui、editor、preview、snippets、runtime、diagnose、translate、spreadsheet、export、download、zip、upload、misc）
- `vendor/`、`models/`、`fonts/`、`assets/`：外部庫／模型／字型／資源預留位置
- `locales/`：介面語言 JSON
- `manifest.json`、`sw.js`：PWA 與離線快取

## 已知限制
- CMD/BAT、PowerShell、Swift、C# 冇官方瀏覽器 compiler，診斷以 tree-sitter WASM + 規則式為主；重型 compiler WASM 需手動載入並提示流量
- DLL 修改全部開放，但簽章會失效、可能防毒誤報，修改前需風險同意
- Google Translate iframe 失敗時改為手動開新視窗

## 開發鐵則
- 每段程式碼上限 9,000 字元／45–50 行，取其細者
- 每段完整結構，頭尾分隔提示放入 code block 內
- 每個功能獨立 JS、CSS 分開
- 詳細交接內容見 `AI_CONTEXT.md`
