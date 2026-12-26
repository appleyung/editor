明白，截圖入面係因為我將 AI_CONTEXT.md 嘅說明內容當成程式碼一樣硬性每 45–50 行截斷，搞到「5. index.html 拆段預計」同「6. 程式碼輸出鐵則」中間斷開咗。

修改原則：

1. AI_CONTEXT.md 按語意章節分段落，唔好將一段內容斬開兩截；每段頭尾有 <!-- ======== [x/N] ... ======== --> 提示，中間空一行。
2. 「程式碼輸出鐵則」保留針對 .html / .js / .css 嘅硬性限制：每段 9,000 字元／45–50 行取其細者、完整結構、頭尾提示、超過就拆段重構。
3. 每段 Markdown 保持完整章節結構，唔會再有標題同內容被斬開嘅情況。

以下係修改後嘅 AI_CONTEXT.md：

<!-- ======== [1/7] 專案總覽與架構原則 (核心定位與 CSS 引用順序) ======== -->

AI_CONTEXT.md — 專案完整上下文

1. 專案定位

· 名稱：Web Visual IDE / 多語言線上診斷與編輯工具（暫定）
· 類型：純前端 PWA，支援桌面 + iPhone 17（402×874 px）
· 目標：多語言靜態分析、HTML/CSS/JS 可視化編輯、CSV/Excel 試算表、即時翻譯、ZIP 上傳下載
· 私隱：所有檔案喺瀏覽器處理，唔上傳伺服器

2. 架構原則

· 每個功能一個獨立 JS 檔；CSS 分開，互不影響
· 外部庫放 vendor/，預留本地備份位置
· index.html 內嵌首頁基礎 CSS，其餘用 <link>
· JS 入口：js/main.js（ES modules）
· 檔案總數：91 個（核心 68 + 外部預留 21 + 說明 2）

3. 版面規則

· 手機：上下排列；桌面：左右分割
· 翻譯：左邊大格（繁中），右邊上下兩格（英文／印尼文）
· 預設打開：HTML + CSS + JS1–3 編輯器 + 預覽
· iPhone：viewport-fit=cover + env(safe-area-inset-*)

4. CSS 引用順序

1. css/style.css（首頁主題入口）
2. css/variables.css → css/reset.css → css/layout.css
3. css/editor.css → preview.css → snippets.css → diagnose.css
4. css/translate.css → spreadsheet.css → zip.css

5. index.html 拆段預計

· 約 6–8 段，每段 45–50 行、<9,000 字、完整結構

<!-- ======== [1/7] END ======== -->

<!-- ======== [2/7] 程式碼輸出鐵則 (硬性規則與禁止事項) ======== -->

6. 程式碼輸出鐵則（適用於程式碼檔）

1. 每段上限：9,000 字元／45–50 行，取其細者
2. 每段必須係完整結構（唔可以半截標籤／函式／CSS 規則）
3. 超過上限要拆段，頭尾都要有分隔提示，中間空一行
4. 格式：
   · HTML：<!-- ======== [1/N] 主題 (補充) ======== --> / <!-- ======== [1/N] END ======== -->
   · JS：// ======== [1/N] 主題 (補充) ======== / // ======== [1/N] END ========
   · CSS：/* ======== [1/N] 主題 (補充) ======== */ / /* ======== [1/N] END ======== */
5. 修改後超過上限要整體重構，唔可以夾硬塞
6. Markdown 說明文件按語意章節分段，唔可以將標題同內容斬開

7. 絕對禁止事項

· ❌ 唔好加「記事本 Tab」輸出檔概念（縮排改 2/4 空白鍵）
· ❌ 唔好記住 ZIP 密碼
· ❌ 唔好俾使用者揀診斷語言版本
· ❌ 唔好未經同意修改 DLL（先彈風險提示）
· ❌ 唔好將檔案上傳伺服器（純前端）
· ❌ 唔好預設載入 JS／Python／重型 WASM
· ❌ 唔好預設允許 fetch（預設禁止）
· ❌ 唔好將 CSS 同 JS 混埋影響彼此

<!-- ======== [2/7] END ======== -->

