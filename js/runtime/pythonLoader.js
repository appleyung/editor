// ======== [1/1] Python Loader — Pyodide CDN ========
let pyodideInstance = null;

export async function loadPyodide(onProgress) {
  if (pyodideInstance) return pyodideInstance;
  const ok = confirm(
    "即將從 CDN 下載 Pyodide（約 10–15 MB）。會消耗流量，確定繼續？"
  );
  if (!ok) return null;

  onProgress?.(0.1);
  // load script
  if (!window.loadPyodide) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  onProgress?.(0.3);
  pyodideInstance = await window.loadPyodide({
    indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
  });
  onProgress?.(1);
  window.__wvi?.showToast?.("Pyodide 已就緒", "success");
  return pyodideInstance;
}

export function getPyodide() {
  return pyodideInstance;
}

export async function runPython(code) {
  const py = await loadPyodide();
  if (!py) return null;
  try {
    return await py.runPythonAsync(code);
  } catch (e) {
    console.error("[pyodide]", e);
    throw e;
  }
}
// ======== [1/1] END ========
