// ======== [1/3] 草稿自動儲存與 10MB 容量提示 (localStorage 防呆 + 最近使用紀錄) ========
import { APP_CONFIG } from "../config.js";
import { showToast } from "../ui/toast.js";

const STORAGE_KEY_DRAFT = "webide_draft_v1";
const STORAGE_KEY_RECENT = "webide_recent_v1";
const STORAGE_KEY_HISTORY = "webide_history_v1";

let autoSaveTimer = null;

export function initDrafts() {
  bindDraftAutoSave();
  bindManualHistoryTrigger();
}

function bindDraftAutoSave() {
  window.addEventListener("app:editor-change", (e) => {
    const file = e.detail?.file;
    const content = e.detail?.content;
    if (!file || typeof content !== "string") return;

    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      saveDraft(file, content);
    }, 800);
  });
}

export function saveDraft(fileId, content) {
  try {
    const allDrafts = loadAllDrafts();
    allDrafts[fileId] = content;
    const serialized = JSON.stringify(allDrafts);
    const sizeBytes = new Blob([serialized]).size;
    const sizeMB = sizeBytes / (1024 * 1024);

    if (sizeMB > APP_CONFIG.LIMITS.DRAFT_STORAGE_WARN_MB) {
      showToast(`草稿容量已達 ${sizeMB.toFixed(2)}MB（超過 10MB 提示），請考慮手動匯出`, "warn", 4000);
    }

    localStorage.setItem(STORAGE_KEY_DRAFT, serialized);
    saveRecentFile(fileId);
    return { ok: true, sizeMB: Number(sizeMB.toFixed(2)) };
  } catch (err) {
    showToast("儲存草稿失敗（可能超出瀏覽器儲存空間）", "error");
    return { ok: false, error: err.message };
  }
}

export function loadAllDrafts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DRAFT);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function loadDraft(fileId) {
  const all = loadAllDrafts();
  return all[fileId] ?? null;
}
// ======== [1/3] END ========

// ======== [2/3] 手動版本歷史管理 (保留最近 5 個快照 + 還原/列表查詢) ========
function bindManualHistoryTrigger() {
  window.addEventListener("app:save-version", (e) => {
    const label = e.detail?.label || `手動快照 ${new Date().toLocaleTimeString()}`;
    saveVersionSnapshot(label);
  });
}

export function saveVersionSnapshot(label = "") {
  try {
    const history = loadVersionHistory();
    const drafts = loadAllDrafts();
    const snapshot = {
      id: `v_${Date.now()}`,
      label,
      timestamp: Date.now(),
      files: { ...drafts },
    };

    history.unshift(snapshot);
    const limited = history.slice(0, APP_CONFIG.LIMITS.HISTORY_LIMIT);
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(limited));
    showToast(`已建立版本快照（保留最近 ${APP_CONFIG.LIMITS.HISTORY_LIMIT} 個）`, "success");
    return snapshot;
  } catch (err) {
    showToast("建立快照失敗", "error");
    return null;
  }
}

export function loadVersionHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.slice(0, APP_CONFIG.LIMITS.HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

export function restoreVersionSnapshot(snapshotId) {
  const history = loadVersionHistory();
  const found = history.find((item) => item.id === snapshotId);
  if (!found) return { ok: false, error: "找不到版本快照" };

  localStorage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(found.files));
  window.dispatchEvent(new CustomEvent("app:draft-restored", {
    detail: { snapshot: found }
  }));
  showToast(`已還原版本：${found.label}`, "info");
  return { ok: true, snapshot: found };
}
// ======== [2/3] END ========

// ======== [3/3] 最近使用紀錄（唔存內容）、清除草稿與匯出 JSON 備份 (完整結構) ========
function saveRecentFile(fileId) {
  try {
    const recent = loadRecentFiles();
    const filtered = recent.filter((r) => r.fileId !== fileId);
    filtered.unshift({ fileId, updatedAt: Date.now() });
    localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(filtered.slice(0, 10)));
  } catch {
    // 忽略配額錯誤
  }
}

export function loadRecentFiles() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECENT);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function clearAllDrafts() {
  localStorage.removeItem(STORAGE_KEY_DRAFT);
  localStorage.removeItem(STORAGE_KEY_RECENT);
  showToast("已清除所有本機草稿", "info");
}

export function exportDraftsAsJSON() {
  const drafts = loadAllDrafts();
  const history = loadVersionHistory();
  return JSON.stringify({ exportedAt: Date.now(), drafts, history }, null, 2);
}
// ======== [3/3] END ========