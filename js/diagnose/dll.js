// ======== [1/1] DLL Diagnose (stub) ========
import { confirm } from "../ui/modal.js";

export async function analyze() {
  return [
    {
      severity: "warning",
      code: "W_DLL_RISK",
      message: "修改 DLL 可能導致簽章失效或防毒誤報",
      loc: "DLL",
      suggestion: "修改前必須取得使用者風險同意",
      fix: () => {
        confirm(
          "修改 DLL 有風險（簽章失效／防毒誤報）。確定繼續？",
          () => {
            window.__wvi?.showToast?.("已同意，可進行修改（功能預留）", "info");
          }
        );
      },
    },
  ];
}
// ======== [1/1] END ========
