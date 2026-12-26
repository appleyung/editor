// ======== [1/2] 輕量表格 UI 渲染、儲存格選取與虛擬滾動基礎 ========
export function initTableUI(container, data = [[""]], options = {}) {
  if (!container) return;
  container.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.className = "sheet-grid-wrap";

  const formulaBar = document.createElement("div");
  formulaBar.className = "sheet-formula-bar";
  const cellRef = document.createElement("span");
  cellRef.className = "sheet-cell-ref";
  cellRef.textContent = "A1";
  const formulaInput = document.createElement("input");
  formulaInput.className = "sheet-formula-input";
  formulaInput.placeholder = "輸入內容或公式（=SUM(A1:A3)）";
  formulaBar.append(cellRef, formulaInput);

  const table = document.createElement("table");
  table.className = "sheet-table";

  const colCount = Math.max(...data.map((r) => r.length), 4);
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const corner = document.createElement("th");
  corner.className = "row-header";
  headRow.appendChild(corner);
  for (let c = 0; c < colCount; c++) {
    const th = document.createElement("th");
    th.textContent = colToLetter(c);
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  data.forEach((row, rIdx) => {
    const tr = document.createElement("tr");
    const rh = document.createElement("th");
    rh.className = "row-header";
    rh.textContent = String(rIdx + 1);
    tr.appendChild(rh);

    for (let c = 0; c < colCount; c++) {
      const td = document.createElement("td");
      td.textContent = row[c] ?? "";
      td.dataset.row = String(rIdx);
      td.dataset.col = String(c);
      td.addEventListener("click", () => {
        table.querySelectorAll("td.cell-selected").forEach((el) => el.classList.remove("cell-selected"));
        td.classList.add("cell-selected");
        cellRef.textContent = `${colToLetter(c)}${rIdx + 1}`;
        formulaInput.value = td.textContent;
        if (typeof options.onSelect === "function") options.onSelect(rIdx, c);
      });
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  container.append(formulaBar, wrap);
}
// ======== [1/2] END ========

// ======== [2/2] 欄位轉字母與公式列輸入寫回 ========
export function colToLetter(colIndex) {
  let n = Number(colIndex) || 0;
  let s = "";
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export function updateCellDisplay(container, row, col, value) {
  const td = container.querySelector(`td[data-row="${row}"][data-col="${col}"]`);
  if (td) td.textContent = String(value ?? "");
}
// ======== [2/2] END ========
