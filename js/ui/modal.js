// ======== [1/3] Modal 核心建立、開啟與關閉 API (支援風險同意與密碼輸入) ========
import { showToast } from "./toast.js";

let activeModal = null;
let lastFocusedElement = null;

export function openModal(options = {}) {
  const {
    title = "提示",
    content = "",
    confirmText = "確定",
    cancelText = "取消",
    showCancel = true,
    requireCheckbox = null,
    onConfirm = null,
    onCancel = null,
    isDanger = false,
  } = options;

  closeModal();

  lastFocusedElement = document.activeElement;
  const overlay = document.getElementById("modalContainer") || document.createElement("div");
  overlay.id = "modalContainer";
  overlay.className = "modal-overlay";
  overlay.removeAttribute("hidden");

  const box = document.createElement("div");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", title);
  box.style.cssText = `
    background: var(--bg-elevated); color: var(--text);
    border: 1px solid var(--border); border-radius: var(--radius-md);
    padding: 16px; width: min(92vw, 440px); max-height: 85dvh;
    overflow-y: auto; box-shadow: var(--shadow-lg);
    display: flex; flex-direction: column; gap: 12px;
  `;

  const h = document.createElement("h3");
  h.textContent = title;
  h.style.cssText = `font-size: var(--fs-lg); font-weight: 700; color: ${isDanger ? "var(--danger)" : "var(--text)"};`;
  box.appendChild(h);

  if (content) {
    const body = document.createElement("div");
    body.style.cssText = "font-size: var(--fs-sm); line-height: 1.55; color: var(--text-secondary); white-space: pre-wrap;";
    if (typeof content === "string") {
      body.textContent = content;
    } else {
      body.appendChild(content);
    }
    box.appendChild(body);
  }

  let checkboxEl = null;
  if (requireCheckbox) {
    const label = document.createElement("label");
    label.style.cssText = "display:flex;align-items:flex-start;gap:8px;font-size:var(--fs-xs);cursor:pointer;color:var(--text);";
    checkboxEl = document.createElement("input");
    checkboxEl.type = "checkbox";
    const span = document.createElement("span");
    span.textContent = requireCheckbox;
    label.append(checkboxEl, span);
    box.appendChild(label);
  }
  return mountModalActions(overlay, box, { confirmText, cancelText, showCancel, checkboxEl, onConfirm, onCancel });
}
// ======== [1/3] END ========

// ======== [2/3] Modal 按鈕事件、風險勾選驗證與焦點鎖定 (WCAG AA 鍵盤導航) ========
function mountModalActions(overlay, box, opts) {
  const { confirmText, cancelText, showCancel, checkboxEl, onConfirm, onCancel } = opts;
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;justify-content:flex-end;gap:8px;margin-top:4px;";

  if (showCancel) {
    const btnCancel = document.createElement("button");
    btnCancel.type = "button";
    btnCancel.textContent = cancelText;
    btnCancel.addEventListener("click", () => {
      closeModal();
      if (typeof onCancel === "function") onCancel();
    });
    actions.appendChild(btnCancel);
  }

  const btnConfirm = document.createElement("button");
  btnConfirm.type = "button";
  btnConfirm.textContent = confirmText;
  btnConfirm.style.cssText = "background:var(--pri);color:#fff;border-color:var(--pri);font-weight:700;";
  if (checkboxEl) {
    btnConfirm.disabled = true;
    checkboxEl.addEventListener("change", () => {
      btnConfirm.disabled = !checkboxEl.checked;
    });
  }
  btnConfirm.addEventListener("click", () => {
    if (checkboxEl && !checkboxEl.checked) {
      showToast("請先勾選同意事項", "warn");
      return;
    }
    const result = typeof onConfirm === "function" ? onConfirm() : true;
    if (result !== false) closeModal();
  });
  actions.appendChild(btnConfirm);

  box.appendChild(actions);
  overlay.innerHTML = "";
  overlay.appendChild(box);

  if (!overlay.parentNode) {
    document.body.appendChild(overlay);
  }

  activeModal = { overlay, box, lastFocusedElement };

  overlay.onclick = (e) => {
    if (e.target === overlay) {
      closeModal();
      if (typeof onCancel === "function") onCancel();
    }
  };

  box.addEventListener("keydown", trapFocus);
  btnConfirm.focus();
  return activeModal;
}

function trapFocus(e) {
  if (e.key !== "Tab" || !activeModal) return;
  const focusables = activeModal.box.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
// ======== [2/3] END ========

// ======== [3/3] Modal 關閉、Esc 鍵處理與風險同意專用封裝 (DLL 修改 / WASM 下載警告) ========
export function closeModal() {
  const overlay = document.getElementById("modalContainer");
  if (overlay) {
    overlay.setAttribute("hidden", "");
    overlay.innerHTML = "";
  }
  const prev = lastFocusedElement;
  activeModal = null;
  lastFocusedElement = null;
  if (prev && typeof prev.focus === "function") {
    try { prev.focus(); } catch {}
  }
}

export function confirmRiskModal({ title, message, confirmText = "我同意並繼續", onConfirm }) {
  return openModal({
    title: title || "風險警告",
    content: message,
    confirmText,
    cancelText: "取消",
    showCancel: true,
    isDanger: true,
    requireCheckbox: "我已閱讀並明白以上風險，自願繼續操作",
    onConfirm,
  });
}

export function promptPasswordModal({ title = "請輸入密碼", message = "此 ZIP 已加密，請輸入解壓密碼（不會被記住）：", onConfirm }) {
  const wrap = document.createElement("div");
  const p = document.createElement("p");
  p.textContent = message;
  p.style.marginBottom = "8px";
  const input = document.createElement("input");
  input.type = "password";
  input.placeholder = "輸入密碼...";
  input.style.cssText = "width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:var(--radius-xs);background:var(--bg);color:var(--text);";
  wrap.append(p, input);
  return openModal({
    title,
    content: wrap,
    confirmText: "解壓",
    onConfirm: () => {
      if (typeof onConfirm === "function") onConfirm(input.value);
    },
  });
}

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && activeModal) {
    closeModal();
  }
});
// ======== [3/3] END ========