// ======== [1/2] Main Entry ========
import { FILES, DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS1, DEFAULT_JS2, DEFAULT_JS3, DEFAULT_PY, STORAGE_KEYS } from "./config.js";

const modules = {};

async function loadModule(path, name) {
  try {
    const mod = await import(path);
    modules[name] = mod;
    return mod;
  } catch (err) {
    console.warn(`[main] failed to load ${name}:`, err.message);
    return null;
  }
}

function hideAllToolPanels() {
  document.querySelectorAll(".tool-panel").forEach((el) => {
    el.classList.remove("active");
  });
  const drawer = document.getElementById("snippetDrawer");
  if (drawer) drawer.classList.remove("open");
}

function showToast(msg, type = "info", ms = 2800) {
  const box = document.getElementById("toastContainer");
  if (!box) return;
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `
    pointer-events:auto;padding:10px 18px;border-radius:999px;
    background:${type === "error" ? "#e17055" : type === "success" ? "#00b894" : "#252530"};
    color:#fff;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.35);
    opacity:0;transition:opacity .2s;
  `;
  box.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = "1"; });
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 250);
  }, ms);
}

window.__wvi = { modules, showToast, hideAllToolPanels };

async function boot() {
  // Theme — default light (match reference UI)
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  } else {
    document.documentElement.setAttribute("data-theme", "light");
  }

  // Load core modules (tolerate missing)
  await Promise.allSettled([
    loadModule("./ui/layout.js", "layout"),
    loadModule("./ui/tabs.js", "tabs"),
    loadModule("./ui/toast.js", "toast"),
    loadModule("./ui/modal.js", "modal"),
    loadModule("./ui/shortcuts.js", "shortcuts"),
    loadModule("./editor/editorManager.js", "editor"),
    loadModule("./editor/drafts.js", "drafts"),
    loadModule("./preview/iframeBridge.js", "preview"),
    loadModule("./snippets/snippetManager.js", "snippets"),
    loadModule("./diagnose/diagnoseManager.js", "diagnose"),
    loadModule("./translate/translateManager.js", "translate"),
    loadModule("./runtime/simulator.js", "simulator"),
    loadModule("./ui/a11y.js", "a11y"),
    loadModule("./zip/zipUpload.js", "zip"),
    loadModule("./spreadsheet/spreadsheetManager.js", "spreadsheet"),
    loadModule("./upload/uploader.js", "uploader"),
    loadModule("./misc/errorReport.js", "errorReport"),
  ]);

  hideAllToolPanels();
  wireToolbar();

  const toInit = [
    "layout", "tabs", "editor", "preview", "snippets",
    "diagnose", "translate", "shortcuts", "a11y",
    "zip", "spreadsheet", "uploader", "errorReport",
  ];
  for (const name of toInit) {
    if (modules[name]?.init) {
      try { await modules[name].init(); }
      catch (e) {
        console.warn(`[main] init ${name}`, e);
        if (name === "editor") showToast("編輯器初始化失敗：" + (e.message || e), "error", 6000);
      }
    } else if (name === "editor") {
      showToast("編輯器模組未載入，請檢查網路／Console", "error", 6000);
    }
  }

  // Service worker registration is intentionally disabled here:
  // emergency-boot.js unregisters all SWs on boot to avoid stale cache-first
  // responses after updates. sw.js is kept for manual/optional use only.

  // Critical: initial preview so pane is not blank
  triggerInitialPreview();

  showToast("Web Visual IDE 已就緒", "success");
  console.log("[main] boot complete", Object.keys(modules));
}


async function openExportMenu() {
  const get = (id) => modules.editor?.getContent?.(id) ?? "";
  const files = {
    "index.html": get("html"),
    "style.css": get("css"),
    "script1.js": get("js1"),
    "script2.js": get("js2"),
    "script3.js": get("js3"),
    "main.py": get("py"),
  };
  const choice = prompt(
    "匯出類型：\n1 = ZIP（可加密）\n2 = 個別檔案\n3 = PDF（目前檔案）\n4 = JSON 全部\n請輸入 1/2/3/4",
    "1"
  );
  if (!choice) return;
  if (choice === "1") {
    const usePw = confirm("是否為 ZIP 設定 AES 密碼？");
    let password = null;
    if (usePw) {
      password = prompt("輸入 ZIP 密碼（留空則不加密）：") || null;
    }
    try {
      const { exportZip } = await import("./export/zipExport.js");
      await exportZip(files, { password, filename: "wvi-project.zip" });
    } catch (e) {
      console.error(e);
      showToast("ZIP 匯出失敗：" + e.message, "error");
    }
  } else if (choice === "2") {
    const { exportText } = await import("./export/codeExport.js");
    Object.entries(files).forEach(([name, content]) => exportText(content, name));
    showToast("已下載個別檔案", "success");
  } else if (choice === "3") {
    const { exportPdf } = await import("./export/pdfExport.js");
    const id = modules.tabs?.getActive?.() || "html";
    await exportPdf({ title: id, content: get(id), filename: id + ".pdf" });
  } else if (choice === "4") {
    const { exportJSON } = await import("./export/sheetExport.js");
    exportJSON(files, "wvi-project.json");
    showToast("已匯出 JSON", "success");
  }
}

