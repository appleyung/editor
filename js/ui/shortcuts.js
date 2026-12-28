// ======== [1/1] Shortcuts ========
const map = {
  "ctrl+s": () => document.getElementById("btnExport")?.click(),
  "meta+s": () => document.getElementById("btnExport")?.click(),
  "ctrl+o": () => document.getElementById("btnOpen")?.click(),
  "meta+o": () => document.getElementById("btnOpen")?.click(),
  "f5": () => document.getElementById("btnSimulate")?.click(),
  "escape": () => {
    window.__wvi?.hideAllToolPanels?.();
    document.getElementById("diagnosePanel")?.classList.remove("active");
    const btn = document.getElementById("btnDiagnose");
    if (btn) btn.textContent = "診斷";
  },
};

function normalize(e) {
  const parts = [];
  if (e.ctrlKey) parts.push("ctrl");
  if (e.metaKey) parts.push("meta");
  if (e.shiftKey) parts.push("shift");
  if (e.altKey) parts.push("alt");
  const key = e.key.toLowerCase();
  if (!["control", "meta", "shift", "alt"].includes(key)) parts.push(key);
  return parts.join("+");
}

export function init() {
  document.addEventListener("keydown", (e) => {
    // ignore when typing in input/textarea (except Esc, F5)
    const tag = e.target.tagName;
    const isEdit = tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable;
    const combo = normalize(e);
    if (isEdit && !["escape", "f5"].includes(combo) && !combo.startsWith("ctrl") && !combo.startsWith("meta")) {
      return;
    }
    const handler = map[combo];
    if (handler) {
      e.preventDefault();
      handler();
    }
    // Number keys 1-6 switch tabs
    if (!isEdit && /^[1-6]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
      const idx = parseInt(e.key, 10) - 1;
      const tabs = document.querySelectorAll(".file-tab");
      if (tabs[idx]) tabs[idx].click();
    }
  });
}
// ======== [1/1] END ========
