// ======== [1/1] Upload Limits ========
import { UPLOAD_LIMITS } from "../config.js";

export function checkLimit(file) {
  const mb = file.size / (1024 * 1024);
  const isMobile = window.matchMedia("(max-width: 768px)").matches;
  if (isMobile && mb > UPLOAD_LIMITS.mobileHardMB) {
    return {
      ok: false,
      message: `手機上傳硬上限 ${UPLOAD_LIMITS.mobileHardMB}MB，已禁止`,
    };
  }
  if (!isMobile && mb > UPLOAD_LIMITS.desktopWarnMB) {
    return {
      ok: true,
      warn: true,
      message: `檔案 ${mb.toFixed(1)}MB，超過建議值但仍可繼續`,
    };
  }
  return { ok: true };
}
// ======== [1/1] END ========