function wireToolbar() {
  const $ = (id) => document.getElementById(id);

  $("btnTheme")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
    showToast(next === "dark" ? "已切換深色主題" : "已切換淺色主題", "info");
  });

  $("btnDiagnose")?.addEventListener("click", () => {
    const panel = $("diagnosePanel");
    const btn = $("btnDiagnose");
    if (!panel) return;
    const isOpen = panel.classList.toggle("active");
    if (btn) btn.textContent = isOpen ? "收起診斷" : "診斷";
    if (isOpen && modules.diagnose?.run) {
      modules.diagnose.run();
    }
  });

  $("btnCloseDiagnose")?.addEventListener("click", () => {
    $("diagnosePanel")?.classList.remove("active");
    const btn = $("btnDiagnose");
    if (btn) btn.textContent = "診斷";
  });

  $("btnSnippet")?.addEventListener("click", () => {
    const drawer = $("snippetDrawer");
    drawer?.classList.toggle("open");
  });

  $("btnCloseSnippet")?.addEventListener("click", () => {
    $("snippetDrawer")?.classList.remove("open");
  });

  $("btnTranslate")?.addEventListener("click", () => {
    hideAllToolPanels();
    $("translatePanel")?.classList.add("active");
  });

  $("btnSpreadsheet")?.addEventListener("click", () => {
    hideAllToolPanels();
    $("spreadsheetPanel")?.classList.add("active");
  });

  $("btnZip")?.addEventListener("click", () => {
    hideAllToolPanels();
    $("zipPanel")?.classList.add("active");
  });

  document.querySelectorAll("[data-close-panel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-close-panel");
      document.getElementById(id)?.classList.remove("active");
    });
  });

  $("btnPreviewRun")?.addEventListener("click", () => {
    triggerInitialPreview();
  });

  $("btnDeviceDesktop")?.addEventListener("click", () => {
    setDeviceMode("desktop");
  });

  $("btnDeviceMobile")?.addEventListener("click", () => {
    setDeviceMode("mobile");
  });

  $("btnSimulate")?.addEventListener("click", () => {
    if (modules.simulator?.run) {
      modules.simulator.run();
    } else {
      showToast("模擬測試模組尚未載入", "error");
    }
  });

  $("btnFormat")?.addEventListener("click", () => {
    if (modules.editor?.format) modules.editor.format();
    else showToast("格式化功能準備中", "info");
  });

  $("btnMonaco")?.addEventListener("click", () => {
    if (modules.editor?.toggleMonaco) modules.editor.toggleMonaco();
    else showToast("Monaco 切換準備中（會卸載 CodeMirror）", "info");
  });

  $("btnExport")?.addEventListener("click", () => openExportMenu());

  $("btnOpen")?.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = ".html,.css,.js,.py,.txt,.json,.csv,.zip,.xlsx,.xls";
    input.onchange = async () => {
      for (const f of input.files) {
        if (f.name.endsWith(".zip")) {
          const { openZip } = await import("./zip/zipUpload.js");
          $("zipPanel")?.classList.add("active");
          await openZip(f);
          continue;
        }
        const text = await f.text();
        const map = {
          "index.html": "html", "style.css": "css",
          "script1.js": "js1", "script2.js": "js2", "script3.js": "js3",
          "main.py": "py",
        };
        const id = map[f.name] || (f.name.endsWith(".html") ? "html"
          : f.name.endsWith(".css") ? "css"
          : f.name.endsWith(".py") ? "py"
          : f.name.endsWith(".js") ? "js1" : null);
        if (id && modules.editor?.setContent) {
          modules.editor.setContent(id, text);
          showToast("已載入 " + f.name, "success");
        }
      }
    };
    input.click();
  });

  
  // Tool category tabs (HTML+CSS+JS / Python / …)
  document.querySelectorAll(".tool-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tool = btn.dataset.tool;
      if (tool === "translate") {
        hideAllToolPanels();
        $("translatePanel")?.classList.add("active");
        return;
      }
      if (tool === "spreadsheet") {
        hideAllToolPanels();
        $("spreadsheetPanel")?.classList.add("active");
        return;
      }
      if (tool === "zip") {
        hideAllToolPanels();
        $("zipPanel")?.classList.add("active");
        return;
      }
      // diagnose language tools → switch file + open diagnose
      const fileMap = { htmlJs: "html", python: "py" };
      if (fileMap[tool] && modules.tabs?.setActive) {
        modules.tabs.setActive(fileMap[tool]);
      } else if (fileMap[tool]) {
        document.querySelector(`.file-tab[data-file-id="${fileMap[tool]}"]`)?.click();
      }
      if (modules.diagnose?.run) {
        $("diagnosePanel")?.classList.add("active");
        const dBtn = $("btnDiagnose");
        if (dBtn) dBtn.textContent = "收起診斷";
        modules.diagnose.run(tool === "htmlJs" ? "htmlJs" : tool);
      }
    });
  });

  // Zoom controls
  let previewZoom = 1;
  $("btnZoomIn")?.addEventListener("click", () => {
    previewZoom = Math.min(2, previewZoom + 0.1);
    const f = $("deviceFrame");
    if (f) f.style.transform = `scale(${previewZoom})`;
  });
  $("btnZoomOut")?.addEventListener("click", () => {
    previewZoom = Math.max(0.5, previewZoom - 0.1);
    const f = $("deviceFrame");
    if (f) f.style.transform = `scale(${previewZoom})`;
  });
  $("btnPreviewReset")?.addEventListener("click", () => {
    previewZoom = 1;
    const f = $("deviceFrame");
    if (f) f.style.transform = "";
    showToast("已重設預覽", "info");
  });
  $("btnGrid")?.addEventListener("click", () => {
    $("previewFrameWrap")?.classList.toggle("show-grid");
    showToast("格線切換", "info");
  });
  $("btnDeviceDesktop")?.addEventListener("click", () => {
    // toggle mobile/desktop frame
    const frame = $("deviceFrame");
    if (!frame) return;
    const isMobile = frame.classList.toggle("mobile");
    frame.classList.toggle("desktop", !isMobile);
    showToast(isMobile ? "手機預覽" : "桌面預覽", "info");
  });

