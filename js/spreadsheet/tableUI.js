// ======== [1/1] Table UI ========
export function renderTable(container, data) {
  if (!container) return;
  container.innerHTML = "";
  const table = document.createElement("table");
  table.className = "ss-table";
  if (!data?.length) {
    container.textContent = "無資料";
    return;
  }
  const maxCols = Math.max(...data.map((r) => r.length), 1);
  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  for (let i = 0; i < maxCols; i++) {
    const th = document.createElement("th");
    th.textContent = colName(i);
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  table.appendChild(thead);
  const tbody = document.createElement("tbody");
  data.forEach((row) => {
    const tr = document.createElement("tr");
    for (let i = 0; i < maxCols; i++) {
      const td = document.createElement("td");
      td.textContent = row[i] != null ? String(row[i]) : "";
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  container.appendChild(table);
}

function colName(i) {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}
// ======== [1/1] END ========
