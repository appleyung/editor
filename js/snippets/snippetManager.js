// ======== [1/1] Snippet Manager ========
import { SNIPPETS } from "./snippetData.js";
import { SNIPPET_DRAWER } from "../config.js";

let drawer = null;
let handle = null;
let dragging = false;
let startY = 0;
let startH = 0;

export function init() {
  drawer = document.getElementById("snippetDrawer");
  handle = document.getElementById("snippetHandle");
  const container = document.getElementById("snippetContainer");
  if (!container) return;

  // Render groups
  container.innerHTML = "";
  Object.entries(SNIPPETS).forEach(([group, items]) => {
    const wrap = document.createElement("div");
    wrap.className = "snippet-group";
    const title = document.createElement("div");
    title.className = "snippet-group-title";
    title.textContent = group.toUpperCase();
    const list = document.createElement("div");
    list.className = "snippet-list";
    items.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "snippet-item";
      btn.textContent = s.label;
      btn.title = s.code.slice(0, 80);
      btn.addEventListener("click", () => insertSnippet(s.code));
      list.appendChild(btn);
    });
    wrap.append(title, list);
    container.appendChild(wrap);
  });

  // Drag height on mobile
  if (handle) {
    handle.addEventListener("pointerdown", onDragStart);
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragEnd);
  }
}

function insertSnippet(code) {
  const ta = document.getElementById("codeEditor");
  if (!ta) {
    window.__wvi?.showToast?.("找不到編輯器", "error");
    return;
  }
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const val = ta.value;
  ta.value = val.slice(0, start) + code + val.slice(end);
  ta.selectionStart = ta.selectionEnd = start + code.length;
  ta.dispatchEvent(new Event("input"));
  ta.focus();
  window.__wvi?.showToast?.("已插入 Snippet", "success");
  // close drawer on mobile after insert
  if (window.matchMedia("(max-width: 768px)").matches) {
    drawer?.classList.remove("open");
  }
}

function onDragStart(e) {
  if (!drawer) return;
  dragging = true;
  startY = e.clientY;
  startH = drawer.getBoundingClientRect().height;
  handle.setPointerCapture?.(e.pointerId);
  e.preventDefault();
}

function onDragMove(e) {
  if (!dragging || !drawer) return;
  const dy = startY - e.clientY; // drag up = taller
  let h = startH + dy;
  const minH = SNIPPET_DRAWER.minH;
  const maxH = window.innerHeight * 0.88;
  h = Math.min(maxH, Math.max(minH, h));
  drawer.style.height = h + "px";
}

function onDragEnd() {
  dragging = false;
}
// ======== [1/1] END ========
