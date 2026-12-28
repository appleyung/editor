// ======== [1/3] Editor Manager — state + textarea fallback ========
import {
  DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS1,
  DEFAULT_JS2, DEFAULT_JS3, DEFAULT_PY, DEBOUNCE, STORAGE_KEYS
} from "../config.js";
import { loadCodeMirror, langForFile } from "./cmLoader.js";
import { loadMonaco, monacoLang, disposeMonaco } from "./monacoLoader.js";

const content = {
  html: DEFAULT_HTML, css: DEFAULT_CSS,
  js1: DEFAULT_JS1, js2: DEFAULT_JS2, js3: DEFAULT_JS3, py: DEFAULT_PY,
};

let activeId = "html";
let view = null;
let monacoEditor = null;
let textarea = null;
let useMonaco = false;
let useTextarea = false;
let saveTimer = null;
let cm = null;

export function getContent(id) {
  if (id === activeId) {
    if (useMonaco && monacoEditor) return monacoEditor.getValue();
    if (view) return view.state.doc.toString();
    if (textarea) return textarea.value;
  }
  return content[id] ?? "";
}

export function setContent(id, val) {
  content[id] = val;
  if (id !== activeId) return;
  if (useMonaco && monacoEditor) monacoEditor.setValue(val);
  else if (view) {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: val },
    });
  } else if (textarea) {
    textarea.value = val;
  }
  scheduleSave();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      content[activeId] = getContent(activeId);
      const payload = JSON.stringify(content);
      if (payload.length > 10 * 1024 * 1024) {
        window.__wvi?.showToast?.("草稿超過 10MB，請手動匯出", "error");
        return;
      }
      localStorage.setItem(STORAGE_KEYS.drafts, payload);
    } catch (e) {
      console.warn("[editor] save failed", e);
    }
  }, DEBOUNCE.draftSave);
}

function loadDrafts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.drafts);
    if (!raw) return;
    const data = JSON.parse(raw);
    Object.keys(content).forEach((k) => {
      if (typeof data[k] === "string") content[k] = data[k];
    });
  } catch {}
}

function updateStatus() {
  const text = getContent(activeId);
  let ln = 1, col = 1;
  if (useMonaco && monacoEditor) {
    const pos = monacoEditor.getPosition();
    if (pos) { ln = pos.lineNumber; col = pos.column; }
  } else if (view) {
    const head = view.state.selection.main.head;
    const line = view.state.doc.lineAt(head);
    ln = line.number;
    col = head - line.from + 1;
  } else if (textarea) {
    const pos = textarea.selectionStart || 0;
    const lines = text.slice(0, pos).split("\n");
    ln = lines.length;
    col = lines[lines.length - 1].length + 1;
  }
  const posEl = document.getElementById("statusPos");
  const sizeEl = document.getElementById("statusSize");
  if (posEl) posEl.textContent = `Ln ${ln}, Col ${col}`;
  if (sizeEl) {
    const bytes = new Blob([text]).size;
    sizeEl.textContent = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  }
}

function requestPreview() {
  if (["html", "css", "js1", "js2", "js3"].includes(activeId)) {
    clearTimeout(window.__previewDebounce);
    window.__previewDebounce = setTimeout(() => {
      window.dispatchEvent(new CustomEvent("app:preview-run-request"));
    }, DEBOUNCE.previewSync);
  }
}
// ======== [1/3] END ========

// ======== [2/3] Builders ========
function destroyCurrent() {
  if (view) { try { view.destroy(); } catch {} view = null; }
  if (monacoEditor) { try { disposeMonaco(monacoEditor); } catch {} monacoEditor = null; }
  textarea = null;
  const host = document.getElementById("editorContainer");
  if (host) host.innerHTML = "";
}

/** Always-available fallback so UI never stays stuck on loading */
function buildTextarea() {
  destroyCurrent();
  const host = document.getElementById("editorContainer");
  if (!host) return;
  textarea = document.createElement("textarea");
  textarea.id = "codeEditor";
  textarea.spellcheck = false;
  textarea.setAttribute("aria-label", "程式碼編輯器");
  const mobile = window.matchMedia("(max-width: 768px)").matches;
  textarea.style.cssText = [
    "width:100%", "height:100%", "padding:12px 14px", "border:none",
    "resize:none", "background:var(--bg-secondary)", "color:var(--text-primary)",
    "font-family:var(--font-mono)", `font-size:${mobile ? 16 : 13}px`,
    "line-height:1.55", "tab-size:2", "outline:none", "box-sizing:border-box",
  ].join(";");
  textarea.value = content[activeId] ?? "";
  textarea.addEventListener("input", () => {
    content[activeId] = textarea.value;
    scheduleSave();
    requestPreview();
    updateStatus();
  });
  textarea.addEventListener("click", updateStatus);
  textarea.addEventListener("keyup", updateStatus);
  textarea.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const s = textarea.selectionStart, end = textarea.selectionEnd;
    const v = textarea.value;
    if (e.shiftKey) {
      const ls = v.lastIndexOf("\n", s - 1) + 1;
      if (v.slice(ls, ls + 2) === "  ") {
        textarea.value = v.slice(0, ls) + v.slice(ls + 2);
        textarea.selectionStart = textarea.selectionEnd = s - 2;
      }
    } else {
      textarea.value = v.slice(0, s) + "  " + v.slice(end);
      textarea.selectionStart = textarea.selectionEnd = s + 2;
    }
    content[activeId] = textarea.value;
  });
  host.appendChild(textarea);
  useTextarea = true;
  useMonaco = false;
  updateStatus();
}

