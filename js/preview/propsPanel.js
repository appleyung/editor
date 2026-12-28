// ======== [1/1] Props Panel ========
export function renderProps(container, props, onChange) {
  if (!container) return;
  container.innerHTML = "";
  container.classList.add("props-panel");
  const fields = [
    { key: "id", label: "id" },
    { key: "className", label: "class" },
    { key: "text", label: "文字" },
    { key: "layer", label: "層數 (0–4)", type: "number", min: 0, max: 4 },
  ];
  fields.forEach((f) => {
    const label = document.createElement("label");
    label.textContent = f.label;
    const input = document.createElement("input");
    input.type = f.type || "text";
    if (f.min != null) input.min = f.min;
    if (f.max != null) input.max = f.max;
    input.value = props?.[f.key] ?? "";
    input.addEventListener("change", () => {
      onChange?.({ ...props, [f.key]: input.value });
    });
    container.append(label, input);
  });
}

export function init() {}
// ======== [1/1] END ========
