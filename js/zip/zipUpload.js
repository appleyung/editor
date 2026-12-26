// ======== [1/3] ZIP 上傳初始化、內容清單顯示與選擇打開檔案 ========
import { APP_CONFIG, isMobileDevice } from "../config.js";
import { showToast } from "../ui/toast.js";
import { promptPasswordModal } from "../ui/modal.js";
import { startIndeterminateProgress, stopIndeterminateProgress } from "../ui/progress.js";

const zipState = {
  entries: [],
  zipReader: null,
  password: null, // 不記住密碼
};

export function initZipUpload() {
  bindZipPanelEvents();
  window.addEventListener("app:zip-upload", (e) => {
    const file = e.detail?.file;
    if (file) handleZipFile(file);
  });
}

async function handleZipFile(file) {
  try {
    if (!window.zip || !window.zip.ZipReader) {
      showToast("未載入 vendor/zip-js/zip.min.js", "error");
      return;
    }
    startIndeterminateProgress("讀取 ZIP 內容...");
    const reader = new window.zip.ZipReader(new window.zip.BlobReader(file));
    const entries = await reader.getEntries();
    zipState.zipReader = reader;
    zipState.entries = entries;
    zipState.password = null;
    renderZipContentList(entries, file.name);
    stopIndeterminateProgress();
  } catch (err) {
    stopIndeterminateProgress();
    showToast(`讀取 ZIP 失敗：${err.message}`, "error");
  }
}
// ======== [1/3] END ========

// ======== [2/3] ZIP 清單渲染、大小警告（手機 200MB / >30MB）與解壓防護 ========
function renderZipContentList(entries, zipName = "") {
  const list = document.getElementById("zipContentList");
  if (!list) return;
  list.innerHTML = "";

  const totalBytes = entries.reduce((sum, en) => sum + (en.uncompressedSize || 0), 0);
  const totalMB = totalBytes / (1024 * 1024);
  const maxMB = isMobileDevice() ? APP_CONFIG.LIMITS.ZIP_EXTRACT_MOBILE_MAX_MB : Infinity;

  if (totalMB > maxMB) {
    const err = document.createElement("div");
    err.className = "zip-error-banner";
    err.textContent = `解壓後總大小約 ${totalMB.toFixed(1)}MB，超過手機上限 ${maxMB}MB，已禁止解壓。`;
    list.appendChild(err);
    return;
  }
  if (totalMB > APP_CONFIG.LIMITS.ZIP_EXTRACT_WARN_MB) {
    const warn = document.createElement("div");
    warn.className = "zip-warning-banner";
    warn.textContent = `提示：解壓後總大小約 ${totalMB.toFixed(1)}MB（超過 30MB），請留意記憶體用量。`;
    list.appendChild(warn);
  }

  entries.forEach((entry) => {
    if (entry.directory) return;
    const safeName = entry.filename.replace(/\.\.\//g, "");
    const item = document.createElement("div");
    item.className = "zip-file-item";

    const info = document.createElement("div");
    info.className = "zip-file-info";
    const nameEl = document.createElement("span");
    nameEl.className = "zip-file-name";
    nameEl.textContent = safeName;
    const metaEl = document.createElement("span");
    metaEl.className = "zip-file-meta";
    metaEl.textContent = `${(entry.uncompressedSize / 1024).toFixed(1)} KB`;
    info.append(nameEl, metaEl);

    const actions = document.createElement("div");
    actions.className = "zip-file-actions";
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "zip-open-btn";
    openBtn.textContent = "打開";
    openBtn.addEventListener("click", () => openZipEntry(entry));
    actions.appendChild(openBtn);

    item.append(info, actions);
    list.appendChild(item);
  });
}
// ======== [2/3] END ========

// ======== [3/3] 加密 ZIP 密碼輸入（不記住）、解壓讀取與事件派發 ========
async function openZipEntry(entry) {
  try {
    let data;
    try {
      data = await entry.getData(new window.zip.TextWriter(), { password: zipState.password });
    } catch (err) {
      if (/password/i.test(err.message || "")) {
        promptPasswordModal({
          title: "ZIP 已加密",
          message: "請輸入密碼解壓（基於私隱，唔會記住密碼）：",
          onConfirm: async (pwd) => {
            try {
              zipState.password = pwd;
              const text = await entry.getData(new window.zip.TextWriter(), { password: pwd });
              dispatchOpenedZipFile(entry.filename, text);
            } catch {
              showToast("密碼錯誤或解壓失敗", "error");
            }
          },
        });
        return;
      }
      throw err;
    }
    dispatchOpenedZipFile(entry.filename, data);
  } catch (err) {
    showToast(`解壓失敗：${err.message}`, "error");
  }
}

function dispatchOpenedZipFile(filename, content) {
  window.dispatchEvent(new CustomEvent("app:zip-file-opened", {
    detail: { filename, content },
  }));
  showToast(`已打開：${filename}`, "success", 1500);
}

function bindZipPanelEvents() {
  const list = document.getElementById("zipContentList");
  if (list && !list.textContent.trim()) {
    const empty = document.createElement("div");
    empty.className = "zip-empty";
    empty.textContent = "尚未上傳 ZIP 檔案";
    list.appendChild(empty);
  }
}
// ======== [3/3] END ========
