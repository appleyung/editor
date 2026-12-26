// ======== [1/3] 雙向同步引擎初始化、防無限循環鎖與防抖寫入 (預覽 ↔ 程式碼即時同步) ========
import { getFileContent, setFileContent, editorState } from "../editor/editorManager.js";
import { markFileDirty } from "../ui/tabs.js";
import { sendToPreview } from "./dragMove.js";

const syncState = {
  isSyncing: false,
  pendingWrite: false,
  debounceTimer: null,
  DEBOUNCE_MS: 150,
};

export function initSyncCode() {
  window.addEventListener("app:editor-change", (e) => {
    if (syncState.isSyncing) return;
    schedulePreviewSync(e.detail?.file);
  });

  window.addEventListener("app:element-moved", (e) => {
    if (syncState.isSyncing) return;
    syncElementPositionToCode(e.detail);
  });

  window.addEventListener("app:layer-change", (e) => {
    if (syncState.isSyncing) return;
    syncLayerToCode(e.detail);
  });

  window.addEventListener("app:element-selected", (e) => {
    highlightCodeByElementId(e.detail?.id);
  });
}

function schedulePreviewSync() {
  clearTimeout(syncState.debounceTimer);
  syncState.debounceTimer = setTimeout(() => {
    syncFullPreviewFromCode();
  }, syncState.DEBOUNCE_MS);
}

export function syncFullPreviewFromCode() {
  if (syncState.isSyncing) {
    syncState.pendingWrite = true;
    return;
  }
  syncState.isSyncing = true;
  try {
    window.dispatchEvent(new CustomEvent("app:preview-run-request"));
  } finally {
    setTimeout(() => {
      syncState.isSyncing = false;
      if (syncState.pendingWrite) {
        syncState.pendingWrite = false;
        syncFullPreviewFromCode();
      }
    }, 30);
  }
}
// ======== [1/3] END ========

// ======== [2/3] 預覽位置變更寫返 HTML/CSS 程式碼與選中元素高亮對應程式碼 ========
function syncElementPositionToCode(detail = {}) {
  const { id, left, top, layer } = detail;
  if (!id) return;

  const html = getFileContent("html");
  const css = getFileContent("css");

  const positionRule = `#${id} {\n  position: absolute;\n  left: ${Number(left) || 0}px;\n  top: ${Number(top) || 0}px;\n  z-index: ${Number(layer) || 0};\n}`;

  const ruleRegex = new RegExp(`#${escapeRegExp(id)}\\s*\\{[^}]*\\}`, "m");
  let nextCss;
  if (ruleRegex.test(css)) {
    nextCss = css.replace(ruleRegex, positionRule);
  } else {
    nextCss = `${css.trim()}\n\n${positionRule}\n`;
  }

  applyCodeWrite("css", nextCss);
  updateInlineLayerInHtml(html, id, Number(layer) || 0);
}

function updateInlineLayerInHtml(html, id, layer) {
  const safeLayer = Math.max(0, Math.min(4, Number(layer) || 0));
  const elRegex = new RegExp(`(<[^>]+id=["']${escapeRegExp(id)}["'][^>]*)(>)`, "i");
  if (!elRegex.test(html)) return;

  const nextHtml = html.replace(elRegex, (match, openTag, close) => {
    if (/style=["'][^"']*z-index\s*:/i.test(openTag)) {
      return `${openTag.replace(/z-index\s*:\s*-?\d+/i, `z-index: ${safeLayer}`)}${close}`;
    }
    if (/style=["']/i.test(openTag)) {
      return `${openTag.replace(/style=["']([^"']*)["']/i, `style="$1; z-index: ${safeLayer};"`)}${close}`;
    }
    return `${openTag} style="z-index: ${safeLayer};"${close}`;
  });

  applyCodeWrite("html", nextHtml);
}

function syncLayerToCode(detail = {}) {
  const { id, layer } = detail;
  if (!id) return;
  const html = getFileContent("html");
  updateInlineLayerInHtml(html, id, layer);
}
// ======== [2/3] END ========

// ======== [3/3] 寫入程式碼防循環、選中元素程式碼高亮與工具函式 (完整結構) ========
function applyCodeWrite(fileId, nextContent) {
  if (syncState.isSyncing) return;
  syncState.isSyncing = true;

  try {
    setFileContent(fileId, nextContent);
    if (editorState.activeFile === fileId && editorState.instance?.setValue) {
      editorState.instance.setValue(nextContent);
    }
    markFileDirty(fileId, true);
  } finally {
    setTimeout(() => {
      syncState.isSyncing = false;
    }, 40);
  }
}

function highlightCodeByElementId(elementId) {
  if (!elementId) return;
  const html = getFileContent("html");
  const idx = html.indexOf(`id="${elementId}"`) >= 0
    ? html.indexOf(`id="${elementId}"`)
    : html.indexOf(`id='${elementId}'`);
  if (idx < 0) return;

  const line = html.slice(0, idx).split("\n").length;
  window.dispatchEvent(new CustomEvent("app:highlight-code-line", {
    detail: { file: "html", line }
  }));

  sendToPreview({ type: "ve-highlight-element", id: elementId });
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getSyncState() {
  return { isSyncing: syncState.isSyncing, pendingWrite: syncState.pendingWrite };
}
// ======== [3/3] END ========
