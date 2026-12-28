// ======== [1/1] SheetJS Bridge (CDN) ========
let XLSX = null;

export async function loadSheetJS() {
  if (XLSX) return XLSX;
  // full build with writing
  await new Promise((resolve, reject) => {
    if (window.XLSX) { resolve(); return; }
    const s = document.createElement("script");
    s.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  XLSX = window.XLSX;
  return XLSX;
}

export async function readWorkbook(file) {
  const X = await loadSheetJS();
  const buf = await file.arrayBuffer();
  const wb = X.read(buf, { type: "array", codepage: 65001 });
  return wb;
}

export function sheetToJson(wb, sheetName) {
  const X = window.XLSX;
  const name = sheetName || wb.SheetNames[0];
  const sheet = wb.Sheets[name];
  return X.utils.sheet_to_json(sheet, { header: 1, defval: "" });
}

export async function writeWorkbook(data, type = "xlsx", sheetName = "Sheet1") {
  const X = await loadSheetJS();
  const ws = X.utils.aoa_to_sheet(data);
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, sheetName);
  const out = X.write(wb, { bookType: type, type: "array" });
  return new Blob([out], {
    type: type === "csv" ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
// ======== [1/1] END ========
