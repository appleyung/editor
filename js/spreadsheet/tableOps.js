// ======== [1/2] 試算表操作：對齊、排序、篩選、去重與資料驗證 ========
export function alignColumnData(data, colIndex) {
  return data.map((row) => {
    const val = row[colIndex];
    if (typeof val === "number") return row;
    const trimmed = String(val ?? "").trim();
    const num = Number(trimmed);
    return row.map((cell, idx) =>
      idx === colIndex && trimmed !== "" && Number.isFinite(num) ? num : cell
    );
  });
}

export function sortRows(data, colIndex, ascending = true) {
  const header = data[0] || [];
  const body = data.slice(1);
  const sorted = [...body].sort((a, b) => {
    const va = a[colIndex] ?? "";
    const vb = b[colIndex] ?? "";
    if (typeof va === "number" && typeof vb === "number") {
      return ascending ? va - vb : vb - va;
    }
    return ascending
      ? String(va).localeCompare(String(vb))
      : String(vb).localeCompare(String(va));
  });
  return [header, ...sorted];
}

export function dedupeRows(data) {
  const seen = new Set();
  return data.filter((row, idx) => {
    if (idx === 0) return true;
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
// ======== [1/2] END ========

// ======== [2/2] 欄位驗證（日期／數字／必填）與篩選 ========
export function filterRows(data, colIndex, keyword) {
  const kw = String(keyword || "").toLowerCase();
  if (!kw) return data;
  const header = data[0] || [];
  const body = data.slice(1).filter((row) =>
    String(row[colIndex] ?? "").toLowerCase().includes(kw)
  );
  return [header, ...body];
}

export function validateColumn(data, colIndex, type = "number") {
  const issues = [];
  data.slice(1).forEach((row, i) => {
    const val = row[colIndex];
    if (type === "number" && val !== "" && !Number.isFinite(Number(val))) {
      issues.push({ row: i + 2, col: colIndex + 1, value: val, reason: "非有效數字" });
    }
    if (type === "date" && val !== "" && Number.isNaN(Date.parse(val))) {
      issues.push({ row: i + 2, col: colIndex + 1, value: val, reason: "非有效日期" });
    }
  });
  return issues;
}
// ======== [2/2] END ========
