// ======== [1/1] Progress UI ========
let bar = null;

export function show(pct = 0, label = "") {
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "wviProgress";
    bar.style.cssText = `
      position:fixed;top:0;left:0;right:0;z-index:9000;height:3px;
      background:var(--border);
    `;
    const inner = document.createElement("div");
    inner.style.cssText = `height:100%;width:0%;background:var(--accent);transition:width .2s;`;
    bar.appendChild(inner);
    document.body.appendChild(bar);
  }
  const inner = bar.firstChild;
  inner.style.width = Math.min(100, Math.max(0, pct * 100)) + "%";
  bar.style.display = "block";
  if (label) bar.title = label;
}

export function hide() {
  if (bar) bar.style.display = "none";
}

export function init() {}
// ======== [1/1] END ========
