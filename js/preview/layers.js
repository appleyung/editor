// ======== [1/3] 分層狀態、0–4 嚴格驗證與排序後自動重新映射 (含負數與超出層數) ========
import { APP_CONFIG } from "../config.js";

const layersState = {
  elements: new Map(), // id -> { id, tag, zIndex, layer, locked, hidden }
  selectedId: null,
};

export function initLayers() {
  bindLayerMessages();
  bindLockHideButtons();
}

export function normalizeLayerInput(value) {
  const num = Number(value);
  const max = APP_CONFIG.PREVIEW_LAYOUT.MAX_LAYER;
  if (!Number.isFinite(num)) return 0;
  if (num < 0) return 0;
  if (num > max) return max;
  return Math.round(num);
}

export function remapZIndexToFiveLayers(rawElements = []) {
  const max = APP_CONFIG.PREVIEW_LAYOUT.MAX_LAYER;
  const sorted = [...rawElements].sort((a, b) => {
    const za = Number.isFinite(Number(a.zIndex)) ? Number(a.zIndex) : 0;
    const zb = Number.isFinite(Number(b.zIndex)) ? Number(b.zIndex) : 0;
    return za - zb;
  });

  const total = sorted.length;
  return sorted.map((el, index) => {
    let mapped = 0;
    if (total <= 1) {
      mapped = 0;
    } else {
      mapped = Math.round((index / (total - 1)) * max);
    }
    const layer = Math.max(0, Math.min(max, mapped));
    return {
      ...el,
      originalZIndex: Number(el.zIndex) || 0,
      layer,
      zIndex: layer,
    };
  });
}
// ======== [1/3] END ========

// ======== [2/3] 層級註冊、變更層數與鎖定／隱藏狀態同步 (寫返程式碼事件派發) ========
export function registerElements(rawElements = []) {
  const remapped = remapZIndexToFiveLayers(rawElements);
  layersState.elements.clear();
  remapped.forEach((el) => {
    layersState.elements.set(el.id, {
      id: el.id,
      tag: el.tag || "div",
      originalZIndex: el.originalZIndex,
      zIndex: el.zIndex,
      layer: el.layer,
      locked: Boolean(el.locked),
      hidden: Boolean(el.hidden),
    });
  });
  dispatchLayersUpdated();
  return remapped;
}

export function setElementLayer(id, layerInput) {
  const item = layersState.elements.get(id);
  if (!item) return null;
  const layer = normalizeLayerInput(layerInput);
  item.layer = layer;
  item.zIndex = layer;
  dispatchLayersUpdated();
  window.dispatchEvent(new CustomEvent("app:layer-change", {
    detail: { id, layer, zIndex: layer }
  }));
  return item;
}

export function toggleElementLock(id) {
  const item = layersState.elements.get(id);
  if (!item) return null;
  item.locked = !item.locked;
  dispatchLayersUpdated();
  return item;
}

export function toggleElementHidden(id) {
  const item = layersState.elements.get(id);
  if (!item) return null;
  item.hidden = !item.hidden;
  dispatchLayersUpdated();
  return item;
}

export function getElementLayer(id) {
  return layersState.elements.get(id) || null;
}

export function getAllLayers() {
  return Array.from(layersState.elements.values());
}
// ======== [2/3] END ========

// ======== [3/3] 預覽 iframe 分層同步、鎖定按鈕事件與層級變更對外查詢 (完整結構) ========
function dispatchLayersUpdated() {
  window.dispatchEvent(new CustomEvent("app:layers-updated", {
    detail: { layers: getAllLayers() }
  }));
}

function bindLayerMessages() {
  window.addEventListener("message", (event) => {
    const iframe = document.getElementById("previewIframe");
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;

    if (data.type === "ve-elements-snapshot" && Array.isArray(data.elements)) {
      registerElements(data.elements);
    }
    if (data.type === "ve-select") {
      layersState.selectedId = data.id;
      const item = layersState.elements.get(data.id);
      const propLayer = document.getElementById("propLayer");
      if (propLayer && item) {
        propLayer.value = String(normalizeLayerInput(item.layer));
      }
    }
  });
}

function bindLockHideButtons() {
  const btnLock = document.getElementById("btnLockElement");
  if (btnLock) {
    btnLock.addEventListener("click", () => {
      if (!layersState.selectedId) return;
      toggleElementLock(layersState.selectedId);
    });
  }
  const btnHide = document.getElementById("btnHideElement");
  if (btnHide) {
    btnHide.addEventListener("click", () => {
      if (!layersState.selectedId) return;
      toggleElementHidden(layersState.selectedId);
    });
  }
}

export function getSelectedLayerInfo() {
  if (!layersState.selectedId) return null;
  return layersState.elements.get(layersState.selectedId) || null;
}
// ======== [3/3] END ========
