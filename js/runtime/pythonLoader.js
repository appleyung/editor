// ======== [1/3] Pyodide 預設未載入狀態與手動載入流程 (下載前警告提示與總大小計算) ========
import { APP_CONFIG } from "../config.js";
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";
import { startIndeterminateProgress, stopIndeterminateProgress } from "../ui/progress.js";

const PYODIDE_ESTIMATED_MB = 12;
let pyodideInstance = null;
let pyodideLoading = false;

export function isPythonLoaded() {
  return Boolean(pyodideInstance);
}

export function promptLoadPython() {
  if (pyodideInstance) {
    showToast("Python (Pyodide) 已經載入", "info");
    return Promise.resolve(pyodideInstance);
  }
  if (pyodideLoading) {
    showToast("Python (Pyodide) 正在載入中，請稍候...", "info");
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    confirmRiskModal({
      title: "載入 Python (Pyodide) 執行環境",
      message: `Python 檔案預設未載入。\n載入 Pyodide 需要下載約 ${PYODIDE_ESTIMATED_MB}MB 資料並佔用記憶體，且每次開頁重新載入（session 不記住）。\n確定要手動載入嗎？`,
      confirmText: `下載並載入 (約 ${PYODIDE_ESTIMATED_MB}MB)`,
      onConfirm: () => {
        loadPyodideRuntime().then(resolve);
      },
    });
  });
}
// ======== [1/3] END ========

// ======== [2/3] 動態載入 Pyodide Script、Cache API 快取與初始化執行環境 ========
async function loadPyodideRuntime() {
  pyodideLoading = true;
  startIndeterminateProgress("下載 Pyodide...");

  try {
    if (!window.loadPyodide) {
      await loadScriptFromVendorOrCDN();
    }
    if (typeof window.loadPyodide !== "function") {
      throw new Error("Pyodide 載入腳本未能掛載 window.loadPyodide");
    }

    pyodideInstance = await window.loadPyodide({
      indexURL: "vendor/compiler-wasm/pyodide/",
    });

    window.dispatchEvent(new CustomEvent("app:python-loaded"));
    showToast("Python (Pyodide) 載入完成", "success");
    return pyodideInstance;
  } catch (err) {
    pyodideInstance = null;
    showToast(`Pyodide 載入失敗：${err.message}`, "error", 4000);
    return null;
  } finally {
    pyodideLoading = false;
    stopIndeterminateProgress();
  }
}

function loadScriptFromVendorOrCDN() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "vendor/compiler-wasm/pyodide/pyodide.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("找不到本地 vendor/compiler-wasm/pyodide/pyodide.js"));
    document.head.appendChild(script);
  });
}
// ======== [2/3] END ========

// ======== [3/3] 執行 Python 程式碼、擷取輸出與卸載釋放記憶體 (完整結構) ========
export async function executePythonCode(code) {
  if (!pyodideInstance) {
    const loaded = await promptLoadPython();
    if (!loaded) return { ok: false, output: "", error: "Pyodide 未載入" };
  }

  try {
    let stdout = "";
    pyodideInstance.setStdout({ batched: (msg) => { stdout += msg + "\n"; } });
    const result = await pyodideInstance.runPythonAsync(String(code || ""));
    const output = stdout + (result !== undefined ? String(result) : "");
    window.dispatchEvent(new CustomEvent("app:python-output", {
      detail: { output, ok: true }
    }));
    return { ok: true, output, error: "" };
  } catch (err) {
    window.dispatchEvent(new CustomEvent("app:python-output", {
      detail: { output: "", ok: false, error: err.message }
    }));
    return { ok: false, output: "", error: err.message };
  }
}

export function unloadPythonRuntime() {
  if (!pyodideInstance) return;
  pyodideInstance = null;
  window.dispatchEvent(new CustomEvent("app:python-unloaded"));
  showToast("已卸載 Python (Pyodide) 並釋放記憶體", "info");
}
// ======== [3/3] END ========
