// ======== [1/2] 試算表匯出：xlsx、xls、csv、tsv、json、md、txt ========
import { exportSheetsToXlsx, hasFormulaCells } from "../spreadsheet/sheetJsBridge.js";
import { encodeTextWithBom } from "../spreadsheet/encoding.js";
import { showToast } from "../ui/toast.js";

export function exportSheetByFormat(format, sheets = [], options = {}) {
  const first = sheets[0] || { name: "Sheet1", data: [] };
  const { codepage = "65001", hasBom = false } = options;

  if (format === "xlsx") {
    const buf = exportSheetsToXlsx(sheets);
    return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  if (format === "xls") {
    return new Blob([exportSheetsToXlsx(sheets)], { type: "application/vnd.ms-excel" });
  }
  if (format === "csv" || format === "tsv") {
    const delim = format === "tsv" ? "\t" : ",";
    const text = (first.data || []).map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(delim)).join("\n");
    return new Blob([encodeTextWithBom(text, codepage, hasBom)], { type: "text/csv;charset=utf-8" });
  }
  if (format === "json") {
    return new Blob([JSON.stringify(sheets, null, 2)], { type: "application/json" });
  }
  if (format === "md") {
    return new Blob([toMarkdownTable(first.data || [])], { type: "text/markdown" });
  }
  if (format === "txt") {
    const text = (first.data || []).map((r) => r.join("\t")).join("\n");
    return new Blob([encodeTextWithBom(text, codepage, hasBom)], { type: "text/plain" });
  }
  showToast(`不支援匯出格式：${format}`, "warn");
  return null;
}
// ======== [1/2] END ========

// ======== [2/2] Markdown 表格轉換與公式保留警告 ========
function toMarkdownTable(data) {
  if (!data || data.length === 0) return "";
  const header = data[0] || [];
  const sep = header.map(() => "---").join(" | ");
  const rows = data.slice(1).map((r) => r.map((c) => String(c ?? "")).join(" | "));
  return [`| ${header.join(" | ")} |`, `| ${sep} |`, ...rows.map((r) => `| ${r} |`)].join("\n");
}

export function warnIfFormulasPresent(sheets = []) {
  if (hasFormulaCells(sheets)) {
    showToast("提示：匯出 CSV/TSV/TXT 時公式會轉成文字或計算值，建議改用 xlsx 保留公式", "warn", 4000);
  }
}
// ======== [2/2] END ========
