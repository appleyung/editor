// ======== [1/2] 檔案大小限制檢查（手機 50MB 硬禁、電腦 >50MB 警告、ZIP 解壓限制） ========
import { APP_CONFIG, isMobileDevice } from "../config.js";

export function checkSingleFileLimit(file) {
  if (!file) return { allowed: false, warn: false, reason: "無檔案" };
  const mb = file.size / (1024 * 1024);

  if (isMobileDevice() && mb > APP_CONFIG.LIMITS.MOBILE_UPLOAD_MAX_MB) {
    return {
      allowed: false,
      warn: true,
      reason: `手機上傳上限為 ${APP_CONFIG.LIMITS.MOBILE_UPLOAD_MAX_MB}MB，所選檔案為 ${mb.toFixed(1)}MB，已禁止上傳。`,
    };
  }
  if (!isMobileDevice() && mb > APP_CONFIG.LIMITS.DESKTOP_UPLOAD_WARN_MB) {
    return {
      allowed: true,
      warn: true,
      reason: `檔案大於 ${APP_CONFIG.LIMITS.DESKTOP_UPLOAD_WARN_MB}MB（${mb.toFixed(1)}MB），請留意記憶體用量。`,
    };
  }
  return { allowed: true, warn: false, reason: "" };
}

export function checkZipExtractLimit(uncompressedBytes, isMobile = isMobileDevice()) {
  const mb = uncompressedBytes / (1024 * 1024);
  if (isMobile && mb > APP_CONFIG.LIMITS.ZIP_EXTRACT_MOBILE_MAX_MB) {
    return { allowed: false, warn: true, reason: `手機解壓上限 ${APP_CONFIG.LIMITS.ZIP_EXTRACT_MOBILE_MAX_MB}MB` };
  }
  if (mb > APP_CONFIG.LIMITS.ZIP_EXTRACT_WARN_MB) {
    return { allowed: true, warn: true, reason: `解壓後大於 ${APP_CONFIG.LIMITS.ZIP_EXTRACT_WARN_MB}MB` };
  }
  return { allowed: true, warn: false, reason: "" };
}
// ======== [1/2] END ========

// ======== [2/2] 批量檔案限制檢查與容量格式化 ========
export function checkMultipleFilesLimit(files = []) {
  const results = [];
  for (const file of files) {
    const res = checkSingleFileLimit(file);
    results.push({ name: file.name, sizeMB: Number((file.size / (1024 * 1024)).toFixed(2)), ...res });
  }
  return results;
}

export function formatFileSizeMB(bytes) {
  return `${(Number(bytes || 0) / (1024 * 1024)).toFixed(2)} MB`;
}
// ======== [2/2] END ========
