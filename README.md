# Web Visual IDE

純前端 PWA 可視化網頁 IDE。所有處理在瀏覽器本地完成。

## 啟動

```bash
npx serve .
# 或 python -m http.server 8080
```

開啟 `http://localhost:3000`（需 HTTP，不可 file://）。

## 已接上的 CDN 函式庫

| 功能 | 函式庫 | CDN |
|------|--------|-----|
| 編輯器（預設） | CodeMirror 6 | esm.sh |
| 編輯器（可切換） | Monaco 0.52 | jsDelivr（切換前會提示） |
| 翻譯 | @xenova/transformers | jsDelivr（首次下載模型） |
| 試算表 | SheetJS | cdn.sheetjs.com |
| PDF | pdf-lib | jsDelivr |
| ZIP（含 AES 密碼） | @zip.js/zip.js | jsDelivr |
| Python 模擬 | Pyodide 0.26 | jsDelivr（手動確認後下載） |

## 主要操作

- **切換 Monaco**：工具列「切換 Monaco」→ 確認提示 → 卸載 CM 並載入 Monaco
- **匯出 ZIP**：匯出 → 選 1 → 可選擇 AES 密碼
- **翻譯**：開翻譯面板，任一格輸入，停 2 秒後自動翻譯另外兩格
- **診斷**：Toggle 開合；HTML 會抓標籤後多餘文字等
- **模擬測試**：跑 HTML/CSS/JS；若有 main.py 可選 Pyodide 執行
- **試算表**：上傳 CSV/XLS/XLSX，可再匯出
- **ZIP 開啟**：可解加密 ZIP（密碼不記住）

## 注意

- 翻譯／Pyodide／Monaco 首次會下載較大資源並提示流量
- PDF 標準字型以拉丁為主；完整繁中需另載 Noto 字型（可後續加強）
- Service Worker 會快取核心檔案
