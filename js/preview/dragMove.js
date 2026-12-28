// ======== [1/1] Drag Move (placeholder for visual edit) ========
/**
 * Visual drag-move of absolute elements inside preview.
 * Full implementation needs postMessage bridge with iframe.
 */
let enabled = false;

export function enable() {
  enabled = true;
}

export function disable() {
  enabled = false;
}

export function init() {
  // Future: listen for selection messages from iframe
}
// ======== [1/1] END ========
