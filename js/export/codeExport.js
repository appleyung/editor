// ======== [1/1] Code Export ========
export function exportText(content, filename) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function exportAllFiles(filesMap) {
  Object.entries(filesMap).forEach(([name, content]) => {
    exportText(content, name);
  });
}
// ======== [1/1] END ========
