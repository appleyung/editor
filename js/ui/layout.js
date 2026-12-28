// ======== [1/1] Layout Helpers ========
export function isMobile() {
  return window.matchMedia("(max-width: 768px)").matches;
}

export function applySafeArea() {
  // Already handled via CSS env() variables
}

export function toggleSidePanel(id, open) {
  const el = document.getElementById(id);
  if (!el) return;
  if (open === undefined) {
    el.classList.toggle("mobile-open");
  } else {
    el.classList.toggle("mobile-open", open);
  }
}

export function init() {
  // Responsive observer
  const mq = window.matchMedia("(max-width: 768px)");
  const handler = () => {
    document.body.classList.toggle("is-mobile", mq.matches);
  };
  handler();
  mq.addEventListener("change", handler);
}
// ======== [1/1] END ========
