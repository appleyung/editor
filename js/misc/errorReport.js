// ======== [1/2] 錯誤回報表單、全域錯誤攔截與本機記錄 ========
import { showToast } from "../ui/toast.js";

const capturedErrors = [];

export function initErrorReport() {
  window.addEventListener("error", (e) => {
    capturedErrors.push({
      type: "error",
      message: e.message,
      source: e.filename,
      line: e.lineno,
      time: Date.now(),
    });
  });

  window.addEventListener("unhandledrejection", (e) => {
    const reason = e.reason;
    capturedErrors.push({
      type: "unhandledrejection",
      message: reason?.message ? reason.message : String(reason),
      time: Date.now(),
    });
  });
}

export function openErrorReportForm() {
  const report = getErrorReportSummary();
  showToast(`已收集 ${report.errors.length} 條錯誤紀錄`, "info");
  return report;
}
// ======== [1/2] END ========

// ======== [2/2] 錯誤報告匯出 JSON 與清除 ========
export function getErrorReportSummary() {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    url: location.href,
    errors: [...capturedErrors],
  };
}

export function clearCapturedErrors() {
  capturedErrors.length = 0;
}
// ======== [2/2] END ========
