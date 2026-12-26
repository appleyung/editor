// ======== [1/3] Transformers.js 引擎初始化、模型大小估算與下載確認 ========
import { VENDOR_PATHS, APP_CONFIG } from "../config.js";
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";
import { startIndeterminateProgress, stopIndeterminateProgress } from "../ui/progress.js";

const MODEL_CACHE_NAME = "webide-models-v1";
const MODELS = {
  zhEn: { id: "Xenova/opus-mt-zh-en", path: `${VENDOR_PATHS.MODEL_ZH_EN}`, sizeMB: 300 },
  enId: { id: "Xenova/opus-mt-en-id", path: `${VENDOR_PATHS.MODEL_EN_ID}`, sizeMB: 300 },
};

let pipelineCache = {};

export async function isModelCached(modelKey) {
  if (!("caches" in window)) return false;
  try {
    const cache = await caches.open(MODEL_CACHE_NAME);
    const keys = await cache.keys();
    return keys.some((req) => req.url.includes(modelKey));
  } catch {
    return false;
  }
}

export async function requestTransformersEngineSwitch() {
  return new Promise((resolve) => {
    confirmRiskModal({
      title: "切換至 Transformers.js 本地推理",
      message: `需要下載約 ${MODELS.zhEn.sizeMB + MODELS.enId.sizeMB}MB 翻譯模型（中→英、英→印尼），首次下載會用較多流量；下載後會快取於瀏覽器，下次免重新下載。`,
      confirmText: "確認並載入 Transformers.js",
      onConfirm: () => resolve(true),
    });
  });
}
// ======== [1/3] END ========

// ======== [2/3] 下載前計算模型大小、Cache API 快取與 Pipeline 載入 ========
async function getModelSizeMB(key) {
  const cached = await isModelCached(MODELS[key].id);
  if (cached) return 0;
  return MODELS[key].sizeMB;
}

async function ensurePipeline(modelKey) {
  if (pipelineCache[modelKey]) return pipelineCache[modelKey];
  const sizeMB = await getModelSizeMB(modelKey);
  if (sizeMB > 0) {
    const ok = await new Promise((resolve) => {
      confirmRiskModal({
        title: `下載翻譯模型 (${modelKey})`,
        message: `預計下載約 ${sizeMB}MB（總共約 600MB），會使用大量流量。下載後會存入 Cache API，下次唔使再下載。`,
        confirmText: "開始下載",
        onConfirm: () => resolve(true),
      });
    });
    if (!ok) throw new Error("使用者取消下載模型");
  }

  if (!window.transformers || !window.transformers.pipeline) {
    throw new Error("未載入 vendor/transformers/transformers.min.js");
  }

  startIndeterminateProgress(`載入模型 ${modelKey}...`);
  try {
    const pipe = await window.transformers.pipeline("translation", MODELS[modelKey].id, {
      quantized: true,
    });
    pipelineCache[modelKey] = pipe;
    return pipe;
  } finally {
    stopIndeterminateProgress();
  }
}

export async function translateWithTransformers(sourceLang, text) {
  const tasks = [];
  if (sourceLang === "zh") tasks.push("zhEn", "enId");
  if (sourceLang === "en") tasks.push("enId");
  if (sourceLang === "id") tasks.push("zhEn");

  const outputs = {};
  if (sourceLang === "zh") {
    const zhEnPipe = await ensurePipeline("zhEn");
    const resEn = await zhEnPipe(text);
    const enText = resEn?.[0]?.translation_text || resEn?.translation_text || "";
    outputs.en = enText;
    const enIdPipe = await ensurePipeline("enId");
    const resId = await enIdPipe(enText);
    outputs.id = resId?.[0]?.translation_text || resId?.translation_text || "";
  } else if (sourceLang === "en") {
    const enIdPipe = await ensurePipeline("enId");
    const resId = await enIdPipe(text);
    outputs.id = resId?.[0]?.translation_text || resId?.translation_text || "";
  } else {
    showToast("印尼文→其他語言需經英文中轉或 ONNX 模型", "info");
  }
  return { engine: "transformers.js", outputs };
}
// ======== [2/3] END ========

// ======== [3/3] 模型快取查詢與清理介面 ========
export async function getTransformersCacheStatus() {
  const zhEn = await isModelCached(MODELS.zhEn.id);
  const enId = await isModelCached(MODELS.enId.id);
  return { zhEn, enId, totalCachedMB: (zhEn ? 300 : 0) + (enId ? 300 : 0) };
}

export async function clearTransformersCache() {
  if (!("caches" in window)) return false;
  try {
    await caches.delete(MODEL_CACHE_NAME);
    pipelineCache = {};
    showToast("已清除翻譯模型快取", "info");
    return true;
  } catch {
    return false;
  }
}
// ======== [3/3] END ========
