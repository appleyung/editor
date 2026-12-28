// ======== [1/2] Transformers.js Engine ========
/**
 * Xenova Transformers.js via CDN.
 * Models: Xenova/opus-mt-zh-en, Xenova/opus-mt-en-id (~300MB each first time)
 * Cached by browser Cache API / IndexedDB after first download.
 */
let translatorCache = {}; // key: "zh-en" -> pipeline
let loading = null;

const MODEL_MAP = {
  "zh-en": "Xenova/opus-mt-zh-en",
  "en-zh": "Xenova/opus-mt-zh-en", // same model, reverse via task if needed
  "en-id": "Xenova/opus-mt-en-id",
  "id-en": "Xenova/opus-mt-en-id",
};

// For zh↔id we go via English as pivot
function route(from, to) {
  if (from === to) return [];
  const direct = `${from}-${to}`;
  if (MODEL_MAP[direct]) return [{ from, to, model: MODEL_MAP[direct] }];
  // pivot through en
  if (from !== "en" && to !== "en") {
    return [
      { from, to: "en", model: MODEL_MAP[`${from}-en`] || MODEL_MAP[`en-${from}`] },
      { from: "en", to, model: MODEL_MAP[`en-${to}`] || MODEL_MAP[`${to}-en`] },
    ];
  }
  return [{ from, to, model: MODEL_MAP[direct] }];
}

async function getPipeline(modelId) {
  if (translatorCache[modelId]) return translatorCache[modelId];
  const { pipeline, env } = await import(
    "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2"
  );
  // Use browser cache; allow local models path if present
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const p = await pipeline("translation", modelId, {
    progress_callback: (data) => {
      if (data.status === "progress" && data.progress != null) {
        const pct = Math.round(data.progress);
        window.__wvi?.showToast?.(`模型下載中 ${pct}%…`, "info", 1200);
      }
    },
  });
  translatorCache[modelId] = p;
  return p;
}

export async function ensureLoaded(from, to) {
  const steps = route(from, to);
  if (!steps.length) return true;

  // Estimate size warning once
  if (!sessionStorage.getItem("wvi_tf_warned")) {
    const ok = confirm(
      "首次使用翻譯需下載機器翻譯模型（每個約 60–300 MB，之後會快取）。\n" +
      "會消耗流量，確定繼續？"
    );
    if (!ok) return false;
    sessionStorage.setItem("wvi_tf_warned", "1");
  }

  for (const s of steps) {
    if (!s.model) {
      console.warn("[tf] no model for", s.from, s.to);
      return false;
    }
    await getPipeline(s.model);
  }
  return true;
}
// ======== [1/2] END ========

// ======== [2/2] Translate API ========
export async function translate(text, from, to) {
  if (!text?.trim()) return "";
  if (from === to) return text;

  const steps = route(from, to);
  if (!steps.length || steps.some((s) => !s.model)) {
    throw new Error(`不支援的語言對：${from}→${to}`);
  }

  let current = text;
  for (const s of steps) {
    const pipe = await getPipeline(s.model);
    // opus-mt models use src_lang/tgt sometimes; pipeline handles default
    const out = await pipe(current, {
      src_lang: s.from === "zh" ? "zh" : s.from,
      tgt_lang: s.to === "zh" ? "zh" : s.to,
      max_new_tokens: 512,
    });
    current = Array.isArray(out)
      ? (out[0]?.translation_text || out[0]?.generated_text || String(out[0]))
      : (out?.translation_text || String(out));
  }
  return current;
}
// ======== [2/2] END ========
