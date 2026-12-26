// ======== [1/4] 入口初始化、主題與介面語言設定 (跟系統深淺色 + Safe-area 標記) ========
import { APP_CONFIG, I18N_KEYS, isMobileDevice } from "./config.js";

const state = {
  theme: APP_CONFIG.DEFAULT_THEME,
  lang: APP_CONFIG.DEFAULT_LANG,
  activeTool: "html",
  activeFile: "html",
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
  if (btn) {
    btn.addEventListener("click", toggleTheme);
  }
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
// ======== [1/4] END ========

// ======== [2/4] 手機 Safe-area 標記與工具分頁切換邏輯 (12 個工具區塊顯示控制) ========
function initSafeArea() {
  const isStandalone = window.navigator.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  if (isStandalone) {
    document.body.classList.add("ios-standalone");
  }
}

function initToolTabs() {
  const tabs = document.querySelectorAll(".tool-tab");
  const workspace = document.getElementById("mainWorkspace");
  const panels = {
    diagnose: document.getElementById("diagnosePanel"),
    translate: document.getElementById("translatePanel"),
    spreadsheet: document.getElementById("spreadsheetPanel"),
    zip: document.getElementById("zipPanel"),
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const tool = tab.dataset.tool;
      state.activeTool = tool;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (workspace) {
        workspace.style.display = (tool === "html" || tool === "python" || tool === "cmdbat" ||
          tool === "powershell" || tool === "swift" || tool === "csharp" ||
          tool === "cpp" || tool === "rust" || tool === "dll") ? "" : "none";
      }
      Object.entries(panels).forEach(([key, el]) => {
        if (el) el.classList.toggle("active", key === tool);
      });
    });
  });
}
// ======== [2/4] END ========

// ======== [3/4] 檔案分頁切換與快捷鍵一覽提示初始化 (2 秒 Toast 與鍵盤綁定) ========
function initFileTabs() {
  const tabs = document.querySelectorAll(".file-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const file = tab.dataset.file;
      state.activeFile = file;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      window.dispatchEvent(new CustomEvent("app:file-change", { detail: { file } }));
    });
  });
}

function initShortcuts() {
  const btn = document.getElementById("btnShortcuts");
  const toast = document.getElementById("shortcutToast");
  let timer = null;

  const showToast = () => {
    if (!toast) return;
    toast.textContent = "快捷鍵：S 匯出、O 開啟、F 搜尋、H 取代、B 格式化、F5 測試";
    toast.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("show"), APP_CONFIG.LIMITS.SHORTCUT_TOAST_MS);
  };

  if (btn) btn.addEventListener("click", showToast);

  window.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.shiftKey && e.key.toLowerCase() === "p") {
      e.preventDefault();
      showToast();
    }
    if (e.key === "F5") {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("app:run-test"));
    }
  });
}
// ======== [3/4] END ========

// ======== [4/4] 上傳／匯出／模擬測試事件掛載與主初始化入口 (啟動流程) ========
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

function initApp() {
  initSafeArea();
  initTheme();
  initLang();
  applyI18n(state.lang);
  initToolTabs();
  initFileTabs();
  initShortcuts();
  initTopActions();
  if (isMobileDevice()) {
    document.body.classList.add("is-mobile");
  }
  window.dispatchEvent(new CustomEvent("app:ready"));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

export { state };
// ======== [4/4] END ========