// ======== [1/3] 模擬測試管理器初始化、預設未選取 JS/Python 與事件綁定 ========
import { APP_CONFIG } from "../config.js";
import { getFileContent } from "../editor/editorManager.js";
import { renderPreview } from "../preview/iframeBridge.js";
import { showToast } from "../ui/toast.js";

const runtimeState = {
  jsEnabled: { js1: false, js2: false, js3: false },
  pythonLoaded: APP_CONFIG.PREVIEW_LAYOUT.PYTHON_LOADED_DEFAULT,
};

export function initSimulator() {
  window.addEventListener("app:preview-run-request", () => runHtmlCssJsSimulation());
  window.addEventListener("app:run-test", () => runHtmlCssJsSimulation());
  setTimeout(() => runHtmlCssJsSimulation(), 150);
}

export function getRuntimeState() {
  return { jsEnabled: { ...runtimeState.jsEnabled }, pythonLoaded: runtimeState.pythonLoaded };
}

export function toggleJsFile(fileId, enabled) {
  if (fileId in runtimeState.jsEnabled) runtimeState.jsEnabled[fileId] = Boolean(enabled);
}

export function setPythonLoaded(loaded) {
  runtimeState.pythonLoaded = Boolean(loaded);
}
// ======== [1/3] END ========

// ======== [2/3] HTML+CSS+JS1-3 執行組合與單檔 HTML 預覽注入 ========
export function runHtmlCssJsSimulation() {
  const html = getFileContent("html");
  const css = getFileContent("css");
  const jsList = ["js1", "js2", "js3"]
    .filter((id) => runtimeState.jsEnabled[id] === true)
    .map((id) => getFileContent(id))
    .filter((code) => code && code.trim().length > 0);

  renderPreview({ html, css, jsList });

  const skipped = Object.entries(runtimeState.jsEnabled)
    .filter(([, on]) => !on)
    .map(([id]) => id.toUpperCase());
  if (skipped.length > 0) {
    showToast(`已執行預覽（未選取 JS 已略過：${skipped.join(", ")}）`, "info", 2000);
  }
}

export function getIncludedScriptsSummary() {
  return {
    html: true, css: true,
    js1: runtimeState.jsEnabled.js1,
    js2: runtimeState.jsEnabled.js2,
    js3: runtimeState.jsEnabled.js3,
    python: runtimeState.pythonLoaded,
  };
}
// ======== [2/3] END ========

// ======== [3/3] Python 預留呼叫與沙盒狀態查詢 ========
export async function runPythonFileIfReady() {
  if (!runtimeState.pythonLoaded) {
    showToast("Python (Pyodide) 預設未載入，請先手動載入", "warn");
    return { ok: false, reason: "python_not_loaded" };
  }
  const pyCode = getFileContent("py");
  if (!pyCode || !pyCode.trim()) return { ok: false, reason: "empty_python_code" };
  window.dispatchEvent(new CustomEvent("app:python-run-request", { detail: { code: pyCode } }));
  return { ok: true };
}

export function getPreviewSandboxInfo() {
  const iframe = document.getElementById("previewIframe");
  return {
    sandbox: iframe ? iframe.getAttribute("sandbox") : "",
    hasSrcdoc: Boolean(iframe && iframe.srcdoc),
  };
}
// ======== [3/3] END ========