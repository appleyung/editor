// ======== [1/3] 全域基礎設定、檔案限制與硬性數值常數 (手機 50MB / 電腦警告 / ZIP 200MB) ========
export const APP_CONFIG = Object.freeze({
  APP_NAME: "Web Visual IDE",
  VERSION: "1.0.0",
  DEFAULT_LANG: "zh-TW",
  SUPPORTED_LANGS: ["zh-TW", "en"], // 留位畀下一個 AI 擴充：de, fr, ja, ko, id
  DEFAULT_THEME: "system",          // "system" | "dark" | "light"
  IS_MOBILE_DEFAULT: false,

  LIMITS: Object.freeze({
    MOBILE_UPLOAD_MAX_MB: 50,       // 手機硬上限，超過禁止
    DESKTOP_UPLOAD_WARN_MB: 50,     // 電腦 >50MB 警告但可繼續
    ZIP_EXTRACT_MOBILE_MAX_MB: 200, // 手機 ZIP 解壓上限
    ZIP_EXTRACT_WARN_MB: 30,        // 兩者解壓 >30MB 出警告
    DRAFT_STORAGE_WARN_MB: 10,      // localStorage 草稿 >10MB 提示
    HISTORY_LIMIT: 5,               // 手動版本歷史保留最近 5 個
    TRANSLATE_DEBOUNCE_MS: 2000,    // 翻譯停手 2 秒
    SHORTCUT_TOAST_MS: 2000,        // 快捷鍵一覽 2 秒內可點擊執行
    MODEL_DOWNLOAD_WARN_MB: 600,    // 翻譯模型首次下載約 600MB 提示
  }),

  PREVIEW_LAYOUT: Object.freeze({
    MIN_LAYER: 0,
    MAX_LAYER: 4,
    DEFAULT_GRID_PX: 10,
    GRID_OPTIONS: [5, 10],
    INDENT_SINGLE: "  ",            // 2 空白鍵
    INDENT_NESTED: "    ",          // 4 空白鍵
    ALLOW_FETCH_DEFAULT: false,
    PYTHON_LOADED_DEFAULT: false,
    JS_LOADED_DEFAULT: false,
  }),

  EDITOR: Object.freeze({
    DEFAULT_ENGINE: "codemirror",   // "codemirror" | "monaco"
    MOBILE_SWITCH_WARN: true,       // 切換 Monaco 時彈警告並卸載另一個
    TAB_SIZE: 2,
  }),
});
// ======== [1/3] END ========

// ======== [2/3] 診斷工具固定順序、支援檔案格式與外部庫路徑常數 (9 語言 + 外部 vendor) ========
export const DIAGNOSE_ORDER = Object.freeze([
  { id: "html",       label: "HTML+CSS+JS", files: ["html", "css", "js1", "js2", "js3"], default: true, wasm: false },
  { id: "python",     label: "Python",      files: ["py"], wasm: true, heavy: true },
  { id: "cmdbat",     label: "CMD/BAT",     files: ["bat"], wasm: false },
  { id: "powershell", label: "PowerShell",  files: ["ps1"], wasm: false },
  { id: "swift",      label: "Swift/Xcode", files: ["swift"], wasm: false },
  { id: "csharp",     label: "C#",          files: ["cs"], wasm: false },
  { id: "cpp",        label: "C++",         files: ["cpp"], wasm: true, heavy: true },
  { id: "rust",       label: "Rust",        files: ["rs"], wasm: true, heavy: true },
  { id: "dll",        label: "DLL",         files: ["dll"], wasm: false, requireRiskConsent: true },
]);

export const FILE_FORMATS = Object.freeze({
  PROJECT_DEFAULT: ["html", "css", "js1", "js2", "js3", "py"],
  SHEET_UPLOAD: ["csv", "xls", "xlsx"],
  SHEET_EXPORT: ["xlsx", "xls", "csv", "tsv", "json", "md", "txt"],
  CODE_EXPORT: ["css", "js", "html", "txt", "xml", "yaml", "yml", "ini", "sql", "py", "log", "diff", "svg"],
  ARCHIVE: ["zip"],
  ZIP_PASSWORD_AES_DEFAULT: false, // 預設唔剔加密
  REMEMBER_ZIP_PASSWORD: false,    // 不記住密碼
});

