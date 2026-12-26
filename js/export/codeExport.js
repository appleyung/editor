// ======== [1/2] 程式碼匯出：依副檔名產生對應 Blob (html/css/js/py/txt/xml/yaml/yml/ini/sql/log/diff/svg) ========
import { showToast } from "../ui/toast.js";

const MIME_MAP = {
  html: "text/html;charset=utf-8",
  css: "text/css;charset=utf-8",
  js: "text/javascript;charset=utf-8",
  py: "text/x-python;charset=utf-8",
  txt: "text/plain;charset=utf-8",
  xml: "application/xml;charset=utf-8",
  yaml: "text/yaml;charset=utf-8",
  yml: "text/yaml;charset=utf-8",
  ini: "text/plain;charset=utf-8",
  sql: "application/sql;charset=utf-8",
  log: "text/plain;charset=utf-8",
  diff: "text/plain;charset=utf-8",
  svg: "image/svg+xml;charset=utf-8",
};

export function exportCodeAsBlob(ext, content) {
  const safeExt = String(ext || "txt").toLowerCase();
  const mime = MIME_MAP[safeExt] || "text/plain;charset=utf-8";
  return new Blob([String(content ?? "")], { type: mime });
}

export function getEditableExtensionList() {
  return ["txt", "xml", "yaml", "yml", "ini", "sql", "py", "html", "css", "js", "log", "diff", "svg"];
}
// ======== [1/2] END ========

// ======== [2/2] 專案全檔匯出物件與副檔名對應 ========
export function buildProjectFilesExport(fileBuffers = {}) {
  const map = {
    html: "index.html",
    css: "style.css",
    js1: "script1.js",
    js2: "script2.js",
    js3: "script3.js",
    py: "main.py",
  };
  return Object.entries(fileBuffers).map(([key, content]) => ({
    filename: map[key] || `${key}.txt`,
    ext: (map[key] || `${key}.txt`).split(".").pop(),
    content,
  }));
}

export function validateExportExtension(ext) {
  const ok = getEditableExtensionList().includes(String(ext || "").toLowerCase());
  if (!ok) showToast(`副檔名 .${ext} 可能不支援`, "warn");
  return ok;
}
// ======== [2/2] END ========
