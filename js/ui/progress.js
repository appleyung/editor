// ======== [1/3] 進度條元件建立與初始化 (支援大檔案上傳、模型下載與 WASM 載入) ========
let activeProgressEl = null;

export function initProgress() {
  if (document.getElementById("globalProgressBar")) return;
  const wrap = document.createElement("div");
  wrap.id = "globalProgressBar";
  wrap.setAttribute("role", "progressbar");
  wrap.setAttribute("aria-valuemin", "0");
  wrap.setAttribute("aria-valuemax", "100");
  wrap.setAttribute("aria-valuenow", "0");
  wrap.style.cssText = `
    position: fixed; top: var(--safe-top); left: 0; right: 0;
    height: 4px; background: var(--card-bd); z-index: 9800;
    display: none; overflow: hidden; pointer-events: none;
  `;

  const fill = document.createElement("div");
  fill.id = "globalProgressFill";
  fill.style.cssText = `
    height: 100%; width: 0%; background: var(--pri);
    transition: width 0.15s ease;
  `;
  wrap.appendChild(fill);
  document.body.appendChild(wrap);
}

export function showProgress(percent = 0, label = "") {
  initProgress();
  const bar = document.getElementById("globalProgressBar");
  const fill = document.getElementById("globalProgressFill");
  if (!bar || !fill) return;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  bar.style.display = "block";
  bar.setAttribute("aria-valuenow", String(Math.round(clamped)));
  bar.setAttribute("aria-label", label || "處理進度");
  fill.style.width = `${clamped}%`;
}

export function updateProgress(percent, label = "") {
  showProgress(percent, label);
}

export function hideProgress() {
  const bar = document.getElementById("globalProgressBar");
  if (!bar) return;
  bar.style.display = "none";
  bar.setAttribute("aria-valuenow", "0");
}
// ======== [1/3] END ========

// ======== [2/3] 檔案讀取與 ZIP 解壓進度封裝 (20MB/50MB/200MB 限制提示用) ========
export function trackFileRead(file, onProgress) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("無檔案"));
      return;
    }
    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === "function") {
        const pct = (e.loaded / e.total) * 100;
        onProgress(pct, file.name);
      }
    };
    reader.onload = () => {
      if (typeof onProgress === "function") onProgress(100, file.name);
      resolve(reader.result);
    };
    reader.onerror = () => reject(reader.error || new Error("讀取失敗"));
    reader.readAsArrayBuffer(file);
  });
}

export function trackZipExtract(totalEntries, onProgress) {
  let done = 0;
  const total = Math.max(1, Number(totalEntries) || 1);
  return {
    step(label = "") {
      done += 1;
      const pct = Math.min(100, (done / total) * 100);
      updateProgress(pct, label || `解壓中 (${done}/${total})`);
    },
    finish() {
      updateProgress(100, "解壓完成");
      hideProgress();
    },
    fail(err) {
      hideProgress();
      throw err;
    },
  };
}
// ======== [2/3] END ========

// ======== [3/3] 模型／WASM 下載進度與不確定進度動畫 (Transformers / ONNX / Pyodide) ========
export function trackFetchDownload(url, onProgress) {
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error(`下載失敗: ${res.status}`);
    const total = Number(res.headers.get("content-length")) || 0;
    if (!res.body || !total) {
      return res.arrayBuffer();
    }
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;

    const pump = () =>
      reader.read().then(({ done, value }) => {
        if (done) {
          const merged = new Uint8Array(received);
          let offset = 0;
          chunks.forEach((c) => {
            merged.set(c, offset);
            offset += c.length;
          });
          if (typeof onProgress === "function") onProgress(100, received, total);
          return merged.buffer;
        }
        chunks.push(value);
        received += value.length;
        if (typeof onProgress === "function") {
          onProgress((received / total) * 100, received, total);
        }
        return pump();
      });

    return pump();
  });
}

export function startIndeterminateProgress(label = "載入中...") {
  initProgress();
  const bar = document.getElementById("globalProgressBar");
  const fill = document.getElementById("globalProgressFill");
  if (!bar || !fill) return;
  bar.style.display = "block";
  bar.setAttribute("aria-label", label);
  fill.style.width = "40%";
  fill.style.transition = "none";
  let pos = -40;
  const timer = setInterval(() => {
    pos += 5;
    if (pos > 100) pos = -40;
    fill.style.transform = `translateX(${pos}%)`;
  }, 50);

  bar._stopIndeterminate = () => {
    clearInterval(timer);
    fill.style.transform = "";
    fill.style.transition = "width 0.15s ease";
    bar._stopIndeterminate = null;
  };
}

export function stopIndeterminateProgress() {
  const bar = document.getElementById("globalProgressBar");
  if (bar && typeof bar._stopIndeterminate === "function") {
    bar._stopIndeterminate();
  }
  hideProgress();
}
// ======== [3/3] END ========