$("btnShortcuts")?.addEventListener("click", () => {
    showToast("Ctrl+S 匯出 · Ctrl+O 開啟 · F5 模擬 · 1-6 分頁", "info", 4000);
  });
}

function setDeviceMode(mode) {
  const frame = document.getElementById("deviceFrame");
  const btnD = document.getElementById("btnDeviceDesktop");
  const btnM = document.getElementById("btnDeviceMobile");
  if (!frame) return;
  frame.classList.toggle("desktop", mode === "desktop");
  frame.classList.toggle("mobile", mode === "mobile");
  btnD?.classList.toggle("active", mode === "desktop");
  btnM?.classList.toggle("active", mode === "mobile");
}

function triggerInitialPreview() {
  if (modules.preview?.renderPreview) {
    const html = modules.editor?.getContent?.("html") ?? DEFAULT_HTML;
    const css = modules.editor?.getContent?.("css") ?? DEFAULT_CSS;
    const jsList = [
      modules.editor?.getContent?.("js1") ?? DEFAULT_JS1,
      modules.editor?.getContent?.("js2") ?? DEFAULT_JS2,
      modules.editor?.getContent?.("js3") ?? DEFAULT_JS3,
    ];
    modules.preview.renderPreview({ html, css, jsList });
  } else {
    // Fallback direct render
    const iframe = document.getElementById("previewFrame");
    if (!iframe) return;
    const css = DEFAULT_CSS;
    const html = DEFAULT_HTML
      .replace('<link rel="stylesheet" href="style.css" />', `<style>${css}</style>`)
      .replace(/<script src="script\d\.js"><\/script>/g, "")
      + `<script>${DEFAULT_JS1}\n${DEFAULT_JS2}\n${DEFAULT_JS3}<\/script>`;
    iframe.srcdoc = html;
  }
}

// Listen for custom events
window.addEventListener("app:preview-run-request", () => {
  triggerInitialPreview();
});

boot().catch((err) => {
  console.error("[main] boot failed", err);
  showToast("啟動時發生錯誤，請查看 Console", "error");
});
// ======== [1/2] END ========
