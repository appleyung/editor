// ======== [1/2] SheetJS (xls/xlsx) 讀寫橋接與多工作表解析 ========
export async function parseExcelBuffer(arrayBuffer, fileName = "file.xlsx") {
  if (!window.XLSX) {
    throw new Error("未載入 vendor/sheetjs/xlsx.full.min.js");
  }
  const wb = window.XLSX.read(arrayBuffer, { type: "array" });
  const sheets = wb.SheetNames.map((sheetName) => {
    const ws = wb.Sheets[sheetName];
    const data = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    return { name: sheetName, data };
  });
  return { fileName, sheets };
}

export function exportSheetsToXlsx(sheets = []) {
  if (!window.XLSX) throw new Error("SheetJS 未載入");
  const wb = window.XLSX.utils.book_new();
  sheets.forEach((s) => {
    const ws = window.XLSX.utils.aoa_to_sheet(s.data || []);
    window.XLSX.utils.book_append_sheet(wb, ws, s.name || "Sheet1");
  });
  return window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
}
// ======== [1/2] END ========

// ======== [2/2] CSV 匯入／匯出與公式保留警告 ========
export function parseCsvToSheet(csvText) {
  if (window.Papa && typeof window.Papa.parse === "function") {
    const res = window.Papa.parse(String(csvText || ""), { skipEmptyLines: true });
    return { name: "Sheet1", data: res.data || [] };
  }
  const rows = String(csvText || "").split(/\r?\n/).map((line) => line.split(","));
  return { name: "Sheet1", data: rows };
}

export function hasFormulaCells(sheets = []) {
  return sheets.some((s) =>
    (s.data || []).some((row) =>
      (row || []).some((cell) => typeof cell === "string" && cell.trim().startsWith("="))
    )
  );
}
// ======== [2/2] END ========
