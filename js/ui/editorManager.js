// ======== [1/4] 編輯器管理器狀態、檔案映射與初始化 (預設 CodeMirror 6、保留多檔內容) ========
import { APP_CONFIG, VENDOR_PATHS } from "../config.js";
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";

const fileBuffers = {
  html: "<!DOCTYPE html>\n<html lang=\"zh-Hant\">\n<head>\n  <meta charset=\"UTF-8\">\n  <title>預覽</title>\n</head>\n<body>\n  <button type=\"button\">點我</button>\n</body>\n</html>",
  css: "body {\n  font-family: sans-serif;\n  padding: 16px;\n}",
  js1: "console.log('JS1 loaded');",
  js2: "// JS2 預留",
  js3: "// JS3 預留",
  py: "# Python 預設未載入 Pyodide\nprint('Hello from Python')",
};

const editorState = {
  engine: APP_CONFIG.EDITOR.DEFAULT_ENGINE, // "codemirror" | "monaco"
  activeFile: "html",
  instance: null,
  monacoLoaded: false,
  codemirrorLoaded: false,
};

export function initEditorManager() {
  const container = document.getElementById("editorContainer");
  if (!container) return;

  mountCodeMirrorFallback(container);
  bindEditorModeButton();
  bindFileChangeEvents();
  bindToolbarActions();
}

export function getFileContent(fileId = editorState.activeFile) {
  return fileBuffers[fileId] ?? "";
}

export function setFileContent(fileId, content) {
  fileBuffers[fileId] = String(content ?? "");
  if (fileId === editorState.activeFile && editorState.instance?.setValue) {
    editorState.instance.setValue(fileBuffers[fileId]);
  }
}

export function getAllFiles() {
  return { ...fileBuffers };
}

export function getEditorEngine() {
  return editorState.engine;
}
// ======== [1/4] END ========

// ======== [2/4] CodeMirror 6 掛載（含本地 vendor 預留與輕量 fallback textarea 機制） ========
function mountCodeMirrorFallback(container) {
  container.innerHTML = "";

  // 若本地 vendor/codemirror 已載入全域 CM6，則使用 CM6；否則用輕量 fallback 確保初稿可用
  if (window.CodeMirror6 && typeof window.CodeMirror6.EditorView === "function") {
    try {
      const { EditorView, basicSetup } = window.CodeMirror6;
      const view = new EditorView({
        doc: fileBuffers[editorState.activeFile],
        extensions: [basicSetup],
        parent: container,
        dispatchTransactions(trs, view) {
          view.update(trs);
          const text = view.state.doc.toString();
          fileBuffers[editorState.activeFile] = text;
          window.dispatchEvent(new CustomEvent("app:editor-change", {
            detail: { file: editorState.activeFile, content: text }
          }));
        },
      });
      editorState.instance = {
        engine: "codemirror",
        getValue: () => view.state.doc.toString(),
        setValue: (v) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: String(v ?? "") } }),
        focus: () => view.focus(),
        destroy: () => view.destroy(),
      };
      editorState.codemirrorLoaded = true;
      return;
    } catch (err) {
      console.warn("CodeMirror 6 初始化失敗，改用 fallback:", err);
    }
  }

  const ta = document.createElement("textarea");
  ta.id = "editorFallbackTextarea";
  ta.value = fileBuffers[editorState.activeFile];
  ta.spellcheck = false;
  ta.style.cssText = `
    width: 100%; height: 100%; border: 0; outline: none; resize: none;
    padding: 10px; background: var(--bg); color: var(--text);
    font-family: var(--font-mono); font-size: 13.5px; line-height: 1.55;
    tab-size: 2; white-space: pre; overflow: auto;
  `;
  container.appendChild(ta);

  ta.addEventListener("input", () => {
    fileBuffers[editorState.activeFile] = ta.value;
    window.dispatchEvent(new CustomEvent("app:editor-change", {
      detail: { file: editorState.activeFile, content: ta.value }
    }));
  });

  editorState.instance = {
    engine: "codemirror-fallback",
    getValue: () => ta.value,
    setValue: (v) => { ta.value = String(v ?? ""); },
    focus: () => ta.focus(),
    destroy: () => ta.remove(),
  };
}
// ======== [2/4] END ========

