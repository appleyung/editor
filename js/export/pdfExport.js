// ======== [1/3] PDF 匯出初始化、字型按需載入與繁簡中支援 ========
import { VENDOR_PATHS } from "../config.js";
import { showToast } from "../ui/toast.js";
import { startIndeterminateProgress, stopIndeterminateProgress } from "../ui/progress.js";

const fontCache = new Map();

export async function exportCodeToPdf({ title = "Document", content = "", lang = "zh-TW" } = {}) {
  if (!window.PDFLib || !window.PDFLib.PDFDocument) {
    showToast("未載入 vendor/pdf-lib/pdf-lib.min.js", "error");
    return null;
  }

  startIndeterminateProgress("生成 PDF 中...");
  try {
    const { PDFDocument, rgb } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    let font = null;

    try {
      const fontBytes = await loadChineseFontBytes(lang);
      font = await pdfDoc.embedFont(fontBytes, { subset: true });
    } catch {
      font = await pdfDoc.embedFont(window.PDFLib.StandardFonts.Helvetica);
    }

    const page = pdfDoc.addPage([595.28, 841.89]);
    const lines = String(content || "").split("\n");
    let y = 800;
    for (const line of lines.slice(0, 45)) {
      page.drawText(line || " ", {
        x: 40, y, size: 10, font, color: rgb(0.1, 0.1, 0.1), maxWidth: 515,
      });
      y -= 16;
    }
    const bytes = await pdfDoc.save();
    return new Blob([bytes], { type: "application/pdf" });
  } catch (err) {
    showToast(`PDF 生成失敗：${err.message}`, "error");
    return null;
  } finally {
    stopIndeterminateProgress();
  }
}
// ======== [1/3] END ========

// ======== [2/3] 中文字型按需下載與子集化預留 ========
async function loadChineseFontBytes(lang) {
  const isSimplified = lang === "zh-CN";
  const key = isSimplified ? "sc" : "tc";
  if (fontCache.has(key)) return fontCache.get(key);

  const url = isSimplified
    ? `${VENDOR_PATHS.FONT_SC}NotoSansSC-Regular.otf`
    : `${VENDOR_PATHS.FONT_TC}NotoSansTC-Regular.otf`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`字型下載失敗: ${url}`);
  const buf = await res.arrayBuffer();
  fontCache.set(key, buf);
  return buf;
}

export function preloadChineseFont(lang = "zh-TW") {
  return loadChineseFontBytes(lang).then(() => true).catch(() => false);
}
// ======== [2/3] END ========

// ======== [3/3] 表格資料轉 PDF 預留與字型快取狀態 ========
export async function exportTableToPdf(sheetData = [], fileName = "table.pdf") {
  const text = sheetData.map((row) => row.join(" | ")).join("\n");
  return exportCodeToPdf({ title: fileName, content: text, lang: "zh-TW" });
}

export function getPdfFontCacheStatus() {
  return { tcLoaded: fontCache.has("tc"), scLoaded: fontCache.has("sc") };
}
// ======== [3/3] END ========
