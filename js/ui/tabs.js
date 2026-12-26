// ======== [1/3] 分頁模組狀態定義與初始化入口 ========
import { syncVisibleToolPanels } from "./layout.js";

const tabState = {
  activeTool: "html",
  activeFile: "html",
  toolOrder: [],
  fileOrder: ["html", "css", "js1", "js2", "js3", "py"],
  dirtyFiles: new Set(),
};

export function initTabs() {
  collectTabOrders();
  bindToolTabs();
  bindFileTabs();
  bindTabKeyboard();
  bindTabShortcuts();
}

function collectTabOrders() {
  const toolTabs = Array.from(document.querySelectorAll(".tool-tab"));
  tabState.toolOrder = toolTabs.map((t) => t.dataset.tool).filter(Boolean);
  const fileTabs = Array.from(document.querySelectorAll(".file-tab"));
  if (fileTabs.length > 0) {
    tabState.fileOrder = fileTabs.map((t) => t.dataset.file).filter(Boolean);
  }
}

export function getTabState() {
  return {
    activeTool: tabState.activeTool,
    activeFile: tabState.activeFile,
    dirtyFiles: Array.from(tabState.dirtyFiles),
  };
}


// ======== [2/3] 工具分頁與檔案分頁點擊切換邏輯 ========
function bindToolTabs() {
  const toolTabs = document.querySelectorAll(".tool-tab");
  toolTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const tool = tab.dataset.tool;
      if (tool) activateToolTab(tool);
    });
  });
}

export function activateToolTab(toolId) {
  tabState.activeTool = toolId;
  const toolTabs = document.querySelectorAll(".tool-tab");
  toolTabs.forEach((t) => {
    const active = t.dataset.tool === toolId;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", active ? "true" : "false");
    t.setAttribute("tabindex", active ? "0" : "-1");
  });

  syncVisibleToolPanels(toolId);
  window.dispatchEvent(new CustomEvent("app:tool-change", { detail: { tool: toolId } }));

  const toolToFile = {
    html: "html",
    python: "py",
    cmdbat: "html",
    powershell: "html",
    swift: "html",
    csharp: "html",
    cpp: "html",
    rust: "html",
    dll: "html",
  };
  if (toolToFile[toolId]) {
    activateFileTab(toolToFile[toolId]);
  }
  if (toolId === "html") {
    window.dispatchEvent(new CustomEvent("app:preview-run-request"));
  }
}

function bindFileTabs() {
  const fileTabs = document.querySelectorAll(".file-tab");
  fileTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const file = tab.dataset.file;
      if (file) activateFileTab(file);
    });
  });
}

export function activateFileTab(fileId) {
  tabState.activeFile = fileId;
  const fileTabs = document.querySelectorAll(".file-tab");
  fileTabs.forEach((t) => {
    const active = t.dataset.file === fileId;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", active ? "true" : "false");
    t.setAttribute("tabindex", active ? "0" : "-1");
    updateDirtyIndicator(t, tabState.dirtyFiles.has(t.dataset.file));
  });

  window.dispatchEvent(new CustomEvent("app:file-change", { detail: { file: fileId } }));
}
// ======== [2/3] END ========

// ======== [3/3] 鍵盤導航、快捷鍵切換分頁與未儲存標記管理 ========
function bindTabKeyboard() {
  const groups = [document.querySelectorAll(".tool-tab"), document.querySelectorAll(".file-tab")];
  groups.forEach((tabs) => {
    tabs.forEach((tab, index) => {
      tab.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const nextIndex = (index + dir + tabs.length) % tabs.length;
        const nextTab = tabs[nextIndex];
        nextTab.focus();
        nextTab.click();
      });
    });
  });
}

function bindTabShortcuts() {
  window.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;

    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= 9) {
      const idx = num - 1;
      const toolTabs = document.querySelectorAll(".tool-tab");
      if (toolTabs[idx]) {
        e.preventDefault();
        toolTabs[idx].click();
      }
    }

    if (e.key.toLowerCase() === "w") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("app:close-tab-request", {
        detail: { tool: tabState.activeTool, file: tabState.activeFile }
      }));
    }
  });
}

export function markFileDirty(fileId, isDirty) {
  if (isDirty) tabState.dirtyFiles.add(fileId);
  else tabState.dirtyFiles.delete(fileId);
  const tab = document.querySelector(`.file-tab[data-file="${fileId}"]`);
  if (tab) updateDirtyIndicator(tab, isDirty);
}

function updateDirtyIndicator(tabEl, dirty) {
  const baseName = tabEl.dataset.baseName || tabEl.textContent.replace(/^\*/, "");
  tabEl.dataset.baseName = baseName;
  tabEl.textContent = dirty ? `*${baseName}` : baseName;
}