<!-- ======== [3/7] 平台限制與快捷鍵規則 (硬性數字與 UX) ======== -->

8. 平台與檔案限制

· 手機上傳：50MB 硬上限，超過禁止並提示
· 電腦上傳：>50MB 警告但可繼續，不設硬上限
· ZIP 解壓：手機上限 200MB、電腦不設上限
· ZIP 解壓後：>30MB 出警告
· 自動儲存草稿：localStorage >10MB 提示
· 版本歷史：手動建立，保留最近 5 個
· 翻譯 debounce：2 秒
· 翻譯模型：兩個細模型（中→英、英→印尼），首次約 600MB，提示流量
· PWA 離線：全部快取，下載前提示預計總大小
· 格線對齊：每專案獨立 5px／10px，磁吸
· 縮排：括號內 2 空白鍵，嵌套 4 空白鍵，不設上限

9. 快捷鍵（桌面）

Ctrl/Cmd+S 儲存／匯出、O 開啟、F 搜尋、H 取代、Z/Y 復原／重做、/ 註解、B 格式化、Shift+P 命令面板、F5 模擬測試、1..9 切換分頁、W 關閉分頁、Esc 關閉彈窗、Tab/Shift+Tab 縮排、Alt+↑/↓ 移動行、D 選取下一個相同字

10. 快捷鍵一覽 UX

· 桌面：按鈕顯示快捷鍵，滑鼠點擊只顯示
· 手機：彈出 2 秒內可點擊執行（與電腦快捷鍵相同功能）

<!-- ======== [3/7] END ======== -->

<!-- ======== [4/7] 編輯器與預覽編輯規則 (CodeMirror/Monaco 與分層) ======== -->

11. 編輯器

· 預設：CodeMirror 6；手機可切換 Monaco（切換彈警告；載入一個卸載另一個）
· 同時保留多檔：HTML、CSS、JS1、JS2、JS3、Python
· 檔案分頁切換修改，即時預覽
· 行號 gutter、代碼摺疊（+/-）、配對高亮
· 語法高亮、錯誤位置高亮（點擊跳行）
· 匯出對應副檔名
· 診斷順序固定：HTML+CSS+JS1-3 → Python → CMD/BAT → PowerShell → Swift → C# → C++ → Rust → DLL
· 唔俾使用者揀語言版本

12. 模擬測試

· HTML 單檔 + 1 CSS + 3 JS + 1 Python
· JS 預設未選取，用先載入
· Pyodide 預設未載入，手動點擊載入
· fetch 預設禁止，可切換允許
· 擷取 console、錯誤捕捉（onerror + unhandledrejection）
· sandboxed iframe 隔離

13. 可視化預覽編輯

· 自由拖動元素（absolute 定位）
· 分層：0–4 層，其他層數不接受
· 原 z-index（包括負數）排序後重新映射到 0–4
· 格線：5px／10px（每專案獨立），磁吸對齊
· 選中物件同時高亮對應程式碼
· 元素樹、屬性面板、鎖定／隱藏、對齊輔助線、多選、縮放、響應式預覽
· 雙向同步防無限循環、重設位置、undo stack、debounce 寫入
· 匯出／匯入專案 ZIP

<!-- ======== [4/7] END ======== -->

<!-- ======== [5/7] 翻譯、診斷與試算表規則 (引擎與資料處理) ======== -->

14. 即時翻譯

· 3 格：繁中（左大）、英文（右上）、印尼文（右下）
· 任何一格輸入，停手 2 秒後翻譯
· 來源／目標選項唔重複
· 引擎：預設 Transformers.js；可切換 ONNX Runtime Web（切換警告）
· 下載前計算模型大小，確認先下載
· 模型快取（Cache API / IndexedDB）
· 三層後備：Transformers → ONNX → Google iframe（失敗手動開新視窗）
· 獨立 JS 檔

15. 診斷工具

· 靜態分析 + 錯誤解釋
· 錯誤高亮 + 修改建議 + 一鍵套用
· 基礎：tree-sitter WASM + 規則式
· 重型 compiler WASM 手動切換載入，提示流量
· session 不記住狀態；已下載用 Cache API
· DLL 全部可改，點擊前風險提示，同意後先改；警告簽章失效／防毒誤報

