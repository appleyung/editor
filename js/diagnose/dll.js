// ======== [1/3] DLL 模組初始化、PE 資訊檢視與高風險修改同意流程 ========
import { confirmRiskModal } from "../ui/modal.js";
import { showToast } from "../ui/toast.js";

const dllState = {
  loadedBuffer: null,
  fileName: "",
  parsedMeta: null,
};

export function analyzeDll(rawCode, fileId = "dll") {
  if (rawCode instanceof ArrayBuffer) {
    dllState.loadedBuffer = rawCode;
    dllState.parsedMeta = parsePeHeader(rawCode);
    return getPeDiagnosticSummary(dllState.parsedMeta);
  }
  return [{
    line: 1, column: 1, severity: "info",
    code: "I_DLL_NEED_BINARY",
    message: "DLL 診斷需要上傳二進位 .dll 檔，已收到文字內容",
    suggestion: "請使用「上傳檔案」載入 .dll 檔進行 PE 解析。",
  }];
}

export function parsePeHeader(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 64) {
    return { valid: false, reason: "檔案小於 DOS header (64 bytes)" };
  }
  const mz = String.fromCharCode(view.getUint8(0), view.getUint8(1));
  if (mz !== "MZ") {
    return { valid: false, reason: "缺少 MZ 簽章，非有效 PE 檔" };
  }
  const peOffset = view.getUint32(0x3c, true);
  if (peOffset + 24 > buffer.byteLength) {
    return { valid: false, reason: "PE header 偏移超出檔案範圍" };
  }
  const peSig = String.fromCharCode(
    view.getUint8(peOffset), view.getUint8(peOffset + 1),
    view.getUint8(peOffset + 2), view.getUint8(peOffset + 3)
  );
  if (peSig !== "PE\u0000\u0000") {
    return { valid: false, reason: "缺少 PE\\0\\0 簽章" };
  }
  const machine = view.getUint16(peOffset + 4, true);
  const characteristics = view.getUint16(peOffset + 22, true);
  const isDll = (characteristics & 0x2000) !== 0;
  const archMap = { 0x14c: "x86 (32-bit)", 0x8664: "x64 (64-bit)", 0xaa64: "ARM64" };
  return {
    valid: true,
    peOffset,
    machine,
    architecture: archMap[machine] || `Unknown (0x${machine.toString(16)})`,
    isDll,
    characteristics,
    sizeBytes: buffer.byteLength,
  };
}
// ======== [1/3] END ========

// ======== [2/3] DLL 診斷摘要、簽章檢查提示與修改前風險同意 (全部可改) ========
function getPeDiagnosticSummary(meta) {
  if (!meta || !meta.valid) {
    return [{
      line: 1, column: 1, severity: "error",
      code: "E_DLL_INVALID_PE",
      message: `PE 解析失敗：${meta?.reason || "未知錯誤"}`,
      suggestion: "請確認檔案為有效 Windows DLL / EXE。",
    }];
  }
  const results = [{
    line: 1, column: 1, severity: "info",
    code: "I_DLL_PE_INFO",
    message: `有效 PE：${meta.architecture}，${meta.isDll ? "DLL" : "EXE"}，大小 ${meta.sizeBytes} bytes`,
    suggestion: "修改 DLL 會令數位簽章失效並可能觸發防毒誤報。",
  }];
  if (meta.sizeBytes > 50 * 1024 * 1024) {
    results.push({
      line: 1, column: 1, severity: "warning",
      code: "W_DLL_LARGE",
      message: "DLL 大於 50MB，修改操作可能佔用大量記憶體",
      suggestion: "建議喺桌面環境操作。",
    });
  }
  return results;
}

export function requestDllModify(operation = "patch", onAgree) {
  confirmRiskModal({
    title: "高風險操作：修改 DLL 檔",
    message: "你即將修改 DLL 二進位內容（全部修改功能已開放）。\n\n風險包括：\n1. 數位簽章即時失效\n2. 可能觸發 Windows Defender 或防毒誤報\n3. 修改錯誤會令程式無法載入（BadImageFormat / 0xc000007b）\n4. 無法保證跨版本相容\n\n請先備份原始 DLL。",
    confirmText: "我明白風險並同意修改",
    onConfirm: () => {
      showToast("已確認風險，進入 DLL 修改模式", "warn");
      if (typeof onAgree === "function") onAgree(dllState.loadedBuffer);
    },
  });
}

export function applyDllPatch(buffer, patchFn) {
  if (!dllState.parsedMeta?.valid) {
    showToast("尚未載入有效 DLL", "error");
    return null;
  }
  try {
    const patched = patchFn(new Uint8Array(buffer));
    dllState.loadedBuffer = patched.buffer || patched;
    dllState.parsedMeta = parsePeHeader(dllState.loadedBuffer);
    showToast("DLL 修改完成（簽章已失效）", "success");
    return dllState.loadedBuffer;
  } catch (err) {
    showToast(`DLL 修改失敗：${err.message}`, "error");
    return null;
  }
}
// ======== [2/3] END ========

// ======== [3/3] DLL 匯入／匯出表檢視預留與狀態查詢 (完整結構) ========
export function getDllMeta() {
  return dllState.parsedMeta ? { ...dllState.parsedMeta } : null;
}

export function getDllState() {
  return {
    fileName: dllState.fileName,
    loaded: Boolean(dllState.loadedBuffer),
    meta: getDllMeta(),
  };
}

export function setDllFileName(name) {
  dllState.fileName = String(name || "");
}

export function getDllExportTablePlaceholder() {
  if (!dllState.parsedMeta?.valid) {
    return { available: false, exports: [] };
  }
  return {
    available: true,
    note: "完整匯入／匯出表解析可配合 vendor/pe-library/ 擴充",
    exports: [],
  };
}
// ======== [3/3] END ========