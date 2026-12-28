// ======== [1/1] Sheet Export ========
export function exportCSV(rows, filename = "export.csv") {
  const text = rows.map((r) => r.map(escapeCSV).join(",")).join("\n");
  downloadBlob(new Blob([text], { type: "text/csv;charset=utf-8" }), filename);
}

function escapeCSV(v) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function exportJSON(data, filename = "export.json") {
  downloadBlob(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    filename
  );
}
// ======== [1/1] END ========
