// ======== [1/2] 統一觸發瀏覽器下載與檔名處理 ========
export function triggerDownload(blobOrUrl, filename = "download.txt") {
  if (!blobOrUrl) return false;
  const url = typeof blobOrUrl === "string"
    ? blobOrUrl
    : URL.createObjectURL(blobOrUrl);

  const a = document.createElement("a");
  a.href = url;
  a.download = String(filename || "download.txt");
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    if (typeof blobOrUrl !== "string") URL.revokeObjectURL(url);
  }, 500);
  return true;
}

export function ensureExtension(filename, ext) {
  const name = String(filename || "file");
  const cleanExt = String(ext || "").replace(/^\./, "");
  if (!cleanExt) return name;
  return name.toLowerCase().endsWith(`.${cleanExt}`) ? name : `${name}.${cleanExt}`;
}
// ======== [1/2] END ========

// ======== [2/2] 匯出請求總監聽與各格式分派入口 ========
window.addEventListener("app:download-blob", (e) => {
  const { blob, filename } = e.detail || {};
  if (blob) triggerDownload(blob, filename || "download.bin");
});

export function downloadText(content, filename = "output.txt", mime = "text/plain;charset=utf-8") {
  const blob = new Blob([String(content ?? "")], { type: mime });
  return triggerDownload(blob, filename);
}
// ======== [2/2] END ========
