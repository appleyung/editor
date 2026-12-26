// ======== [1/3] 屬性面板初始化、選中元素同步與 ID/Class/文字即時修改 ========
import { sendToPreview } from "./dragMove.js";
import { getElementLayer, setElementLayer, normalizeLayerInput } from "./layers.js";
import { getFileContent, setFileContent } from "../editor/editorManager.js";

let currentSelectedId = null;

export function initPropsPanel() {
  bindInputChange("propId", "id");
  bindInputChange("propClass", "class");
  bindInputChange("propText", "text");

  window.addEventListener("app:element-selected", (e) => {
    const detail = e.detail || {};
    currentSelectedId = detail.id || null;
    syncPanelFromElement(detail);
  });

  window.addEventListener("message", (event) => {
    const iframe = document.getElementById("previewIframe");
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (data && data.type === "ve-element-detail") {
      syncPanelFromElement(data);
    }
  });
}

function syncPanelFromElement(detail) {
  const propId = document.getElementById("propId");
  const propClass = document.getElementById("propClass");
  const propText = document.getElementById("propText");
  const propLayer = document.getElementById("propLayer");

  if (propId) propId.value = detail.id || "";
  if (propClass) propClass.value = detail.className || detail.class || "";
  if (propText) propText.value = detail.text || "";

  const layerInfo = detail.id ? getElementLayer(detail.id) : null;
  if (propLayer) {
    propLayer.value = String(normalizeLayerInput(layerInfo?.layer ?? detail.layer ?? 0));
  }
}
// ======== [1/3] END ========

// ======== [2/3] 屬性變更派發、預覽即時更新與 HTML 原始碼同步寫入 ========
function bindInputChange(inputId, fieldName) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.addEventListener("change", () => {
    if (!currentSelectedId) return;
    const value = el.value;

    if (fieldName === "id") {
      const oldId = currentSelectedId;
      sendToPreview({ type: "ve-update-prop", id: oldId, field: "id", value });
      renameElementInHtml(oldId, value);
      currentSelectedId = value;
    } else if (fieldName === "class") {
      sendToPreview({ type: "ve-update-prop", id: currentSelectedId, field: "className", value });
      updateClassInHtml(currentSelectedId, value);
    } else if (fieldName === "text") {
      sendToPreview({ type: "ve-update-prop", id: currentSelectedId, field: "textContent", value });
      updateTextInHtml(currentSelectedId, value);
    }
  });
}

function renameElementInHtml(oldId, newId) {
  const html = getFileContent("html");
  const regex = new RegExp(`id=["']${escapeRegExp(oldId)}["']`, "g");
  const next = html.replace(regex, `id="${newId}"`);
  if (next !== html) {
    setFileContent("html", next);
    window.dispatchEvent(new CustomEvent("app:editor-programmatic-update", {
      detail: { file: "html", content: next }
    }));
  }
}

function updateClassInHtml(id, newClass) {
  const html = getFileContent("html");
  const elRegex = new RegExp(`(<[^>]+id=["']${escapeRegExp(id)}["'][^>]*)(>)`, "i");
  if (!elRegex.test(html)) return;

  const next = html.replace(elRegex, (match, openTag, close) => {
    if (/class=["'][^"']*["']/i.test(openTag)) {
      return `${openTag.replace(/class=["'][^"']*["']/i, `class="${newClass}"`)}${close}`;
    }
    return `${openTag} class="${newClass}"${close}`;
  });
  setFileContent("html", next);
  window.dispatchEvent(new CustomEvent("app:editor-programmatic-update", {
    detail: { file: "html", content: next }
  }));
}
// ======== [2/3] END ========

// ======== [3/3] 文字內容替換、層數變更與工具函式 (完整結構) ========
function updateTextInHtml(id, newText) {
  const html = getFileContent("html");
  const regex = new RegExp(`(<([a-zA-Z0-9-]+)[^>]*id=["']${escapeRegExp(id)}["'][^>]*>)([\\s\\S]*?)(<\\/\\2>)`, "i");
  if (!regex.test(html)) return;

  const safeText = String(newText ?? "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const next = html.replace(regex, (m, open, tag, inner, close) => `${open}${safeText}${close}`);
  setFileContent("html", next);
  window.dispatchEvent(new CustomEvent("app:editor-programmatic-update", {
    detail: { file: "html", content: next }
  }));
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function updatePropLayerFromPanel(layerValue) {
  if (!currentSelectedId) return;
  const layer = normalizeLayerInput(layerValue);
  setElementLayer(currentSelectedId, layer);
  sendToPreview({ type: "ve-update-prop", id: currentSelectedId, field: "zIndex", value: layer });
}

export function getPropsPanelState() {
  return {
    selectedId: currentSelectedId,
    id: document.getElementById("propId")?.value || "",
    className: document.getElementById("propClass")?.value || "",
    text: document.getElementById("propText")?.value || "",
    layer: normalizeLayerInput(document.getElementById("propLayer")?.value || 0),
  };
}
// ======== [3/3] END ========