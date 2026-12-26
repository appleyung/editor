// ======== [1/2] localStorage 安全封裝、容量檢查與最近使用紀錄 ========
import { APP_CONFIG } from "../config.js";

export function safeGetJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSetJSON(key, value) {
  try {
    const str = JSON.stringify(value);
    if (new Blob([str]).size > APP_CONFIG.LIMITS.DRAFT_STORAGE_WARN_MB * 1024 * 1024) {
      return { ok: false, reason: "超過 10MB 草稿提示上限" };
    }
    localStorage.setItem(key, str);
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

export function removeStorageKey(key) {
  try { localStorage.removeItem(key); } catch {}
}
// ======== [1/2] END ========

// ======== [2/2] 儲存空間估算與最近檔案查詢 ========
export function getLocalStorageUsageMB() {
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const v = localStorage.getItem(k) || "";
    total += (k.length + v.length) * 2;
  }
  return Number((total / (1024 * 1024)).toFixed(3));
}

export function getRecentFilesList() {
  return safeGetJSON("webide_recent_v1", []);
}
// ======== [2/2] END ========
