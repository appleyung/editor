// ======== [1/1] HyperFormula Engine (CDN) ========
let HF = null;
let instance = null;

export async function createEngine(data) {
  if (!HF) {
    const mod = await import(
      "https://cdn.jsdelivr.net/npm/hyperformula@2.7.1/dist/hyperformula.mjs"
    );
    HF = mod.HyperFormula || mod.default?.HyperFormula || mod.default;
  }
  if (instance) {
    instance.destroy();
    instance = null;
  }
  // data: 2D array
  instance = HF.buildFromArray(data || [[""]], {
    licenseKey: "gpl-v3",
  });
  return instance;
}

export function getCellValue(row, col) {
  if (!instance) return null;
  try {
    return instance.getCellValue({ sheet: 0, row, col });
  } catch {
    return null;
  }
}

export function setCell(row, col, value) {
  if (!instance) return;
  instance.setCellContents({ sheet: 0, row, col }, [[value]]);
}
// ======== [1/1] END ========
