// ======== [1/1] Translate Manager ========
import { DEBOUNCE } from "../config.js";

let timers = { zh: null, en: null, id: null };
let busy = false;

export function init() {
  const map = {
    zh: document.getElementById("transZh"),
    en: document.getElementById("transEn"),
    id: document.getElementById("transId"),
  };
  Object.entries(map).forEach(([lang, el]) => {
    if (!el) return;
    el.addEventListener("input", () => {
      clearTimeout(timers[lang]);
      timers[lang] = setTimeout(() => onSourceChange(lang, el.value), DEBOUNCE.translate);
    });
  });
}

async function onSourceChange(srcLang, text) {
  if (!text.trim() || busy) return;
  busy = true;
  setStatus(srcLang, "準備中…", true);

  const targets = ["zh", "en", "id"].filter((l) => l !== srcLang);
  try {
    const engine = await import("./transformersEngine.js");
    // ensure models (with user confirm)
    for (const tgt of targets) {
      const ok = await engine.ensureLoaded(srcLang, tgt);
      if (!ok) {
        targets.forEach((t) => setStatus(t, "已取消", false));
        return;
      }
    }
    for (const tgt of targets) {
      setStatus(tgt, "翻譯中…", true);
      try {
        const result = await engine.translate(text, srcLang, tgt);
        const el = document.getElementById(
          tgt === "zh" ? "transZh" : tgt === "en" ? "transEn" : "transId"
        );
        if (el) el.value = result || "";
        setStatus(tgt, "完成", false);
      } catch (err) {
        console.warn("[translate]", err);
        setStatus(tgt, "失敗，嘗試後備…", true);
        try {
          const fb = await import("./fallback.js");
          await fb.translate(text, srcLang, tgt);
          setStatus(tgt, "已開 Google", false);
        } catch {
          setStatus(tgt, "失敗", false);
        }
      }
    }
  } catch (err) {
    console.error("[translate] engine", err);
    window.__wvi?.showToast?.("翻譯引擎載入失敗", "error");
  } finally {
    setStatus(srcLang, "", false);
    busy = false;
  }
}

function setStatus(lang, msg, isBusy) {
  const id = lang === "zh" ? "statusZh" : lang === "en" ? "statusEn" : "statusId";
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle("busy", !!isBusy);
}
// ======== [1/1] END ========
