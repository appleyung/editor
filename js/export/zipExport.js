// ======== [1/2] ZIP 打包輸出（支援密碼 AES 選項、預設唔加密） ========
import { showToast } from "../ui/toast.js";
import { getAllFiles } from "../editor/editorManager.js";

export async function exportFilesToZip(files = [], options = {}) {
  const { password = "", filename = "project.zip" } = options;
  if (!window.zip || !window.zip.ZipWriter) {
    showToast("未載入 vendor/zip-js/zip.min.js", "error");
    return null;
  }

  try {
    const writer = new window.zip.ZipWriter(new window.zip.BlobWriter("application/zip"));
    const list = files.length > 0 ? files : Object.entries(getAllFiles()).map(([k, v]) => ({
      filename: `${k}.txt`, content: v,
    }));

    for (const f of list) {
      const data = new window.TextReader(String(f.content ?? ""));
      await writer.add(f.filename, data, {
        password: password || undefined,
        encryptionStrength: password ? 3 : 0,
      });
    }
    return await writer.close();
  } catch (err) {
    showToast(`ZIP 打包失敗：${err.message}`, "error");
    return null;
  }
}
// ======== [1/2] END ========

// ======== [2/2] 預設唔加密檢查與一鍵匯出專案 ZIP ========
export async function exportProjectZipWithPrompt(password = "") {
  const ok = await exportFilesToZip([], { password });
  if (ok) showToast(password ? "已匯出加密 ZIP" : "已匯出 ZIP（無加密）", "success");
  return ok;
}

export function isZipEncryptionEnabled(password) {
  return Boolean(password && password.length > 0);
}
// ======== [2/2] END ========
