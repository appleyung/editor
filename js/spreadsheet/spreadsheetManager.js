// ======== [1/3] 試算表管理器初始化、多檔分頁與工具列事件 ========
import { showToast } from "../ui/toast.js";
import { initTableUI } from "./tableUI.js";

const sheetState = {
  files: new Map(), // fileId -> { name, sheets: [], activeSheetIndex }
  activeFileId: null,
  codepage: "65001",
  hasBom: false,
};

export function initSpreadsheetManager() {
  bindToolbarButtons();
  window.addEventListener("app:sheet-files-upload", (e) => {
    const files = e.detail?.files || [];
    files.forEach((f) => addSpreadsheetFile(f.name, f.sheets || []));
  });
}

function bindToolbarButtons() {
  const btnAdd = document.getElementById("btnAddSheetTab");
  if (btnAdd) {
    btnAdd.addEventListener("click", () => {
      const id = `sheet_${Date.now()}`;
      addSpreadsheetFile("未命名.xlsx", [{ name: "Sheet1", data: [["", ""], ["", ""]] }], id);
    });
  }
  const selCp = document.getElementById("selCodepage");
  if (selCp) {
    selCp.addEventListener("change", () => {
      sheetState.codepage = selCp.value;
    });
  }
  const chkBom = document.getElementById("chkBom");
  if (chkBom) {
    chkBom.addEventListener("change", () => {
      sheetState.hasBom = chkBom.checked;
    });
  }
}
// ======== [1/3] END ========

// ======== [2/3] 多檔加入、分頁切換與檔案狀態管理 ========
export function addSpreadsheetFile(name, sheets = [], explicitId = null) {
  const id = explicitId || `file_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  sheetState.files.set(id, {
    id,
    name: String(name || "未命名"),
    sheets: sheets.length > 0 ? sheets : [{ name: "Sheet1", data: [["A1", "B1"]] }],
    activeSheetIndex: 0,
  });
  if (!sheetState.activeFileId) {
    sheetState.activeFileId = id;
  }
  renderSheetFileTabs();
  if (sheetState.activeFileId === id) {
    renderActiveSheet();
  }
  showToast(`已加入試算表檔案：${name}`, "success", 1500);
}

export function getActiveSpreadsheet() {
  return sheetState.activeFileId ? sheetState.files.get(sheetState.activeFileId) || null : null;
}

function renderSheetFileTabs() {
  const panel = document.getElementById("spreadsheetPanel");
  if (!panel) return;
  let tabBar = panel.querySelector(".sheet-file-tabs");
  if (!tabBar) {
    tabBar = document.createElement("div");
    tabBar.className = "sheet-file-tabs";
    panel.insertBefore(tabBar, panel.querySelector("#spreadsheetContainer"));
  }
  tabBar.innerHTML = "";
  sheetState.files.forEach((file) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sheet-file-tab${file.id === sheetState.activeFileId ? " active" : ""}`;
    btn.textContent = file.name;
    btn.addEventListener("click", () => {
      sheetState.activeFileId = file.id;
      renderSheetFileTabs();
      renderActiveSheet();
    });
    tabBar.appendChild(btn);
  });
}
// ======== [2/3] END ========

// ======== [3/3] 目前工作表渲染與狀態匯出 ========
function renderActiveSheet() {
  const file = getActiveSpreadsheet();
  const container = document.getElementById("spreadsheetContainer");
  if (!file || !container) return;
  const sheet = file.sheets[file.activeSheetIndex] || file.sheets[0];
  initTableUI(container, sheet?.data || [[""]], {
    onCellChange: (r, c, val) => {
      if (!sheet.data[r]) sheet.data[r] = [];
      sheet.data[r][c] = val;
    },
  });
}

export function getSpreadsheetState() {
  return {
    activeFileId: sheetState.activeFileId,
    fileCount: sheetState.files.size,
    codepage: sheetState.codepage,
    hasBom: sheetState.hasBom,
  };
}
// ======== [3/3] END ========
