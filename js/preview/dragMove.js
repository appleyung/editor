// ======== [1/4] 拖動模組初始化、狀態管理與 0–4 層級/格線設定 (每專案獨立 5px/10px) ========
import { APP_CONFIG } from "../config.js";
import { toggleSidePanel } from "../ui/layout.js";

const dragState = {
  selectedId: null,
  selectedEl: null,
  isDragging: false,
  startX: 0,
  startY: 0,
  origLeft: 0,
  origTop: 0,
  gridSize: APP_CONFIG.PREVIEW_LAYOUT.DEFAULT_GRID_PX,
  multiSelected: new Set(),
};

export function initDragMove() {
  bindGridSizeSelect();
  bindResetPositionBtn();
  bindPreviewMessages();
}

function bindGridSizeSelect() {
  const sel = document.getElementById("selGridSize");
  if (!sel) return;
  sel.value = String(dragState.gridSize);
  sel.addEventListener("change", () => {
    dragState.gridSize = Number(sel.value) === 5 ? 5 : 10;
    window.dispatchEvent(new CustomEvent("app:grid-size-change", {
      detail: { gridSize: dragState.gridSize }
    }));
  });
}

function bindResetPositionBtn() {
  const btn = document.getElementById("btnResetPos");
  if (!btn) return;
  btn.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("app:reset-positions"));
  });
}

export function snapToGrid(value) {
  const step = dragState.gridSize || 10;
  return Math.round(value / step) * step;
}
// ======== [1/4] END ========

// ======== [2/4] 預覽 Iframe 通訊、鼠標/觸控開始拖動與選中元素同步 ========
function bindPreviewMessages() {
  window.addEventListener("message", (event) => {
    const iframe = document.getElementById("previewIframe");
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;

    if (data.type === "ve-select") {
      dragState.selectedId = data.id;
      window.dispatchEvent(new CustomEvent("app:element-selected", {
        detail: { id: data.id, tag: data.tag, layer: data.layer }
      }));
    }
    if (data.type === "ve-drag-start") {
      dragState.isDragging = true;
      dragState.startX = data.x;
      dragState.startY = data.y;
      dragState.origLeft = data.left;
      dragState.origTop = data.top;
    }
    if (data.type === "ve-drag-move" && dragState.isDragging) {
      const nextLeft = snapToGrid(dragState.origLeft + (data.x - dragState.startX));
      const nextTop = snapToGrid(dragState.origTop + (data.y - dragState.startY));
      sendToPreview({
        type: "ve-apply-position",
        id: dragState.selectedId,
        left: nextLeft,
        top: nextTop,
      });
    }
    if (data.type === "ve-drag-end") {
      dragState.isDragging = false;
      window.dispatchEvent(new CustomEvent("app:element-moved", {
        detail: { id: dragState.selectedId }
      }));
    }
  });
}

export function sendToPreview(payload) {
  const iframe = document.getElementById("previewIframe");
  if (!iframe || !iframe.contentWindow) return;
  iframe.contentWindow.postMessage(payload, "*");
}
// ======== [2/4] END ========

// ======== [3/4] 0–4 分層驗證、z-index 排序重新映射與屬性面板層數控制 ========
export function clampLayer(layerValue) {
  const num = Number(layerValue);
  if (!Number.isFinite(num) || num < 0) return 0;
  if (num > APP_CONFIG.PREVIEW_LAYOUT.MAX_LAYER) return APP_CONFIG.PREVIEW_LAYOUT.MAX_LAYER;
  return Math.round(num);
}

export function remapZIndexToLayers(elements = []) {
  const sorted = [...elements].sort((a, b) => Number(a.zIndex || 0) - Number(b.zIndex || 0));
  const maxLayer = APP_CONFIG.PREVIEW_LAYOUT.MAX_LAYER;
  return sorted.map((el, idx) => ({
    ...el,
    assignedLayer: Math.min(idx, maxLayer),
  }));
}

export function bindLayerControls() {
  const sel = document.getElementById("propLayer");
  if (!sel) return;
  sel.addEventListener("change", () => {
    const layer = clampLayer(sel.value);
    if (String(layer) !== sel.value) {
      sel.value = String(layer);
    }
    window.dispatchEvent(new CustomEvent("app:layer-change", {
      detail: { id: dragState.selectedId, layer }
    }));
  });
}
// ======== [3/4] END ========

// ======== [4/4] 輔助線、多選拖動與預覽注入之可視化拖動腳本 (完整結構) ========
export function getVisualEditorInjectedScript() {
  const grid = dragState.gridSize || 10;
  return `
<script>
(function(){
  var GRID = ${grid};
  var selected = null;
  var dragging = false, startX = 0, startY = 0, origL = 0, origT = 0;
  function snap(v){ return Math.round(v / GRID) * GRID; }
  function post(type, data){ parent.postMessage(Object.assign({ type: type }, data || {}), "*"); }

  document.querySelectorAll("button,input,div,img,a,table").forEach(function(el, idx){
    if (!el.id) el.id = "ve-el-" + idx;
    el.style.cursor = "move";
    el.addEventListener("click", function(e){
      e.stopPropagation();
      selected = el;
      post("ve-select", { id: el.id, tag: el.tagName, layer: Number(el.style.zIndex || 0) });
    });
    el.addEventListener("pointerdown", function(e){
      if (!selected || selected !== el) return;
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      var rect = el.getBoundingClientRect();
      origL = rect.left; origT = rect.top;
      post("ve-drag-start", { x: startX, y: startY, left: origL, top: origT });
    });
  });

  window.addEventListener("pointermove", function(e){
    if (!dragging || !selected) return;
    post("ve-drag-move", { x: e.clientX, y: e.clientY });
  });

  window.addEventListener("pointerup", function(){
    if (!dragging) return;
    dragging = false;
    post("ve-drag-end", {});
  });

  window.addEventListener("message", function(e){
    var d = e.data;
    if (!d || d.type !== "ve-apply-position") return;
    var el = document.getElementById(d.id);
    if (!el) return;
    el.style.position = "absolute";
    el.style.left = snap(d.left) + "px";
    el.style.top = snap(d.top) + "px";
    el.style.zIndex = String(Math.max(0, Math.min(4, Number(el.style.zIndex || 0))));
  });
})();
<\/script>`;
}

export function getDragState() {
  return {
    selectedId: dragState.selectedId,
    gridSize: dragState.gridSize,
    isDragging: dragState.isDragging,
  };
}
// ======== [4/4] END ========