export const VENDOR_PATHS = Object.freeze({
  CODEMIRROR: "vendor/codemirror/",
  MONACO: "vendor/monaco/",
  TREE_SITTER: "vendor/tree-sitter/",
  LEZER: "vendor/lezer/",
  COMPILER_WASM: "vendor/compiler-wasm/",
  TRANSFORMERS: "vendor/transformers/",
  MODEL_ZH_EN: "models/opus-mt-zh-en/",
  MODEL_EN_ID: "models/opus-mt-en-id/",
  HYPERFORMULA: "vendor/hyperformula/",
  SHEETJS: "vendor/sheetjs/",
  ZIP_JS: "vendor/zip-js/",
  PDF_LIB: "vendor/pdf-lib/",
  FONT_TC: "fonts/NotoSansTC/",
  FONT_SC: "fonts/NotoSansSC/",
  FONT_SUBSET: "vendor/font-subset/",
  PAPAPARSE: "vendor/papaparse/",
  DIFF: "vendor/diff/",
  PE_LIBRARY: "vendor/pe-library/",
});
// ======== [2/3] END ========

// ======== [3/3] 介面語言、快捷鍵定義與公用限制檢查函式 (完整結構) ========
export const I18N_KEYS = Object.freeze({
  "zh-TW": { appTitle: "Web Visual IDE", upload: "上傳檔案", exportBtn: "匯出／下載", shortcuts: "快捷鍵", theme: "主題" },
  "en":    { appTitle: "Web Visual IDE", upload: "Upload", exportBtn: "Export", shortcuts: "Shortcuts", theme: "Theme" },
  // 預留：de, fr, ja, ko, id
});

export const SHORTCUTS = Object.freeze([
  { keys: "Ctrl/Cmd+S", action: "saveOrExport", label: "儲存／匯出" },
  { keys: "Ctrl/Cmd+O", action: "openFile", label: "開啟檔案" },
  { keys: "Ctrl/Cmd+F", action: "search", label: "搜尋" },
  { keys: "Ctrl/Cmd+H", action: "replace", label: "取代" },
  { keys: "Ctrl/Cmd+Z", action: "undo", label: "復原" },
  { keys: "Ctrl/Cmd+Y", action: "redo", label: "重做" },
  { keys: "Ctrl/Cmd+/", action: "toggleComment", label: "註解切換" },
  { keys: "Ctrl/Cmd+B", action: "format", label: "格式化" },
  { keys: "Ctrl/Cmd+Shift+P", action: "commandPalette", label: "命令面板" },
  { keys: "F5", action: "runTest", label: "模擬測試" },
  { keys: "Ctrl/Cmd+1..9", action: "switchTab", label: "切換分頁" },
  { keys: "Ctrl/Cmd+W", action: "closeTab", label: "關閉分頁" },
  { keys: "Esc", action: "closeModal", label: "關閉彈窗" },
  { keys: "Alt+ArrowUp/Down", action: "moveLine", label: "移動行" },
  { keys: "Ctrl/Cmd+D", action: "selectNextMatch", label: "選取下一個相同字" },
]);

export function isMobileDevice() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth <= 860;
}

export function checkUploadLimit(bytes) {
  const mb = bytes / (1024 * 1024);
  if (isMobileDevice() && mb > APP_CONFIG.LIMITS.MOBILE_UPLOAD_MAX_MB) {
    return { allowed: false, warn: true, reason: `手機上傳上限 ${APP_CONFIG.LIMITS.MOBILE_UPLOAD_MAX_MB}MB，超過禁止` };
  }
  if (!isMobileDevice() && mb > APP_CONFIG.LIMITS.DESKTOP_UPLOAD_WARN_MB) {
    return { allowed: true, warn: true, reason: `檔案大於 ${APP_CONFIG.LIMITS.DESKTOP_UPLOAD_WARN_MB}MB，請注意記憶體用量` };
  }
  return { allowed: true, warn: false, reason: "" };
}
// ======== [3/3] END ========