async function buildCodeMirror() {
  const host = document.getElementById("editorContainer");
  if (!cm) {
    if (host) {
      const tip = host.querySelector(".editor-placeholder span");
      if (tip) tip.textContent = "載入 CodeMirror 6…";
    }
    cm = await loadCodeMirror();
  }
  // save textarea content before destroy
  if (textarea) content[activeId] = textarea.value;
  destroyCurrent();
  if (!host) return;

  const langKey = langForFile(activeId);
  const langExt = cm.langExt[langKey] || cm.langExt.javascript;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";

  const extensions = [
    cm.basicSetup,
    langExt,
    cm.history(),
    cm.keymap.of([...cm.defaultKeymap, ...cm.historyKeymap, cm.indentWithTab]),
    cm.EditorView.updateListener.of((u) => {
      if (u.docChanged) {
        content[activeId] = u.state.doc.toString();
        scheduleSave();
        requestPreview();
      }
      if (u.selectionSet || u.docChanged) updateStatus();
    }),
    cm.EditorView.theme({
      "&": { height: "100%", fontSize: "13px" },
      ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.55" },
    }),
  ];
  if (isDark) extensions.push(cm.oneDark);

  const state = cm.EditorState.create({
    doc: content[activeId] ?? "",
    extensions,
  });
  view = new cm.EditorView({ state, parent: host });
  useMonaco = false;
  useTextarea = false;
  updateStatus();
}

async function buildMonaco() {
  if (textarea) content[activeId] = textarea.value;
  if (view) content[activeId] = view.state.doc.toString();
  destroyCurrent();
  const host = document.getElementById("editorContainer");
  if (!host) return;
  host.innerHTML = '<div class="editor-placeholder"><span>載入 Monaco…</span></div>';

  const monaco = await loadMonaco();
  host.innerHTML = "";
  const div = document.createElement("div");
  div.className = "monaco-editor-host";
  div.style.cssText = "height:100%;width:100%";
  host.appendChild(div);

  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  monacoEditor = monaco.editor.create(div, {
    value: content[activeId] ?? "",
    language: monacoLang(activeId),
    theme: isDark ? "vs-dark" : "vs",
    automaticLayout: true,
    fontSize: 13,
    fontFamily: "JetBrains Mono, Fira Code, Consolas, monospace",
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    wordWrap: "on",
  });
  monacoEditor.onDidChangeModelContent(() => {
    content[activeId] = monacoEditor.getValue();
    scheduleSave();
    requestPreview();
    updateStatus();
  });
  monacoEditor.onDidChangeCursorPosition(updateStatus);
  useMonaco = true;
  useTextarea = false;
  updateStatus();
}

function switchFile(id) {
  content[activeId] = getContent(activeId);
  activeId = id;
  if (useMonaco && monacoEditor) {
    const model = window.monaco.editor.createModel(
      content[id] ?? "", monacoLang(id)
    );
    monacoEditor.setModel(model);
  } else if (view && cm) {
    buildCodeMirror().catch(() => buildTextarea());
    return;
  } else if (textarea) {
    textarea.value = content[id] ?? "";
  }
  updateStatus();
}
// ======== [2/3] END ========

// ======== [3/3] Public API ========
export function format() {
  let out = getContent(activeId).trimEnd() + "\n";
  setContent(activeId, out);
  window.__wvi?.showToast?.("已格式化", "success");
}

export async function toggleMonaco() {
  content[activeId] = getContent(activeId);
  if (useMonaco) {
    window.__wvi?.showToast?.("切換回 CodeMirror…", "info");
    try {
      await buildCodeMirror();
      window.__wvi?.showToast?.("已切回 CodeMirror 6", "success");
    } catch {
      buildTextarea();
      window.__wvi?.showToast?.("CM 失敗，使用簡易編輯器", "error");
    }
    return;
  }
  const ok = confirm(
    "切換至 Monaco 會下載約 3–5 MB 資源。確定繼續？"
  );
  if (!ok) return;
  window.__wvi?.showToast?.("載入 Monaco 中…", "info");
  try {
    await buildMonaco();
    window.__wvi?.showToast?.("已切換至 Monaco", "success");
  } catch (e) {
    console.error(e);
    window.__wvi?.showToast?.("Monaco 載入失敗", "error");
    try { await buildCodeMirror(); } catch { buildTextarea(); }
  }
}

export async function init() {
  loadDrafts();
  // 1) Show usable editor immediately (never stuck on loading)
  buildTextarea();
  window.__wvi.editor = { getContent, setContent, format, toggleMonaco };
  window.addEventListener("app:file-switch", (e) => switchFile(e.detail.id));

  // 2) Upgrade to CodeMirror in background
  try {
    window.__wvi?.showToast?.("正在載入 CodeMirror 6…", "info", 2000);
    await buildCodeMirror();
    window.__wvi?.showToast?.("CodeMirror 6 已就緒", "success");
  } catch (e) {
    console.error("[editor] CM load failed", e);
    if (!textarea) buildTextarea();
    window.__wvi?.showToast?.(
      "CodeMirror 載入失敗，已使用簡易編輯器（可稍後重試）",
      "error",
      5000
    );
  }
}

export { content };
// ======== [3/3] END ========
