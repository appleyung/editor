// ======== [1/1] ZIP Export with AES password ========
/**
 * Uses @zip.js/zip.js from CDN. Supports AES encryption when password set.
 */
export async function exportZip(files, { password = null, filename = "export.zip" } = {}) {
  const zipjs = await import("https://cdn.jsdelivr.net/npm/@zip.js/zip.js@2.7.54/+esm");
  const { BlobWriter, TextReader, ZipWriter, Uint8ArrayReader } = zipjs;

  // Configure workers if available
  try {
    zipjs.configure({ useWebWorkers: false });
  } catch {}

  const writer = new ZipWriter(new BlobWriter("application/zip"), {
    password: password || undefined,
    encryptionStrength: password ? 3 : undefined, // AES-256
  });

  for (const [name, data] of Object.entries(files)) {
    if (typeof data === "string") {
      await writer.add(name, new TextReader(data), {
        password: password || undefined,
        encryptionStrength: password ? 3 : undefined,
      });
    } else if (data instanceof Blob || data instanceof Uint8Array) {
      const reader = data instanceof Uint8Array
        ? new Uint8ArrayReader(data)
        : new zipjs.BlobReader(data);
      await writer.add(name, reader, {
        password: password || undefined,
        encryptionStrength: password ? 3 : undefined,
      });
    }
  }

  const blob = await writer.close();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  window.__wvi?.showToast?.(
    password ? "已匯出加密 ZIP（AES）" : "已匯出 ZIP",
    "success"
  );
  return blob;
}
// ======== [1/1] END ========
