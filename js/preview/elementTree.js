// ======== [1/1] Element Tree Panel ========
export function renderTree(container, nodes, onSelect) {
  if (!container) return;
  container.innerHTML = "";
  const ul = document.createElement("ul");
  ul.className = "element-tree";
  (nodes || []).forEach((n) => {
    const li = document.createElement("li");
    li.textContent = n.label || n.tag || "node";
    li.dataset.id = n.id || "";
    li.addEventListener("click", () => onSelect?.(n));
    ul.appendChild(li);
  });
  container.appendChild(ul);
}

export function init() {}
// ======== [1/1] END ========
