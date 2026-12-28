# AI_CONTEXT — Web Visual IDE

此專案依「終極完整重製規格書」由 0 建立。

## 關鍵硬性規則

1. 每段程式碼上限 9,000 字元／45–50 行
2. 完整結構，不可半截
3. 頭尾分隔提示（HTML/JS/CSS 各自語法）
4. 診斷按鈕 = toggle，不可只開不關
5. 預覽初始化後必須主動 `renderPreview`
6. simulator.js / pythonLoader.js 在 `js/runtime/`
7. 按鈕全部泡泡（border-radius: 999px）+ nowrap
8. Snippet 手機抽屜可拖拉高度 160px–88dvh
9. 不上傳伺服器、不預設載入重型 WASM、fetch 預設禁止
10. 翻譯：停手 2 秒 debounce；桌面左繁中大格、右英上印尼下

## 目前狀態

核心骨架已齊：index + 全部 CSS + main 與各模組 stub／基本實作。

後續優先：

1. 接入 CodeMirror 6（vendor/codemirror）
2. 預覽可視化拖曳 + 雙向同步
3. Transformers.js 模型實際載入
4. SheetJS / HyperFormula
5. pdf-lib + 字型子集
6. zip.js AES

## 檔案清單對照規格 4.1–4.16

已建立對應路徑的檔案；vendor／models／fonts／icons 為空預留目錄。