16. 試算表

· 上傳 CSV、xls、xlsx（相容 MS／Google）
· 即時試算表：HyperFormula + 自建輕量 UI + SheetJS
· 多檔分頁、編碼偵測、BOM 切換
· CMD 字碼頁：65001／950／936／932／949／437
· 分隔符自動偵測、對齊、排序、篩選、去重、驗證、多工作表
· 虛擬滾動、公式保留警告
· 匯出：xlsx、xls、csv、tsv、json、md、txt

<!-- ======== [5/7] END ======== -->

<!-- ======== [6/7] 匯出、ZIP 與無障礙規則 (格式與介面要求) ======== -->

17. 匯出

· PDF：pdf-lib，繁中＋簡中，網上字型按需載入 + 子集化，支援編輯器內容
· xlsx、xls、CSV、JSON、MD、CSS、JS、HTML
· txt、xml、yaml、yml、ini、sql、py、tsv、log、diff、svg
· ZIP 輸出：支援密碼 AES，預設唔剔加密
· 編輯器內容 → 對應格式；試算表 → 試算表格式

18. ZIP 上傳

· 即時顯示內容清單，選擇打開
· 打開後直接修改
· 加密 ZIP 輸入密碼（不記住）
· 防 zip bomb、路徑穿越

19. 無障礙與主題

· WCAG AA
· 鍵盤導航、focus ring、ARIA、skip-link
· 對比度檢查工具 + 自動修正建議
· 深色模式：可切換，預設跟系統
· 介面語言：先繁中＋英文，留位畀下一個 AI 加其他語言
· 觸控按鈕最少 44×44 px

<!-- ======== [6/7] END ======== -->

<!-- ======== [7/7] 檔案清單、開發順序與備註 (91 個檔與下一步) ======== -->

20. 檔案清單（總數 91）

1. 入口與基礎（7）：index.html、manifest.json、sw.js、js/main.js、js/config.js、css/variables.css、css/reset.css
2. UI（8）：js/ui/layout.js、tabs.js、toast.js、modal.js、progress.js、shortcuts.js、a11y.js、css/layout.css
3. 編輯器（5）：js/editor/editorManager.js、autoIndent.js、highlight.js、drafts.js、css/editor.css
4. 預覽（7）：js/preview/iframeBridge.js、dragMove.js、layers.js、syncCode.js、elementTree.js、propsPanel.js、css/preview.css
5. Snippet（3）：js/snippets/snippetManager.js、snippetData.js、css/snippets.css
6. 模擬測試（2）：js/runtime/simulator.js、pythonLoader.js
7. 診斷（11）：js/diagnose/diagnoseManager.js、htmlJs.js、python.js、cmdBat.js、powershell.js、swift.js、csharp.js、cpp.js、rust.js、dll.js、css/diagnose.css
8. 翻譯（5）：js/translate/translateManager.js、transformersEngine.js、onnxEngine.js、fallback.js、css/translate.css
9. 試算表（7）：js/spreadsheet/spreadsheetManager.js、hyperformulaEngine.js、sheetJsBridge.js、encoding.js、tableOps.js、tableUI.js、css/spreadsheet.css
10. 匯出（5）：js/export/pdfExport.js、sheetExport.js、codeExport.js、zipExport.js、js/download/downloader.js
11. ZIP（2）：js/zip/zipUpload.js、css/zip.css
12. 上傳（2）：js/upload/uploader.js、limits.js
13. 其他與語言（4）：js/misc/errorReport.js、storage.js、locales/zh-TW.json、en.json
14. 外部預留（21）：vendor/codemirror/、monaco/、tree-sitter/、lezer/、compiler-wasm/、transformers/、models/opus-mt-zh-en/、models/opus-mt-en-id/、hyperformula/、sheetjs/、zip-js/、pdf-lib/、fonts/NotoSansTC/、fonts/NotoSansSC/、font-subset/、papaparse/、diff/、pe-library/、xlsx-populate/、assets/icons/、assets/loading/
15. 說明（2）：README.md、AI_CONTEXT.md
16. 額外（1）：css/style.css

