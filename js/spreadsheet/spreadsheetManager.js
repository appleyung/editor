// ======== [1/1] Spreadsheet Manager ========
import { readWorkbook, sheetToJson, writeWorkbook } from "./sheetJsBridge.js";
import { renderTable } from "./tableUI.js";

let currentData = [];
let currentWb = null;

export function init() {
  const input = document.getElementById("ssFileInput");
  const body = document.getElementById("spreadsheetBody");
  input?.addEventListener("change", async () => {
    const files = [...(input.files || [])];
    if (!files.length) return;
    try {
      currentWb = await readWorkbook(files[0]);
      currentData = sheetToJson(currentWb);
      if (body) {
        body.innerHTML = "";
        const toolbar = document.createElement("div");
        toolbar.className = "ss-toolbar";
        toolbar.innerHTML = `
          <button type="button" class="bubble-btn" id="ssExportXlsx">匯出 XLSX</button>
          <button type="button" class="bubble-btn" id="ssExportCsv">匯出 CSV</button>
          <span style="font-size:12px;color:var(--text-muted)">${files[0].name} · ${currentWb.SheetNames.join(", ")}</span>
        `;
        body.appendChild(toolbar);
        const grid = document.createElement("div");
        grid.className = "ss-grid-wrap";
        grid.style.marginTop = "8px";
        grid.style.maxHeight = "60vh";
        body.appendChild(grid);
        renderTable(grid, currentData);

        toolbar.querySelector("#ssExportXlsx")?.addEventListener("click", async () => {
          const blob = await writeWorkbook(currentData, "xlsx");
          download(blob, "export.xlsx");
        });
        toolbar.querySelector("#ssExportCsv")?.addEventListener("click", async () => {
          const blob = await writeWorkbook(currentData, "csv");
          download(blob, "export.csv");
        });
      }
      window.__wvi?.showToast?.(`已載入 ${files[0].name}`, "success");
    } catch (e) {
      console.error(e);
      window.__wvi?.showToast?.("讀取失敗：" + e.message, "error");
    }
  });
}

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function loadFile(file) {
  currentWb = await readWorkbook(file);
  currentData = sheetToJson(currentWb);
  return currentData;
}
// ======== [1/1] END ========
