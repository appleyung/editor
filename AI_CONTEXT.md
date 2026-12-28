# AI_CONTEXT — Web Visual IDE（給 AI session 接手用）

最後更新：2026-12-28（修復「檔案分頁列消失／編輯器卡住」三錯誤，見 .log/2026-12-28-fix-file-tabs-boot.md）

## 一、這是什麼

純前端可視化網頁 IDE（PWA）。所有處理在瀏覽器本地完成，無後端。
入口是 index.html；UI 語言預設繁體中文。

## 二、檔案放係邊（檔案地圖）

```
index.html               ← 唯一 HTML 入口；載入順序見下「開機鏈」
emergency-boot.js         ← 【实际被載入】的獨立開機腳本（classic script，IIFE，1964 行）
js/main.js               ← 【另一軌】ES module 入口（type=module，延遲執行）
js/config.js             ← 模組軌的設定：FILES、DEFAULT_*、STORAGE_KEYS、DEBOUNCE
js/emergency-boot.js     ← 孤兒舊複本！沒有任何檔案載入它；只作備份，勿改錯軌
js/ui/                  ← layout / tabs（#fileTabs 分頁列）/ toast / modal / shortcuts / a11y / progress
js/editor/               ← editorManager（狀態+textarea fallback）、cmLoader、monacoLoader、autoIndent、highlight、drafts
js/preview/              ← iframeBridge、syncCode、elementTree、propsPanel、dragMove、layers
js/diag/                 ← linter、highlighter、dictionaries、dict/*（各語言關鍵字表）
js/diagnose/             ← diagnoseManager + 各語言診斷器（htmlJs/python/cmdBat/powershell/swift/csharp/cpp/rust/dll）
js/runtime/               ← simulator.js、pythonLoader.js（Pyodide）
js/snippets/              ← snippetManager、snippetData
js/translate/             ← translateManager、fallback、onnxEngine、transformersEngine
js/spreadsheet/           ← spreadsheetManager、tableUI、tableOps、encoding、hyperformulaEngine、sheetJsBridge
js/export/                ← zipExport、codeExport、pdfExport、sheetExport
js/upload/ downloader/ misc/ zip/  ← 上傳、下載、錯誤回報、ZIP 解壓
css/                     ← style/variables/reset/layout/editor/preview/snippets/diagnose/translate/spreadsheet/zip
locales/                  ← en.json、zh-TW.json（i18n）
vendor/ models/ fonts/    ← 空預留目錄（重型資源走 CDN，見 README）
.log/                    ← 每次修改的記錄檔（專案鐵則：改檔必寫記錄）
sw.js                    ← Service Worker（目前刻意停用註冊；emergency-boot 開機會 unregister 全部 SW）
```

## 三、開機鏈（index.html 載入順序，重要！）

1. head 內 classic scripts：js/diag/dict/* → dictionaries.js → linter.js → highlighter.js
2. body 尾：emergency-boot.js?v=NN（classic，立即執行；DOMContentLoaded 時跑 start()）
3. body 尾 inline fallback script：800ms/2000ms 檢查 window.__wviEmergency，失敗就用純 textarea 頂上
4. body 尾：js/main.js?v=NN（type=module，解析完成後執行 boot()，非同步載入各模組）

【雙軌並行】emergency-boot.js（根目錄）與 js/main.js 模組系統同時操作同一批 DOM：
- #editorContainer：兩軌都重建它；最終以較晚的模組軌為準（textarea → CodeMirror 升級）
- #fileTabs：emergency-boot renderFileTabs() 畫 5 頁（htmlJs 模式）或 PY_FILES（python 模式）；
  模組軌 js/ui/tabs.js renderTabs() 之後再覆蓋成 6 頁（含 main.py）。最終用戶看到 6 頁。
- 改任何一軌之前，先想另一軌會不會被覆蓋／打架。

## 四、2026-12-28 修過的三個錯誤（同類錯誤勿再犯）

1. emergency-boot.js：bind() 巢狀宣告在 bindTools() 內 → start() 呼叫時 ReferenceError，
   整個開機中斷（这就是「載入編輯器中…」卡死＋分頁列消失的直接原因）。
   規則：共用 helper 放 IIFE 頂層；function 宣告是函式作用域，不跨層。
2. js/main.js：註解掉半個運算式（開頭 .catch((e) => { 被註解、結尾 }); 殘留）→ 整檔 SyntaxError。
   規則：註解程式碼要整塊註解；改完必跑語法檢查。
3. js/emergency-boot.js：「{ return; + if (false) {」廢程式碼手法多開一個大括號 → 全檔失衡。
   規則：廢掉舊函式直接用乾淨一行版本，不要留失衡死程式碼。

## 五、renderFileTabs() 邏輯（用戶猜測的檢查點，結論：本身無錯）

mode === "htmlJs" → HTML_FILES 5 頁；mode === "python" → PY_FILES 5 頁；
其他 mode（cmdBat/powershell/…/translate/spreadsheet/zip）→ bar.style.display="none"。
这是設計行為，不是 bug。之前分頁列消失是因为 start() 在 buildEditorShell() 之前就拋錯，
renderFileTabs() 根本沒有執行到。

## 六、硬性規則（沿用舊版＋新增）

1. 每段回覆程式碼上限約 50 行，完整可執行區塊，頭尾雙向分隔註解
2. 禁止行內反引號；禁止「請自行加一行」式提示，必须輸出完整段落
3. 診斷按鈕 = toggle；預覽初始化後必須主動 renderPreview
4. 按鈕全部泡泡形（border-radius:999px）+ nowrap
5. 不上傳伺服器、不預設載入重型 WASM
6. 改 emergency-boot.js / main.js / index.html 的 script src 版本號（?v=NN）要遞增，強制破快取
7. SW 註冊保持停用狀態（emergency-boot start() 會 unregister 全部 SW；這是刻意的，避免 cache-first 舊檔）
8. 每次修改檔案 → .log/ 寫一份記錄檔（日期-主題.md）

## 七、驗證改動的方法

1. 語法檢查：本機無 node；用瀏覽器側錄法——起一個 http.server 類診斷頁，
   注入 window.onerror + fetch POST 收集（本次用的臨時腳本已刪，概念見 .log 記錄檔）。
2. 功能驗證：python -m http.server 8080 → 開 http://localhost:8080/ →
   Console 零錯誤、#fileTabs 有 6 個分頁、編輯器可打字、預覽 iframe 有內容。
3. 改動後同時檢查兩軌：emergency-boot 的 start()（DOMContentLoaded）先跑，
   main.js boot()（async）後跑；最終 DOM 以模組軌為準。

## 八、已知架構債（未修，接手時留意）

- 雙軌並行造成重複綁定（同一按鈕可能掛兩個 click handler）、內容雙份狀態
  （emergency-boot 的 content{} vs 模組軌 editorManager 的 content{}）。
  預覽 iframe 兩軌都會寫，最后寫wins。長期應合併為單軌。
- js/emergency-boot.js 是孤兒舊複本（少 I18N 等區塊），勿與根目錄版混淆。
- vendor/ models/ fonts/ 是空目錄；CodeMirror/Monaco/Pyodide/Transformers 走 CDN，離線時各有 fallback。