// ======== [3/4] 卸載與切換引擎邏輯（載入 Monaco 前卸載 CodeMirror，釋放記憶體） ========
function unmountCurrentEditor() {
  if (editorState.instance?.destroy) {
    try { editorState.instance.destroy(); } catch {}
  }
  editorState.instance = null;
  const container = document.getElementById("editorContainer");
  if (container) container.innerHTML = "";
}

function bindEditorModeButton() {
  const btn = document.getElementById("btnEditorMode");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const next = editorState.engine === "codemirror" ? "monaco" : "codemirror";
    if (next === "monaco") {
      confirmRiskModal({
        title: "切換至 Monaco 編輯器",
        message: "Monaco 體積較大，切換時會卸載 CodeMirror 6 並釋放記憶體。\n如非必要，建議手機保持使用 CodeMirror 6。",
        confirmText: "載入 Monaco",
        onConfirm: () => switchEditorEngine("monaco"),
      });
    } else {
      switchEditorEngine("codemirror");
    }
  });
}

export function switchEditorEngine(targetEngine) {
  if (targetEngine === editorState.engine) return;
  unmountCurrentEditor();
  editorState.engine = targetEngine;

  if (targetEngine === "monaco") {
    editorState.monacoLoaded = true;
    editorState.codemirrorLoaded = false;
    mountMonacoPlaceholder();
    showToast("已切換至 Monaco（已卸載 CodeMirror 6）", "info");
  } else {
    editorState.codemirrorLoaded = true;
    editorState.monacoLoaded = false;
    mountCodeMirrorFallback(document.getElementById("editorContainer"));
    showToast("已切換回 CodeMirror 6（已卸載 Monaco）", "info");
  }

  const btn = document.getElementById("btnEditorMode");
  if (btn) {
    btn.textContent = editorState.engine === "codemirror" ? "切換 Monaco" : "切換 CodeMirror";
  }
}
// ======== [3/4] END ========

// ======== [4/4] Monaco 預留掛載、檔案切換同步與工具列事件（格式化/診斷/測試） ========
function mountMonacoPlaceholder() {
  const container = document.getElementById("editorContainer");
  if (!container) return;
  if (window.monaco && typeof window.monaco.editor?.create === "function") {
    const ed = window.monaco.editor.create(container, {
      value: fileBuffers[editorState.activeFile],
      language: mapFileLanguage(editorState.activeFile),
      theme: "vs-dark",
      automaticLayout: true,
    });
    ed.onDidChangeModelContent(() => {
      fileBuffers[editorState.activeFile] = ed.getValue();
      window.dispatchEvent(new CustomEvent("app:editor-change", {
        detail: { file: editorState.activeFile, content: ed.getValue() }
      }));
    });
    editorState.instance = {
      engine: "monaco",
      getValue: () => ed.getValue(),
      setValue: (v) => ed.setValue(String(v ?? "")),
      focus: () => ed.focus(),
      destroy: () => ed.dispose(),
    };
    return;
  }
  // 未載入 vendor/monaco 時先用 textarea 頂住
  mountCodeMirrorFallback(container);
}

function mapFileLanguage(fileId) {
  if (fileId === "html") return "html";
  if (fileId === "css") return "css";
  if (fileId === "py") return "python";
  return "javascript";
}

function bindFileChangeEvents() {
  window.addEventListener("app:file-change", (e) => {
    const file = e.detail?.file;
    if (!file) return;
    editorState.activeFile = file;
    if (editorState.instance?.setValue) {
      editorState.instance.setValue(fileBuffers[file] ?? "");
    }
  });
}

function bindToolbarActions() {
  const btnFormat = document.getElementById("btnFormat");
  if (btnFormat) {
    btnFormat.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("app:format-request", {
        detail: { file: editorState.activeFile, content: getFileContent() }
      }));
    });
  }
  const btnDiagnose = document.getElementById("btnDiagnose");
  if (btnDiagnose) {
    btnDiagnose.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("app:diagnose-request", {
        detail: { file: editorState.activeFile, content: getFileContent() }
      }));
    });
  }
}

export { editorState, fileBuffers };
// ======== [4/4] END ========