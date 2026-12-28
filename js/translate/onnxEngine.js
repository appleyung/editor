// ======== [1/1] ONNX Runtime Web Engine (stub) ========
export async function translate(text, from, to) {
  console.info("[onnx] translate", from, "→", to);
  await new Promise((r) => setTimeout(r, 200));
  return `[onnx ${from}→${to}] ${text}`;
}

export async function ensureLoaded() {
  const ok = confirm("切換至 ONNX Runtime Web 並下載模型？");
  return !!ok;
}
// ======== [1/1] END ========
