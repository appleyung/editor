// ======== [1/4] 安全動態載入器與基礎狀態 ========
import { APP_CONFIG, I18N_KEYS, isMobileDevice } from "./config.js";

const state = {
  theme: APP_CONFIG.DEFAULT_THEME,
  lang: APP_CONFIG.DEFAULT_LANG,
  loadedModules: [],
  missingModules: [],
};

async function safeImport(path, initFnName, ...args) {
  try {
    const mod = await import(path);
    const fn = mod[initFnName];
    if (typeof fn === "function") {
      fn(...args);
      state.loadedModules.push(path);
    }
    return mod;
  } catch (err) {
    state.missingModules.push(path);
    console.warn(`[略過未載入模組] ${path}:`, err?.message || err);
    return null;
  }
}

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

// ======== [2/4] 介面語言、Safe-area 與頂部操作事件 ========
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
  if (isStandalone) document.body.classList.add("ios-standalone");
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

function hideAllToolPanelsInitially() {
  ["diagnosePanel", "translatePanel", "spreadsheetPanel", "zipPanel"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });
  document.querySelectorAll(".side-panel").forEach((el) => {
    el.classList.remove("mobile-open");
  });
}

// ======== [3/4] 動態載入所有已存在模組 ========
async function loadAllAvailableModules() {
  const tasks = [
    safeImport("./ui/toast.js", "initToast"),
    safeImport("./ui/progress.js", "initProgress"),
    safeImport("./ui/a11y.js", "initA11y"),
    safeImport("./ui/layout.js", "initLayout"),
    safeImport("./ui/tabs.js", "initTabs"),
    safeImport("./ui/shortcuts.js", "initShortcuts"),
    safeImport("./editor/editorManager.js", "initEditorManager"),
    safeImport("./editor/highlight.js", "initEditorHighlight"),
    safeImport("./editor/drafts.js", "initDrafts"),
    safeImport("./preview/iframeBridge.js", "initIframeBridge"),
    safeImport("./preview/dragMove.js", "initDragMove"),
    safeImport("./preview/layers.js", "initLayers"),
    safeImport("./preview/syncCode.js", "initSyncCode"),
    safeImport("./preview/elementTree.js", "initElementTree"),
    safeImport("./preview/propsPanel.js", "initPropsPanel"),
    safeImport("./runtime/simulator.js", "initSimulator"),
    safeImport("./snippets/snippetManager.js", "initSnippetManager"),
    safeImport("./diagnose/diagnoseManager.js", "initDiagnoseManager"),
    safeImport("./translate/translateManager.js", "initTranslateManager"),
    safeImport("./spreadsheet/spreadsheetManager.js", "initSpreadsheetManager"),
    safeImport("./zip/zipUpload.js", "initZipUpload"),
    safeImport("./upload/uploader.js", "initUploader"),
    safeImport("./misc/errorReport.js", "initErrorReport"),
  ];
  await Promise.allSettled(tasks);
}

async function initApp() {
  initSafeArea();
  initTheme();
  initLang();
  applyI18n(state.lang);
  initTopActions();

  await loadAllAvailableModules();
  hideAllToolPanelsInitially();

  try {
    const tabsMod = await import("./ui/tabs.js");
    if (typeof tabsMod.activateToolTab === "function") {
      tabsMod.activateToolTab("html");
    }
    if (typeof tabsMod.activateFileTab === "function") {
      tabsMod.activateFileTab("html");
    }
  } catch {}

  hideAllToolPanelsInitially();

  // 強制初始渲染：唔靠事件，直接將預設 HTML 寫入預覽 iframe
  setTimeout(async () => {
    try {
      const edMod = await import("./editor/editorManager.js");
      const bridgeMod = await import("./preview/iframeBridge.js");
      const html = edMod.getFileContent ? edMod.getFileContent("html") : "";
      const css = edMod.getFileContent ? edMod.getFileContent("css") : "";
      if (bridgeMod.renderPreview) {
        bridgeMod.renderPreview({ html, css, jsList: [] });
      }
    } catch (e) {
      console.warn("初始預覽渲染失敗:", e);
    }
  }, 200);

  if (isMobileDevice()) {
    document.body.classList.add("is-mobile");
  }
  window.dispatchEvent(new CustomEvent("app:ready", {
    detail: { loaded: state.loadedModules, missing: state.missingModules }
  }));
}
// ======== [3/4] END ========

// ======== [4/4] 啟動入口與事件監聽 ========
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

window.addEventListener("app:files-upload", (e) => {
  const files = e.detail?.files || [];
  if (files.length === 0) return;
  console.info(`已選取 ${files.length} 個檔案`);
});

window.addEventListener("app:export-request", () => {
  window.dispatchEvent(new CustomEvent("app:open-export-panel"));
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".side-panel.mobile-open").forEach((el) => {
      el.classList.remove("mobile-open");
    });
  }
});

export { state };