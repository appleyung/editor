// ======== [1/1] Modal ========
let overlay = null;

function ensureOverlay() {
  if (overlay) return overlay;
  overlay = document.createElement("div");
  overlay.id = "modalOverlay";
  overlay.style.cssText = `
    position:fixed;inset:0;z-index:8000;background:rgba(0,0,0,.55);
    display:none;align-items:center;justify-content:center;padding:16px;
  `;
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.body.appendChild(overlay);
  return overlay;
}

export function open({ title = "", body = "", actions = [] } = {}) {
  const ov = ensureOverlay();
  ov.innerHTML = "";
  const box = document.createElement("div");
  box.style.cssText = `
    background:var(--bg-secondary);border:1px solid var(--border);
    border-radius:var(--radius-lg);max-width:420px;width:100%;
    box-shadow:var(--shadow);overflow:hidden;
  `;
  const head = document.createElement("div");
  head.style.cssText = "padding:14px 16px;font-weight:600;font-size:15px;border-bottom:1px solid var(--border);";
  head.textContent = title;
  const content = document.createElement("div");
  content.style.cssText = "padding:16px;font-size:13.5px;line-height:1.55;color:var(--text-secondary);";
  if (typeof body === "string") content.textContent = body;
  else content.appendChild(body);
  const foot = document.createElement("div");
  foot.style.cssText = "padding:12px 16px;display:flex;gap:8px;justify-content:flex-end;border-top:1px solid var(--border);";
  actions.forEach((a) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bubble-btn" + (a.primary ? " active" : "");
    btn.textContent = a.label;
    btn.addEventListener("click", () => {
      if (a.onClick) a.onClick();
      if (a.close !== false) close();
    });
    foot.appendChild(btn);
  });
  if (!actions.length) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bubble-btn active";
    btn.textContent = "確定";
    btn.addEventListener("click", close);
    foot.appendChild(btn);
  }
  box.append(head, content, foot);
  ov.appendChild(box);
  ov.style.display = "flex";
}

export function close() {
  if (overlay) overlay.style.display = "none";
}

export function confirm(msg, onYes) {
  open({
    title: "確認",
    body: msg,
    actions: [
      { label: "取消" },
      { label: "確定", primary: true, onClick: onYes },
    ],
  });
}

export function init() {}
// ======== [1/1] END ========
