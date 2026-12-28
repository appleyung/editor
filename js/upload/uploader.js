// ======== [1/1] Uploader ========
import { checkLimit } from "./limits.js";

export function openFilePicker({ accept = "*", multiple = true, onFiles } = {}) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.multiple = multiple;
  input.onchange = () => {
    const files = [...(input.files || [])];
    const allowed = files.filter((f) => {
      const r = checkLimit(f);
      if (!r.ok) window.__wvi?.showToast?.(r.message, "error");
      else if (r.warn) window.__wvi?.showToast?.(r.message, "info");
      return r.ok;
    });
    onFiles?.(allowed);
  };
  input.click();
}

export function init() {
  // Drag-drop on body
  document.body.addEventListener("dragover", (e) => {
    e.preventDefault();
  });
  document.body.addEventListener("drop", (e) => {
    e.preventDefault();
    const files = [...(e.dataTransfer?.files || [])];
    if (files.length) {
      window.__wvi?.showToast?.(`拖放 ${files.length} 個檔案`, "success");
    }
  });
}
// ======== [1/1] END ========
