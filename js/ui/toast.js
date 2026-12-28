// ======== [1/1] Toast ========
export function show(msg, type = "info", ms = 2800) {
  if (window.__wvi?.showToast) {
    window.__wvi.showToast(msg, type, ms);
    return;
  }
  console.log(`[toast:${type}]`, msg);
}

export function init() {
  // no-op; container already in HTML
}
// ======== [1/1] END ========
