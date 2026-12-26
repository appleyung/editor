// ======== [1/4] 匯入全部已出模組與全域狀態定義 (完整結構) ========
import { APP_CONFIG, I18N_KEYS, isMobileDevice } from "./config.js";
import { initLayout, toggleSidePanel, closeAllMobileDrawers } from "./ui/layout.js";
import { initTabs, activateToolTab, activateFileTab } from "./ui/tabs.js";
import { initToast, showToast } from "./ui/toast.js";
import { initProgress } from "./ui/progress.js";
import { initShortcuts } from "./ui/shortcuts.js";
import { initA11y } from "./ui/a11y.js";
import { initEditorManager, getFileContent } from "./editor/editorManager.js";
import { initEditorHighlight } from "./editor/highlight.js";
import { initDrafts } from "./editor/drafts.js";
import { initIframeBridge } from "./preview/iframeBridge.js";
import { initDragMove } from "./preview/dragMove.js";
import { initLayers } from "./preview/layers.js";
import { initSyncCode } from "./preview/syncCode.js";
import { initElementTree } from "./preview/elementTree.js";
import { initPropsPanel } from "./preview/propsPanel.js";
import { initSimulator } from "./runtime/simulator.js";
import { initSnippetManager } from "./snippets/snippetManager.js";
import { initDiagnoseManager } from "./diagnose/diagnoseManager.js";

const state = {
  theme: APP_CONFIG.DEFAULT_THEME,
  lang: APP_CONFIG.DEFAULT_LANG,
};

function initTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem("app-theme") || APP_CONFIG.DEFAULT_THEME;
  state.theme = saved;
  if (saved === "dark" || saved === "light") {
    root.setAttribute("data-theme", saved);
  } else {
    root.removeAttribute("data-theme");
  }
  const btn = document.getElementById("btnTheme");
  if (btn) btn.addEventListener("click", toggleTheme);
}

function toggleTheme() {
  const root = document.documentElement;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const current = state.theme === "system" ? (prefersDark ? "dark" : "light") : state.theme;
  const next = current === "dark" ? "light" : "dark";
  state.theme = next;
  root.setAttribute("data-theme", next);
  localStorage.setItem("app-theme", next);
}
// ======== [1/4] END ========

// ======== [2/4] 介面語言切換、iPhone Safe-area 與頂欄上傳/匯出/測試事件 ========
function initLang() {
  const sel = document.getElementById("selLang");
  if (!sel) return;
  sel.value = state.lang;
  sel.addEventListener("change", (e) => {
    state.lang = e.target.value;
    document.documentElement.lang = state.lang;
    applyI18n(state.lang);
  });
}

function applyI18n(lang) {
  const dict = I18N_KEYS[lang] || I18N_KEYS["zh-TW"];
  const btnShortcuts = document.getElementById("btnShortcuts");
  const btnTheme = document.getElementById("btnTheme");
  const btnUpload = document.getElementById("btnUpload");
  const btnExport = document.getElementById("btnExport");
  if (btnShortcuts) btnShortcuts.textContent = dict.shortcuts;
  if (btnTheme) btnTheme.textContent = dict.theme;
  if (btnUpload) btnUpload.textContent = dict.upload;
  if (btnExport) btnExport.textContent = dict.exportBtn;
}

function initSafeArea() {
  const isStandalone = window.navigator.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  if (isStandalone) {
    document.body.classList.add("ios-standalone");
  }
}

function initTopActions() {
  const btnUpload = document.getElementById("btnUpload");
  const hiddenInput = document.getElementById("hiddenFileInput");
  if (btnUpload && hiddenInput) {
    btnUpload.addEventListener("click", () => hiddenInput.click());
    hiddenInput.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      window.dispatchEvent(new CustomEvent("app:files-upload", { detail: { files } }));
      hiddenInput.value = "";
    });
  }
  const btnExport = document.getElementById("btnExport");
  if (btnExport) {
    btnExport.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("app:export-request"));
    });
  }
  const btnRunTest = document.getElementById("btnRunTest");
  if (btnRunTest) {
    btnRunTest.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("app:run-test"));
    });
  }
}
// ======== [2/4] END ========

// ======== [3/4] 隱藏未啟用工具面板與初始化全部已出模組 ========
function hideAllToolPanelsInitially() {
  ["diagnosePanel", "translatePanel", "spreadsheetPanel", "zipPanel"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });
  document.querySelectorAll(".side-panel").forEach((el) => {
    el.classList.remove("mobile-open");
  });
}

function initAllModules() {
  initToast();
  initProgress();
  initA11y();
  initLayout();
  initTabs();
  initShortcuts();
  initEditorManager();
  initEditorHighlight();
  initDrafts();
  initIframeBridge();
  initDragMove();
  initLayers();
  initSyncCode();
  initElementTree();
  initPropsPanel();
  initSimulator();
  initSnippetManager();
  initDiagnoseManager();
}

function initApp() {
  hideAllToolPanelsInitially();
  initSafeArea();
  initTheme();
  initLang();
  applyI18n(state.lang);
  initTopActions();
  initAllModules();

  activateToolTab("html");
  activateFileTab("html");

  if (isMobileDevice()) {
    document.body.classList.add("is-mobile");
  }
  window.dispatchEvent(new CustomEvent("app:ready"));
}
// ======== [3/4] END ========

// ======== [4/4] DOM 載入判斷、啟動主入口與狀態匯出 (完整結構) ========
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

window.addEventListener("app:files-upload", (e) => {
  const files = e.detail?.files || [];
  if (files.length === 0) return;
  showToast(`已選取 ${files.length} 個檔案（上傳模組待接入）`, "info");
});

window.addEventListener("app:export-request", () => {
  window.dispatchEvent(new CustomEvent("app:open-export-panel"));
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllMobileDrawers();
  }
});

export { state };
// ======== [4/4] END ========