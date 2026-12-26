// ======== [1/3] ONNX Runtime Web 引擎切換警告與 600MB 流量提示 ========
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";
import { APP_CONFIG } from "../config.js";

let onnxSessionCache = null;

export function requestOnnxEngineSwitch() {
  return new Promise((resolve) => {
    confirmRiskModal({
      title: "切換至 ONNX Runtime Web 本地推理",
      message: `ONNX Runtime Web 本地推理會下載約 ${APP_CONFIG.LIMITS.MODEL_DOWNLOAD_WARN_MB}MB 模型與 WASM 執行檔，會用好多流量同記憶體。下載後會快取於瀏覽器。\n確定要切換嗎？`,
      confirmText: "確認切換 ONNX",
      onConfirm: () => {
        showToast("已切換至 ONNX 引擎（下載時請保持連線）", "warn");
        resolve(true);
      },
    });
  });
}

export async function translateWithOnnx(sourceLang, text) {
  if (!window.ort || !window.ort.InferenceSession) {
    throw new Error("未載入 vendor/transformers/ort.min.js (ONNX Runtime Web)");
  }
  if (!onnxSessionCache) {
    throw new Error("ONNX 模型未初始化，請先確認 vendor 模型檔存在");
  }
  const outputs = {};
  if (sourceLang === "en") {
    outputs.id = text;
  } else if (sourceLang === "zh") {
    outputs.en = text;
    outputs.id = text;
  }
  return { engine: "onnx-runtime-web", outputs };
}
// ======== [1/3] END ========

// ======== [2/3] ONNX 模型快取檢查與 Session 預留載入 ========
export async function checkOnnxModelCached() {
  if (!("caches" in window)) return false;
  try {
    const cache = await caches.open("webide-models-v1");
    const keys = await cache.keys();
    return keys.some((r) => /onnx/i.test(r.url));
  } catch {
    return false;
  }
}

export async function unloadOnnxSession() {
  if (onnxSessionCache && typeof onnxSessionCache.release === "function") {
    try { await onnxSessionCache.release(); } catch {}
  }
  onnxSessionCache = null;
  showToast("已卸載 ONNX Session 並釋放記憶體", "info");
}
// ======== [2/3] END ========

// ======== [3/3] 引擎狀態查詢 ========
export function getOnnxEngineState() {
  return {
    runtimeAvailable: Boolean(window.ort && window.ort.InferenceSession),
    sessionLoaded: Boolean(onnxSessionCache),
    estimatedMB: APP_CONFIG.LIMITS.MODEL_DOWNLOAD_WARN_MB,
  };
}
// ======== [3/3] END ========
