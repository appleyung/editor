// ======== [1/2] HyperFormula 公式引擎封裝（支援 Excel/Google 常用公式） ========
let hfInstance = null;
let hfAvailable = false;

export function initHyperFormula(sheetData = []) {
  if (!window.HyperFormula || typeof window.HyperFormula.buildFromSheets !== "function") {
    hfAvailable = false;
    return null;
  }
  try {
    hfInstance = window.HyperFormula.buildFromSheets(
      { Sheet1: sheetData },
      { licenseKey: "gpl-v3" }
    );
    hfAvailable = true;
    return hfInstance;
  } catch {
    hfAvailable = false;
    return null;
  }
}

export function setCellFormula(row, col, formula) {
  if (!hfInstance) return null;
  try {
    hfInstance.setCellContents({ sheet: 0, col, row }, [[formula]]);
    return hfInstance.getCellValue({ sheet: 0, col, row });
  } catch {
    return "#ERROR!";
  }
}

export function getCellValue(row, col) {
  if (!hfInstance) return "";
  try {
    const val = hfInstance.getCellValue({ sheet: 0, col, row });
    return val ?? "";
  } catch {
    return "#ERROR!";
  }
}
// ======== [1/2] END ========

// ======== [2/2] 公式引擎狀態與重建 ========
export function isHyperFormulaReady() {
  return hfAvailable && Boolean(hfInstance);
}

export function destroyHyperFormula() {
  if (hfInstance && typeof hfInstance.destroy === "function") {
    try { hfInstance.destroy(); } catch {}
  }
  hfInstance = null;
  hfAvailable = false;
}
// ======== [2/2] END ========
