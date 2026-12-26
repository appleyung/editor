// ======== [1/3] 快捷鍵模組初始化、平台差異判斷與一覽提示 (桌面顯示 / 手機 2 秒可點擊執行) ========
import { SHORTCUTS, APP_CONFIG, isMobileDevice } from "../config.js";
import { showShortcutToast } from "./toast.js";

let shortcutMap = null;

export function initShortcuts() {
  buildShortcutMap();
  bindGlobalKeydown();
  bindShortcutButton();
}

function buildShortcutMap() {
  shortcutMap = new Map();
  SHORTCUTS.forEach((item) => {
    const normalized = normalizeCombo(item.keys);
    shortcutMap.set(normalized, item);
  });
}

function normalizeCombo(keys) {
  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  return keys
    .replace(/Ctrl\/Cmd/gi, isMac ? "Meta" : "Control")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export function getAllShortcuts() {
  return SHORTCUTS;
}
// ======== [1/3] END ========

// ======== [2/3] 全域鍵盤事件監聽與動作分派 (處理 Ctrl/Cmd+1..9 / W / F5 / Shift+P 等) ========
function bindGlobalKeydown() {
  window.addEventListener("keydown", (e) => {
    if (isTypingInInput(e.target)) {
      // 只放行 Esc、F5、Ctrl/Cmd+S 等全域鍵
      const allowInInput = ["Escape", "F5"];
      const isSave = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s";
      if (!allowInInput.includes(e.key) && !isSave) return;
    }

    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    if (e.key === "F5") {
      e.preventDefault();
      dispatchShortcutAction("runTest");
      return;
    }
    if (e.key === "Escape") {
      dispatchShortcutAction("closeModal");
      return;
    }
    if (mod && e.shiftKey && key === "p") {
      e.preventDefault();
      dispatchShortcutAction("commandPalette");
      return;
    }
    if (mod && !e.shiftKey) {
      if (key === "s") { e.preventDefault(); dispatchShortcutAction("saveOrExport"); return; }
      if (key === "o") { e.preventDefault(); dispatchShortcutAction("openFile"); return; }
      if (key === "f") { e.preventDefault(); dispatchShortcutAction("search"); return; }
      if (key === "h") { e.preventDefault(); dispatchShortcutAction("replace"); return; }
      if (key === "z") { e.preventDefault(); dispatchShortcutAction("undo"); return; }
      if (key === "y") { e.preventDefault(); dispatchShortcutAction("redo"); return; }
      if (key === "/") { e.preventDefault(); dispatchShortcutAction("toggleComment"); return; }
      if (key === "b") { e.preventDefault(); dispatchShortcutAction("format"); return; }
      if (key === "d") { e.preventDefault(); dispatchShortcutAction("selectNextMatch"); return; }
      if (key === "w") { e.preventDefault(); dispatchShortcutAction("closeTab"); return; }
      if (/^[1-9]$/.test(key)) {
        e.preventDefault();
        dispatchShortcutAction("switchTab", { index: Number(key) - 1 });
        return;
      }
    }
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      dispatchShortcutAction("moveLine", { direction: e.key === "ArrowUp" ? -1 : 1 });
    }
  });
}

function isTypingInInput(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}
// ======== [2/3] END ========

// ======== [3/3] 動作事件派發、快捷鍵按鈕與手機 2 秒內點擊執行封裝 ========
function dispatchShortcutAction(action, extra = {}) {
  const meta = shortcutMap.get(normalizeCombo(
    SHORTCUTS.find((s) => s.action === action)?.keys || ""
  ));
  window.dispatchEvent(new CustomEvent("app:shortcut", {
    detail: { action, label: meta?.label || action, ...extra },
  }));
}

function bindShortcutButton() {
  const btn = document.getElementById("btnShortcuts");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const summary = SHORTCUTS.slice(0, 8).map((s) => `${s.keys} ${s.label}`).join("｜");
    if (isMobileDevice()) {
      showShortcutToast("點擊開啟完整快捷鍵清單", () => {
        window.dispatchEvent(new CustomEvent("app:open-shortcuts-list"));
      }, APP_CONFIG.LIMITS.SHORTCUT_TOAST_MS);
    } else {
      showShortcutToast(summary, null, APP_CONFIG.LIMITS.SHORTCUT_TOAST_MS);
    }
  });
}

export function triggerShortcutByAction(action, extra = {}) {
  dispatchShortcutAction(action, extra);
}
// ======== [3/3] END ========