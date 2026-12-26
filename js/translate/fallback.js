// ======== [1/2] 第三層後備：Google Translate iframe 失敗時手動開新視窗 ========
import { showToast } from "../ui/toast.js";

const LANG_CODE_MAP = { zh: "zh-TW", en: "en", id: "id" };

export async function translateWithGoogleFallback(sourceLang, text) {
  const sl = LANG_CODE_MAP[sourceLang] || "auto";
  const tl = sl === "zh-TW" ? "id" : sl === "en" ? "id" : "en";
  const url = `https://translate.google.com/?sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&text=${encodeURIComponent(text)}&op=translate`;

  showToast("本地模型不可用，已為你準備 Google 翻譯新視窗", "warn", 3500);
  return {
    engine: "google-iframe-manual",
    manualUrl: url,
    outputs: {},
  };
}

export function openGoogleTranslateWindow(url) {
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) {
    showToast("瀏覽器攔截咗彈出視窗，請手動複製連結開啟", "warn");
  }
  return win;
}
// ======== [1/2] END ========

// ======== [2/2] 後備狀態提示與語言代碼查詢 ========
export function getFallbackLanguageCode(lang) {
  return LANG_CODE_MAP[lang] || "auto";
}

export function isGoogleFallbackAvailable() {
  return typeof window.open === "function";
}
// ======== [2/2] END ========
