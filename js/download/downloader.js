// ======== [1/1] Downloader ========
export function download(blobOrText, filename, mime = "application/octet-stream") {
  const blob =
    blobOrText instanceof Blob
      ? blobOrText
      : new Blob([blobOrText], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
// ======== [1/1] END ========