21. 開發順序

1. 先出 index.html（預計拆 6–8 段）
2. css/style.css、variables.css、reset.css、layout.css
3. js/main.js、config.js
4. 核心 UI → 編輯器 → 預覽 → 診斷 → 翻譯 → 試算表 → 匯出 → ZIP → 上傳
5. 最後 README.md

22. 待下一個 AI／使用者補充

· 介面語言：繁中＋英文，預留德文、法文、日文、韓文、印尼文
· 其他可編輯副檔名：按需要擴充
· 重型 WASM：clang、rust-analyzer、Pyodide 版本按需確認
· Google Translate iframe 後備：實測 X-Frame-Options 後決定

23. 狀態

· 階段：討論定稿，未開始出程式碼
· 下一步：輸出 index.html 第 1 段

24. 備註

· 所有決定以本檔為準
· 如與 README 衝突，以 AI_CONTEXT.md 為準
· 程式碼鐵則優先於一切風格偏好
· 任何新功能加入前，要先更新本檔

<!-- ======== [7/7] END ======== -->

<!-- ======== [附加段落] 開發進度與交接備註 (給下一個 AI) ======== -->
## 25. 開發進度（更新至本對話結束時）
- 已完成並輸出檔案：
  - HTML：`index.html`
  - CSS（11 個）：`style.css`、`variables.css`、`reset.css`、`layout.css`、`editor.css`、`preview.css`、`snippets.css`、`diagnose.css`、`translate.css`、`spreadsheet.css`、`zip.css`
  - JS 核心與 UI：`config.js`、`main.js`、`layout.js`、`tabs.js`、`toast.js`、`modal.js`、`progress.js`、`shortcuts.js`、`a11y.js`
  - 編輯器：`editorManager.js`、`autoIndent.js`、`highlight.js`、`drafts.js`
  - 預覽：`iframeBridge.js`、`dragMove.js`、`layers.js`、`syncCode.js`、`elementTree.js`、`propsPanel.js`
  - Snippet：`snippetData.js`、`snippetManager.js`
  - 模擬測試：`simulator.js`、`pythonLoader.js`
  - 診斷工具（10 個）：`diagnoseManager.js`、`htmlJs.js`、`python.js`、`cmdBat.js`、`powershell.js`、`swift.js`、`csharp.js`、`cpp.js`、`rust.js`、`dll.js`
  - 說明文件：`AI_CONTEXT.md`

- 未完成檔案（下一個 AI 需接續輸出）：
  1. 翻譯（4）：`js/translate/translateManager.js`、`transformersEngine.js`、`onnxEngine.js`、`fallback.js`
  2. 試算表（6）：`js/spreadsheet/spreadsheetManager.js`、`hyperformulaEngine.js`、`sheetJsBridge.js`、`encoding.js`、`tableOps.js`、`tableUI.js`
  3. 匯出與下載（5）：`js/export/pdfExport.js`、`sheetExport.js`、`codeExport.js`、`zipExport.js`、`js/download/downloader.js`
  4. ZIP 上傳（1）：`js/zip/zipUpload.js`
  5. 上傳與限制（2）：`js/upload/uploader.js`、`limits.js`
  6. 其他（2）：`js/misc/errorReport.js`、`storage.js`
  7. 語言檔（2）：`locales/zh-TW.json`、`en.json`
  8. PWA（2）：`manifest.json`、`sw.js`
  9. 說明文件（1）：`README.md`

- 外部預留位置（21 個資料夾）：`vendor/`、`models/`、`fonts/`、`assets/`（唔使寫程式碼）

- 接續規則：
  1. 必須嚴格遵守「程式碼輸出鐵則」：每段 9,100 字內（頭尾提示連內容一齊喺 code block 內）、45–50 行內、完整結構。
  2. 下一個檔案應由 `js/translate/translateManager.js` 開始。
  3. 唔好重覆輸出已完成嘅檔案，除非使用者要求修改。

<!-- ======== [附加段落] END ======== -->