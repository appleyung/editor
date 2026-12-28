# Web Visual IDE — 用家指南

純前端可視化網頁 IDE。所有處理在瀏覽器本地完成，不會上傳任何資料到伺服器。

## 啟動方法

必須經 HTTP 開啟（直接雙擊 index.html 的 file:// 方式會令 ES module 失效）：

```bash
# 方法一：Python（已安裝即可用）
python -m http.server 8080

# 方法二：Node
npx serve .
```

然後瀏覽器開 http://localhost:8080 （或 npx serve 顯示的埠）。

## 介面一眼睇晒

- **頂列左**：主題（深/淺）、語言、上傳檔案、匯出／下載
- **頂列右（工具分類）**：HTML+CSS+JS、Python、CMD/BAT、PowerShell、Swift、C#、C++、Rust、DLL、翻譯、試算表、ZIP
- **第二列**：檔案分頁（index.html、style.css、script1.js、script2.js、script3.js、main.py）＋ Snippet、整理縮排、載入範本、切換 Monaco
- **左邊**：程式碼編輯器（下欄顯示語言、行列、字數）＋ 診斷結果面板
- **右邊**：預覽（左手機 iPhone 17、右桌面），可重新預覽、格線、瀏覽／編輯／移動模式、縮放

## 常用操作

| 想做 | 點做 |
|------|------|
| 切換語言工具 | 頂列右揀工具分類；HTML+CSS+JS 模式會顯示 5 個檔案分頁，Python 模式顯示 main.py 等 |
| 執行程式碼 | 診斷面板／「▶ 執行」；HTML/CSS/JS 即時預覽，Python 需確認後下載 Pyodide |
| 匯出 | 「匯出／下載」→ ZIP（可加 AES 密碼）、個別檔案、PDF、JSON |
| 翻譯 | 「翻譯」工具 → 任一格輸入，停 2 秒自動翻其他兩格（首次會下載模型） |
| 試算表 | 「試算表」工具 → 上傳 CSV/XLS/XLSX |
| ZIP | 「ZIP」工具 → 上传解壓瀏覽（支援加密 ZIP，密碼不會被記住） |
| 換編輯器 | 「切換 Monaco」→ 確認提示後載入（約 3–5 MB） |

## 檔案放係邊（簡版）

```
index.html          ← 入口網頁（要經 HTTP 開）
emergency-boot.js   ← 主要開機腳本（編輯器、分頁列、預覽、診斷都靠它）
js/main.js + js/    ← 模組化系統（CodeMirror 編輯器、翻譯、試算表等）
css/                ← 樣式
locales/            ← 語言檔
.log/               ← 每次修改的記錄（給開發者／AI 睇）
```

詳細檔案地圖見 AI_CONTEXT.md（給 AI／開發者）。

## 出問題點算（疑難排解）

1. **畫面空白／卡在「載入編輯器中…」**：先 Ctrl+F5 強制重新整理；再清 site data
   （DevTools → Application → Storage → Clear site data）。舊 Service Worker 快取係常見元凶。
2. **改了 JS 但無生效**：index.html 內嘅 ?v=NN 版本號要遞增（例如 emergency-boot.js?v=27 → v=28），
   或者 Ctrl+F5。
3. **想睇錯誤原因**：F12 開 Console，紅字會話知邊個檔邊行出事。
4. **離線**：CodeMirror／Monaco／Pyodide／翻譯模型首次需要網路下載；其後靠瀏覽器快取。

## 注意

- 翻譯／Pyodide／Monaco 首次使用會下載較大資源，請留意流量。
- PDF 匯出標準字型以拉丁字為主；完整繁中 PDF 需另載 Noto 字型（待開發）。
- Service Worker 註冊目前刻意停用（避免快取舊檔）；sw.js 保留作手動用途。
