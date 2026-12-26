// ======== [1/3] Windows CMD/BAT 靜態分析：編碼、標籤配對與常見語法錯誤 ========
export function analyzeCmdBat(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkMissingEchoOff(lines, results);
  checkGotoLabels(lines, results);
  checkSetSyntax(lines, results);
  checkDelayedExpansion(lines, results);
  return results;
}

function checkMissingEchoOff(lines, results) {
  const firstNonComment = lines.findIndex((l) => l.trim() && !l.trim().startsWith("::") && !l.trim().toLowerCase().startsWith("rem "));
  if (firstNonComment === -1) return;
  const firstLine = lines[firstNonComment].trim().toLowerCase();
  if (firstLine !== "@echo off" && firstLine !== "echo off") {
    results.push({
      line: firstNonComment + 1,
      column: 1,
      severity: "warning",
      code: "W_BAT_NO_ECHO_OFF",
      message: "建議喺開頭加上 @echo off，避免顯示執行指令",
      suggestion: "第一行加入 @echo off",
    });
  }
}

function checkGotoLabels(lines, results) {
  const labels = new Set();
  lines.forEach((line) => {
    const m = line.trim().match(/^:([a-zA-Z0-9_-]+)/);
    if (m) labels.add(m[1].toLowerCase());
  });

  lines.forEach((line, idx) => {
    const m = line.match(/\bgoto\s+:?([a-zA-Z0-9_-]+)/i);
    if (m) {
      const target = m[1].toLowerCase();
      if (target !== "eof" && !labels.has(target)) {
        results.push({
          line: idx + 1,
          column: (m.index || 0) + 1,
          severity: "error",
          code: "E_BAT_GOTO_MISSING",
          message: `goto 目標 :${m[1]} 搵唔到對應標籤`,
          suggestion: `請補上 :${m[1]} 標籤或修正名稱`,
        });
      }
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] SET 語法檢查（缺引號/等號）、延遲變數展開與括號區塊變數問題 ========
function checkSetSyntax(lines, results) {
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!/^set\b/i.test(trimmed)) return;
    if (!/^set\s+\/a\s+/i.test(trimmed) && !/^set\s+\/p\s+/i.test(trimmed)) {
      if (!trimmed.includes("=")) {
        results.push({
          line: idx + 1,
          column: 1,
          severity: "error",
          code: "E_BAT_SET_NO_EQUALS",
          message: "set 指令缺少 = 號",
          suggestion: "格式應為 set VAR=value",
        });
      } else if (/set\s+[^=\s]+=.*&/i.test(trimmed) && !trimmed.includes('"')) {
        results.push({
          line: idx + 1,
          column: 1,
          severity: "warning",
          code: "W_BAT_SET_UNQUOTED",
          message: "set 值含有 & 符號但未加引號，可能被當成指令分隔",
          suggestion: '改用 set "VAR=value" 包裹',
        });
      }
    }
  });
}

function checkDelayedExpansion(lines, results) {
  let hasSetLocalEnable = false;
  lines.forEach((line) => {
    if (/setlocal\b.*enabledelayedexpansion/i.test(line)) hasSetLocalEnable = true;
  });

  lines.forEach((line, idx) => {
    if (/^\s*\(.*\n?.*\)/.test(line)) return;
    if (/%[a-zA-Z_][a-zA-Z0-9_]*%/.test(line) && !hasSetLocalEnable && lines.some((l) => /^\s*for\b/i.test(l))) {
      results.push({
        line: idx + 1,
        column: 1,
        severity: "info",
        code: "I_BAT_DELAYED_EXPANSION",
        message: "循環中使用 %VAR% 可能讀取舊值，建議啟用 setlocal enabledelayedexpansion 並用 !VAR!",
        suggestion: "於檔頭加入 setlocal enabledelayedexpansion",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] CMD 字碼頁建議（65001/950/936/932/949/437）與編碼提示 (完整結構) ========
export function checkCmdCodepageHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/chcp\s+\d+/i.test(source)) {
    const m = source.match(/chcp\s+(\d+)/i);
    hints.push({
      severity: "info",
      code: "I_BAT_CODEPAGE",
      message: `已指定字碼頁 chcp ${m[1]}（65001=UTF-8、950=Big5、936=GBK、932=日文、949=韓文、437=美式 OEM）`,
    });
  }
  return hints;
}

export function analyzeCmdBatFull(rawCode) {
  return [...analyzeCmdBat(rawCode), ...checkCmdCodepageHints(rawCode)];
}
// ======== [3/3] END ========
