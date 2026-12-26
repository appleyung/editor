// ======== [1/3] 元素樹面板初始化、DOM 快照接收與三向同步 (預覽 ↔ 元素樹 ↔ 程式碼) ========
import { getAllLayers } from "./layers.js";
import { sendToPreview } from "./dragMove.js";

let treeData = [];

export function initElementTree() {
  const container = document.getElementById("elementTreeContainer");
  if (!container) return;

  bindPreviewTreeMessages();
  bindLayerUpdatedRender();
  window.addEventListener("app:element-selected", (e) => {
    highlightTreeNode(e.detail?.id);
  });
}

function bindPreviewTreeMessages() {
  window.addEventListener("message", (event) => {
    const iframe = document.getElementById("previewIframe");
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;

    if (data.type === "ve-elements-snapshot" && Array.isArray(data.elements)) {
      treeData = data.elements;
      renderElementTree(treeData);
    }
    if (data.type === "ve-dom-tree" && Array.isArray(data.tree)) {
      treeData = data.tree;
      renderElementTree(treeData);
    }
  });
}

function bindLayerUpdatedRender() {
  window.addEventListener("app:layers-updated", (e) => {
    const layers = e.detail?.layers;
    if (Array.isArray(layers) && layers.length > 0) {
      renderElementTree(layers);
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] 元素樹遞歸渲染、圖示顯示、鎖定／隱藏狀態與層級標記 ========
export function renderElementTree(list = []) {
  const container = document.getElementById("elementTreeContainer");
  if (!container) return;
  container.innerHTML = "";

  if (!Array.isArray(list) || list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "diagnose-empty";
    empty.textContent = "預覽區未有可選元素";
    container.appendChild(empty);
    return;
  }

  const layerMap = new Map(getAllLayers().map((l) => [l.id, l]));

  list.forEach((node) => {
    const item = document.createElement("div");
    item.className = "tree-node";
    item.dataset.id = node.id || "";

    const info = layerMap.get(node.id) || node;
    const layer = Number.isFinite(Number(info.layer)) ? Number(info.layer) : 0;

    item.style.cssText = `
      display: flex; align-items: center; justify-content: space-between;
      gap: 6px; padding: 6px 8px; border-radius: 6px; cursor: pointer;
      font-size: var(--fs-xs); color: var(--text);
      border: 1px solid transparent; margin-bottom: 4px;
      background: var(--bg);
    `;

    const label = document.createElement("span");
    label.style.cssText = "font-family:var(--font-mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    const tag = (node.tag || "div").toLowerCase();
    const idText = node.id ? `#${node.id}` : "";
    const lockMark = info.locked ? " 🔒" : "";
    const hideMark = info.hidden ? " 🙈" : "";
    label.textContent = `<${tag}>${idText}${lockMark}${hideMark}`;

    const badge = document.createElement("span");
    badge.textContent = `L${layer}`;
    badge.style.cssText = `
      font-size: 10px; padding: 1px 5px; border-radius: 4px;
      background: var(--pri-soft); color: var(--pri); font-weight: 700;
    `;

    item.append(label, badge);

    item.addEventListener("click", () => {
      selectTreeNode(node.id);
    });

    item.addEventListener("mouseenter", () => {
      sendToPreview({ type: "ve-hover-element", id: node.id });
    });

    container.appendChild(item);
  });
}
// ======== [2/3] END ========

// ======== [3/3] 樹節點點擊選中、程式碼聯動與層級增減排序控制 (完整結構) ========
function selectTreeNode(id) {
  if (!id) return;
  highlightTreeNode(id);
  sendToPreview({ type: "ve-select-from-tree", id });
  window.dispatchEvent(new CustomEvent("app:element-selected", {
    detail: { id }
  }));
}

function highlightTreeNode(id) {
  const container = document.getElementById("elementTreeContainer");
  if (!container) return;
  container.querySelectorAll(".tree-node").forEach((el) => {
    const active = el.dataset.id === id;
    el.style.borderColor = active ? "var(--pri)" : "transparent";
    el.style.background = active ? "var(--pri-soft)" : "var(--bg)";
  });
}

export function requestDomTreeSnapshot() {
  sendToPreview({ type: "ve-request-snapshot" });
}

export function refreshElementTree() {
  const layers = getAllLayers();
  if (layers.length > 0) {
    renderElementTree(layers);
  } else {
    requestDomTreeSnapshot();
  }
}
// ======== [3/3] END ========