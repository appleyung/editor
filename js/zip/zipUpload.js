// ======== [1/1] ZIP Upload & Browse ========
import { UPLOAD_LIMITS } from "../config.js";

let lastEntries = [];

export function init() {
  const input = document.getElementById("zipFileInput");
  const list = document.getElementById("zipList");
  input?.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    await openZip(file, list);
  });
}

export async function openZip(file, listEl) {
  const isMobile = window.matchMedia("(max-width: 768px)").matches;
  const mb = file.size / (1024 * 1024);
  if (isMobile && mb > UPLOAD_LIMITS.zipMobileMaxMB) {
    window.__wvi?.showToast?.(`手機解壓上限 ${UPLOAD_LIMITS.zipMobileMaxMB}MB`, "error");
    return;
  }
  if (mb > UPLOAD_LIMITS.zipWarnMB) {
    window.__wvi?.showToast?.(`檔案 ${mb.toFixed(1)}MB，請注意記憶體`, "info");
  }

  const list = listEl || document.getElementById("zipList");
  if (list) list.innerHTML = "<p style='font-size:13px;color:var(--text-muted)'>讀取中…</p>";

  try {
    const zipjs = await import("https://cdn.jsdelivr.net/npm/@zip.js/zip.js@2.7.54/+esm");
    const { ZipReader, BlobReader, TextWriter, Uint8ArrayWriter } = zipjs;
    try { zipjs.configure({ useWebWorkers: false }); } catch {}

    let password = undefined;
    // Try open; if encrypted, ask password
    let reader = new ZipReader(new BlobReader(file), { password });
    let entries;
    try {
      entries = await reader.getEntries();
    } catch (e) {
      // might need password
      password = prompt("此 ZIP 已加密，請輸入密碼（不會記住）：") || "";
      if (!password) {
        if (list) list.innerHTML = "<p>已取消</p>";
        return;
      }
      await reader.close().catch(() => {});
      reader = new ZipReader(new BlobReader(file), { password });
      entries = await reader.getEntries();
    }

    lastEntries = entries;
    if (!list) return;
    list.innerHTML = "";
    if (!entries.length) {
      list.innerHTML = "<p style='color:var(--text-muted)'>ZIP 是空的</p>";
      return;
    }

    for (const entry of entries) {
      const div = document.createElement("div");
      div.className = "zip-entry";
      const size = entry.uncompressedSize
        ? (entry.uncompressedSize < 1024
          ? entry.uncompressedSize + " B"
          : (entry.uncompressedSize / 1024).toFixed(1) + " KB")
        : "";
      div.innerHTML = `
        <span class="icon">${entry.directory ? "📁" : "📄"}</span>
        <span class="name">${entry.filename}</span>
        <span class="size">${size}</span>
      `;
      if (!entry.directory) {
        div.style.cursor = "pointer";
        div.title = "點擊開啟到編輯器";
        div.addEventListener("click", async () => {
          try {
            const writer = new TextWriter("utf-8");
            const text = await entry.getData(writer, { password });
            // map to known files if name matches
            const base = entry.filename.split("/").pop();
            const map = {
              "index.html": "html", "style.css": "css",
              "script1.js": "js1", "script2.js": "js2", "script3.js": "js3",
              "main.py": "py",
            };
            const id = map[base];
            if (id && window.__wvi?.editor?.setContent) {
              window.__wvi.editor.setContent(id, text);
              window.__wvi?.showToast?.(`已載入 ${base}`, "success");
              // switch tab
              document.querySelector(`.file-tab[data-file-id="${id}"]`)?.click();
            } else {
              // download
              const blob = new Blob([text], { type: "text/plain" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = base;
              a.click();
              URL.revokeObjectURL(a.href);
            }
          } catch (err) {
            window.__wvi?.showToast?.("解壓失敗：" + err.message, "error");
          }
        });
      }
      list.appendChild(div);
    }
    await reader.close();
  } catch (err) {
    console.error(err);
    if (list) {
      list.innerHTML = `<p style="color:var(--danger)">無法讀取 ZIP：${err.message}</p>`;
    }
    window.__wvi?.showToast?.("ZIP 讀取失敗", "error");
  }
}
// ======== [1/1] END ========
