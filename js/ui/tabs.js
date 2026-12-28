// ======== [1/1] File Tabs ========
import { FILES } from "../config.js";

let activeId = "html";
let onSwitch = null;

export function init(opts = {}) {
  onSwitch = opts.onSwitch || null;
  renderTabs();
  // Default active
  setActive("html");
}

export function renderTabs() {
  const bar = document.getElementById("fileTabs");
  if (!bar) return;
  bar.innerHTML = "";
  FILES.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "file-tab" + (f.id === activeId ? " active" : "");
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", f.id === activeId ? "true" : "false");
    btn.dataset.fileId = f.id;
    btn.textContent = f.name;
    btn.addEventListener("click", () => setActive(f.id));
    bar.appendChild(btn);
  });
}

export function setActive(id) {
  activeId = id;
  document.querySelectorAll(".file-tab").forEach((t) => {
    const match = t.dataset.fileId === id;
    t.classList.toggle("active", match);
    t.setAttribute("aria-selected", match ? "true" : "false");
  });
  const file = FILES.find((f) => f.id === id);
  const langEl = document.getElementById("statusLang");
  if (langEl && file) langEl.textContent = file.lang.toUpperCase();

  // Notify editor
  window.dispatchEvent(new CustomEvent("app:file-switch", { detail: { id } }));

  // When switching back to HTML, request preview
  if (id === "html") {
    window.dispatchEvent(new CustomEvent("app:preview-run-request"));
  }

  if (onSwitch) onSwitch(id);
}

export function getActive() {
  return activeId;
}

// Tool tab linkage: Python tool → main.py
export function linkToolToFile(toolName) {
  const map = {
    python: "py",
    html: "html",
    css: "css",
  };
  const id = map[toolName];
  if (id) setActive(id);
}
// ======== [1/1] END ========
