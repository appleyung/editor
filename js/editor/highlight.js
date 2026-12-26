// ======== [1/3] 錯誤位置高亮與行號定位跳轉 (配合診斷結果、CodeMirror 與 Fallback 編輯器) ========
import { announceToScreenReader } from "../ui/a11y.js";

let currentHighlights = [];

export function initHighlight() {
  window.addEventListener("app:diagnose-request", (e) => {
    // 診斷模組會派發高亮結果
    const results = e.detail?.results;
    if (Array.isArray(results)) {
      applyErrorHighlights(results);
    }
  });

  window.addEventListener("app:editor-change", () => {
    clearErrorHighlights();
  });
}

export function applyErrorHighlights(diagnostics = []) {
  clearErrorHighlights();
  if (!Array.isArray(diagnostics) || diagnostics.length === 0) return;

  currentHighlights = diagnostics.map((d) => ({
    line: Math.max(1, Number(d.line) || 1),
    column: Math.max(1, Number(d.column) || 1),
    severity: d.severity || "error",
    message: d.message || "",
  }));

  highlightInFallbackTextarea(currentHighlights);
  highlightInCodeMirror(currentHighlights);

  if (currentHighlights.length > 0) {
    announceToScreenReader(`發現 ${currentHighlights.length} 個問題，已標示錯誤位置`);
  }
}

export function clearErrorHighlights() {
  currentHighlights = [];
  const ta = document.getElementById("editorFallbackTextarea");
  if (ta) {
    ta.style.background = "var(--bg)";
  }
  document.querySelectorAll(".error-highlight-line").forEach((el) => {
    el.classList.remove("error-highlight-line");
  });
}

export function jumpToLine(lineNumber, column = 1) {
  const line = Math.max(1, Number(lineNumber) || 1);
  const col = Math.max(1, Number(column) || 1);

  const ta = document.getElementById("editorFallbackTextarea");
  if (ta) {
    const lines = ta.value.split("\n");
    let offset = 0;
    for (let i = 0; i < Math.min(line - 1, lines.length); i++) {
      offset += lines[i].length + 1;
    }
    const pos = offset + Math.min(col - 1, (lines[line - 1] || "").length);
    ta.focus();
    ta.setSelectionRange(pos, pos);
    const lineHeight = 20;
    ta.scrollTop = Math.max(0, (line - 2) * lineHeight);
    return;
  }

  window.dispatchEvent(new CustomEvent("app:editor-jump-line", {
    detail: { line, column: col }
  }));
}
// ======== [1/3] END ========

// ======== [2/3] Fallback Textarea 與 CodeMirror 6 錯誤行標記實作 (視覺提示與邊界防呆) ========
function highlightInFallbackTextarea(items) {
  const ta = document.getElementById("editorFallbackTextarea");
  if (!ta) return;
  const firstError = items.find((i) => i.severity === "error");
  if (!firstError) return;
  ta.style.background = "var(--danger-bg)";
}

function highlightInCodeMirror(items) {
  if (!window.CodeMirror6 || !window.CodeMirror6.EditorView) return;
  const activeView = window.CodeMirror6.activeView;
  if (!activeView || !activeView.state || !activeView.dispatch) return;

  try {
    const { Decoration, EditorView } = window.CodeMirror6;
    const lineCount = activeView.state.doc.lines;
    const ranges = [];

    items.forEach((item) => {
      const lineNo = Math.min(Math.max(1, item.line), lineCount);
      const line = activeView.state.doc.line(lineNo);
      const cls = item.severity === "error" ? "error-highlight-line" : "cm-lintRange-warning";
      ranges.push(
        Decoration.line({ class: cls }).range(line.from)
      );
    });

    activeView.dispatch({
      effects: EditorView.decorations.of(Decoration.set(ranges, true))
    });
  } catch (err) {
    console.warn("CodeMirror 錯誤高亮套用失敗:", err);
  }
}
// ======== [2/3] END ========

// ======== [3/3] 事件綁定：點擊診斷清單定位、錯誤行號查詢與狀態匯出 (完整結構) ========
export function bindDiagnosticClickJump() {
  document.addEventListener("click", (e) => {
    const locEl = e.target.closest(".diagnose-location");
    if (!locEl) return;
    const match = (locEl.textContent || "").match(/(\d+):(\d+)/);
    if (match) {
      jumpToLine(Number(match[1]), Number(match[2]));
    }
  });
}

export function getActiveHighlights() {
  return [...currentHighlights];
}

export function initEditorHighlight() {
  initHighlight();
  bindDiagnosticClickJump();
}
// ======== [3/3] END ========