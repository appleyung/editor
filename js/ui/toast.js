// ======== [1/2] Toast 模組初始化與動態元素建立 (支援桌面與手機安全區定位) ========
const DEFAULT_DURATION = 3000;

let container = null;

export function initToast() {
  container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }
}

export function showToast(message, type = "info", duration = DEFAULT_DURATION) {
  if (!container) initToast();
  if (!container) return null;

  const toast = document.createElement("div");
  toast.className = `toast-item toast-${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.textContent = String(message ?? "");

  Object.assign(toast.style, {
    background: "var(--bg-elevated)",
    color: "var(--text)",
    border: "1px solid var(--border)",
    borderLeft: `4px solid ${getAccentColor(type)}`,
    borderRadius: "8px",
    padding: "10px 14px",
    fontSize: "var(--fs-sm)",
    boxShadow: "var(--shadow-md)",
    pointerEvents: "auto",
    maxWidth: "320px",
    wordBreak: "break-word",
    opacity: "0",
    transform: "translateY(8px)",
    transition: "opacity 0.2s ease, transform 0.2s ease",
  });

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  const timer = setTimeout(() => {
    dismissToast(toast);
  }, Math.max(1000, duration));

  toast.addEventListener("click", () => {
    clearTimeout(timer);
    dismissToast(toast);
  });

  return toast;
}

function getAccentColor(type) {
  if (type === "error") return "var(--danger)";
  if (type === "success") return "var(--success)";
  if (type === "warn") return "var(--warn)";
  return "var(--pri)";
}
// ======== [1/2] END ========

// ======== [2/2] Toast 關閉動畫、佇列上限與快捷提示封裝 (手機 2 秒內可點擊) ========
export function dismissToast(toastEl) {
  if (!toastEl || !toastEl.parentNode) return;
  toastEl.style.opacity = "0";
  toastEl.style.transform = "translateY(8px)";
  setTimeout(() => {
    if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
  }, 200);
}

export function clearAllToasts() {
  if (!container) return;
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

export function showShortcutToast(message, actionCallback = null, duration = 2000) {
  const el = document.getElementById("shortcutToast");
  if (!el) return null;

  el.textContent = String(message ?? "");
  el.classList.add("show");

  if (actionCallback) {
    el.style.pointerEvents = "auto";
    el.style.cursor = "pointer";
    el.onclick = () => {
      actionCallback();
      hideShortcutToast();
    };
  } else {
    el.style.pointerEvents = "none";
    el.onclick = null;
  }

  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    hideShortcutToast();
  }, duration);

  return el;
}

export function hideShortcutToast() {
  const el = document.getElementById("shortcutToast");
  if (!el) return;
  el.classList.remove("show");
  el.onclick = null;
  el.style.pointerEvents = "none";
}
// ======== [2/2] END ========