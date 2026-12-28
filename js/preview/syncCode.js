// ======== [1/1] Bidirectional Sync ========
let writing = false;

export function fromPreview(patch) {
  if (writing) return;
  writing = true;
  try {
    // patch: { selector, prop, value }
    window.dispatchEvent(
      new CustomEvent("app:code-from-preview", { detail: patch })
    );
  } finally {
    setTimeout(() => { writing = false; }, 50);
  }
}

export function fromCode(patch) {
  if (writing) return;
  writing = true;
  try {
    window.dispatchEvent(
      new CustomEvent("app:preview-from-code", { detail: patch })
    );
  } finally {
    setTimeout(() => { writing = false; }, 50);
  }
}

export function init() {}
// ======== [1/1] END ========
