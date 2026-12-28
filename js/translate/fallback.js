// ======== [1/1] Fallback: Google iframe / manual ========
export async function translate(text, from, to) {
  // Last resort: open Google Translate in new window (manual)
  const url = `https://translate.google.com/?sl=${from}&tl=${to}&text=${encodeURIComponent(text)}&op=translate`;
  const ok = confirm("本地引擎失敗。是否開啟 Google 翻譯視窗？");
  if (ok) window.open(url, "_blank", "noopener,noreferrer");
  return text; // no auto-fill
}
// ======== [1/1] END ========
