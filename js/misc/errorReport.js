// ======== [1/1] Error Report ========
export function init() {
  window.addEventListener("error", (e) => {
    console.error("[wvi:error]", e.message, e.filename, e.lineno);
  });
  window.addEventListener("unhandledrejection", (e) => {
    console.error("[wvi:unhandled]", e.reason);
  });
}

export function report(msg, meta = {}) {
  console.warn("[wvi:report]", msg, meta);
}
// ======== [1/1] END ========
