// ======== [1/3] 上傳管理器初始化、拖放上傳、檔案類型分流與安全防路徑穿越 ========
import { checkMultipleFilesLimit } from "./limits.js";
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";
import { addSpreadsheetFile } from "../spreadsheet/spreadsheetManager.js";
import { parseExcelBuffer, parseCsvToSheet } from "../spreadsheet/sheetJsBridge.js";
import { decodeBuffer, detectCsvEncoding } from "../spreadsheet/encoding.js";
import { setFileContent } from "../editor/editorManager.js";

export function initUploader() {
  window.addEventListener("app:files-upload", async (e) => {
    const files = e.detail?.files || [];
    if (files.length === 0) return;
    await processUploadedFiles(files);
  });
  bindDropZone();
}

function bindDropZone() {
  const preview = document.getElementById("previewContainer");
  if (!preview) return;
  preview.addEventListener("dragover", (e) => e.preventDefault());
  preview.addEventListener("drop", async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length > 0) await processUploadedFiles(files);
  });
}
// ======== [1/3] END ========

// ======== [2/3] 檔案大小檢查、警告同意與各格式分流（zip/csv/xlsx/dll/code） ========
async function processUploadedFiles(files) {
  const checks = checkMultipleFilesLimit(files);
  const blocked = checks.filter((c) => !c.allowed);
  if (blocked.length > 0) {
    showToast(blocked[0].reason, "error", 4000);
    return;
  }
  const warned = checks.filter((c) => c.warn);
  if (warned.length > 0) {
    const proceed = await new Promise((resolve) => {
      confirmRiskModal({
        title: "大檔案警告",
        message: warned[0].reason + "\n確定要繼續上傳嗎？",
        confirmText: "繼續上傳",
        onConfirm: () => resolve(true),
      });
    });
    if (!proceed) return;
  }

  for (const file of files) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (ext === "zip") {
      window.dispatchEvent(new CustomEvent("app:zip-upload", { detail: { file } }));
    } else if (ext === "csv") {
      await handleCsvUpload(file);
    } else if (ext === "xlsx" || ext === "xls") {
      await handleExcelUpload(file);
    } else if (ext === "dll") {
      const buf = await file.arrayBuffer();
      window.dispatchEvent(new CustomEvent("app:dll-upload", { detail: { file, buffer: buf } }));
    } else {
      await handleTextOrCodeUpload(file, ext);
    }
  }
}
// ======== [2/3] END ========

// ======== [3/3] CSV/Excel 解析匯入試算表與純文字程式碼載入編輯器 ========
async function handleCsvUpload(file) {
  const buf = await file.arrayBuffer();
  const { hasBom } = detectCsvEncoding(new Uint8Array(buf));
  const text = decodeBuffer(buf, "65001", hasBom);
  const sheet = parseCsvToSheet(text);
  addSpreadsheetFile(file.name, [sheet]);
}

async function handleExcelUpload(file) {
  try {
    const buf = await file.arrayBuffer();
    const parsed = await parseExcelBuffer(buf, file.name);
    addSpreadsheetFile(file.name, parsed.sheets);
  } catch (err) {
    showToast(`Excel 解析失敗：${err.message}`, "error");
  }
}

async function handleTextOrCodeUpload(file, ext) {
  const text = await file.text();
  const mapExt = { html: "html", css: "css", js: "js1", py: "py" };
  if (mapExt[ext]) {
    setFileContent(mapExt[ext], text);
    window.dispatchEvent(new CustomEvent("app:file-change", { detail: { file: mapExt[ext] } }));
    showToast(`已載入 ${file.name} 到編輯器`, "success");
  } else {
    showToast(`已讀取檔案：${file.name}（${text.length} 字元）`, "info");
  }
}
// ======== [3/3] END ========
