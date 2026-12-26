// ======== [1/3] 翻譯管理器初始化、三語方格雙向綁定與 2 秒 Debounce ========
import { APP_CONFIG } from "../config.js";
import { showToast } from "../ui/toast.js";

const translateState = {
  activeEngine: "transformers", // "transformers" | "onnx"
  timer: null,
  isTranslating: false,
};

export function initTranslateManager() {
  bindThreeBoxes();
  bindEngineToggle();
  window.addEventListener("app:translate-engine-change", (e) => {
    translateState.activeEngine = e.detail?.engine || "transformers";
  });
}

function bindThreeBoxes() {
  const zh = document.getElementById("txtZh");
  const en = document.getElementById("txtEn");
  const id = document.getElementById("txtId");
  if (!zh || !en || !id) return;

  zh.addEventListener("input", () => scheduleTranslate("zh", zh.value));
  en.addEventListener("input", () => scheduleTranslate("en", en.value));
  id.addEventListener("input", () => scheduleTranslate("id", id.value));
}

function scheduleTranslate(sourceLang, text) {
  clearTimeout(translateState.timer);
  const statusEl = document.getElementById("translateStatus");
  if (!text || !text.trim()) {
    if (statusEl) {
      statusEl.textContent = "待命（停手 2 秒後翻譯）";
      statusEl.dataset.state = "idle";
    }
    return;
  }
  if (statusEl) {
    statusEl.textContent = "等待輸入停止（2 秒後翻譯）...";
    statusEl.dataset.state = "translating";
  }
  translateState.timer = setTimeout(() => {
    runTranslate(sourceLang, text);
  }, APP_CONFIG.LIMITS.TRANSLATE_DEBOUNCE_MS);
}

// ======== [2/3] 三層翻譯後備：Transformers.js -> ONNX Runtime Web -> Google iframe ========
async function runTranslate(sourceLang, text) {
  if (translateState.isTranslating) return;
  translateState.isTranslating = true;
  const statusEl = document.getElementById("translateStatus");
  if (statusEl) {
    statusEl.innerHTML = '<span class="translate-spinner"></span>翻譯中...';
    statusEl.dataset.state = "translating";
  }

  try {
    const result = await translateWithFallback(sourceLang, text);
    applyTranslatedOutput(sourceLang, result);
    if (statusEl) {
      statusEl.textContent = `翻譯完成（引擎：${result.engine}）`;
      statusEl.dataset.state = "done";
    }
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = `翻譯失敗：${err.message}`;
      statusEl.dataset.state = "error";
    }
    showToast("翻譯失敗，已切換後備方案", "warn");
  } finally {
    translateState.isTranslating = false;
  }
}

async function translateWithFallback(sourceLang, text) {
  try {
    const mod = translateState.activeEngine === "onnx"
      ? await import("./onnxEngine.js")
      : await import("./transformersEngine.js");
    const fn = translateState.activeEngine === "onnx" ? mod.translateWithOnnx : mod.translateWithTransformers;
    return await fn(sourceLang, text);
  } catch (err) {
    try {
      const mod = translateState.activeEngine === "onnx"
        ? await import("./transformersEngine.js")
        : await import("./onnxEngine.js");
      const fn = translateState.activeEngine === "onnx" ? mod.translateWithTransformers : mod.translateWithOnnx;
      return await fn(sourceLang, text);
    } catch {
      const fb = await import("./fallback.js");
      return await fb.translateWithGoogleFallback(sourceLang, text);
    }
  }
}
// ======== [2/3] END ========

// ======== [3/3] 輸出套用、引擎切換提示與狀態查詢 ========
function applyTranslatedOutput(sourceLang, result) {
  const map = {
    zh: ["txtEn", "txtId"],
    en: ["txtZh", "txtId"],
    id: ["txtZh", "txtEn"],
  };
  const targets = map[sourceLang] || [];
  if (result.outputs) {
    Object.entries(result.outputs).forEach(([lang, text]) => {
      const elId = lang === "zh" ? "txtZh" : lang === "en" ? "txtEn" : "txtId";
      const el = document.getElementById(elId);
      if (el) el.value = text;
    });
  } else if (targets.length > 0 && result.text) {
    const el = document.getElementById(targets[0]);
    if (el) el.value = result.text;
  }
}

function bindEngineToggle() {
  const btn = document.getElementById("btnEngineToggle");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const next = translateState.activeEngine === "transformers" ? "onnx" : "transformers";
    try {
      const mod = next === "onnx"
        ? await import("./onnxEngine.js")
        : await import("./transformersEngine.js");
      const confirmFn = next === "onnx" ? mod.requestOnnxEngineSwitch : mod.requestTransformersEngineSwitch;
      if (typeof confirmFn === "function") {
        await confirmFn();
      }
      translateState.activeEngine = next;
      btn.textContent = next === "onnx" ? "切換 Transformers.js" : "切換 ONNX 引擎";
      btn.classList.toggle("active-onnx", next === "onnx");
    } catch (err) {
      showToast(err.message || "引擎切換失敗", "warn");
    }
  });
}

export function getTranslateState() {
  return { activeEngine: translateState.activeEngine, isTranslating: translateState.isTranslating };
}
// ======== [3/3] END ========
