// ======== [1/1] Table Operations ========
export function sortRows(rows, colIndex, asc = true) {
  return [...rows].sort((a, b) => {
    const va = a[colIndex] ?? "";
    const vb = b[colIndex] ?? "";
    if (va < vb) return asc ? -1 : 1;
    if (va > vb) return asc ? 1 : -1;
    return 0;
  });
}

export function filterRows(rows, colIndex, predicate) {
  return rows.filter((r) => predicate(r[colIndex]));
}

export function dedupeRows(rows) {
  const seen = new Set();
  return rows.filter((r) => {
    const key = JSON.stringify(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
// ======== [1/1] END ========
