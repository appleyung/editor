// ======== [1/3] C# 靜態分析：括號配對、分號、using 與常見語法規則 ========
export function analyzeCSharp(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkBracketBalance(lines, results);
  checkMissingSemicolon(lines, results);
  checkUsingDirectives(lines, results);
  return results;
}

function checkBracketBalance(lines, results) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  lines.forEach((line, idx) => {
    const clean = line.replace(/\/\/.*$/, "").replace(/"(?:\\.|[^"\\])*"/g, '""');
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === "(" || ch === "[" || ch === "{") {
        stack.push({ ch, line: idx + 1 });
      } else if (pairs[ch]) {
        const top = stack.pop();
        if (!top || top.ch !== pairs[ch]) {
          results.push({
            line: idx + 1,
            column: i + 1,
            severity: "error",
            code: "E_CS_BRACKET_MISMATCH",
            message: `括號 ${ch} 唔匹配`,
            suggestion: "檢查括號是否成對出現。",
          });
        }
      }
    }
  });

  while (stack.length > 0) {
    const item = stack.pop();
    results.push({
      line: item.line,
      column: 1,
      severity: "error",
      code: "E_CS_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: "補上對應閉合括號。",
    });
  }
}

function checkMissingSemicolon(lines, results) {
  const stmtRegex = /^\s*(var|int|string|bool|double|float|decimal|Console\.WriteLine|return\s+[^;]+)\b/;
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("#")) return;
    if (trimmed.endsWith("{") || trimmed.endsWith("}") || trimmed.endsWith(",") || trimmed.endsWith(";")) return;
    if (stmtRegex.test(trimmed) && !trimmed.includes("=>") && !trimmed.includes("=") === false) {
      results.push({
        line: idx + 1,
        column: trimmed.length + 1,
        severity: "error",
        code: "E_CS_MISSING_SEMICOLON",
        message: "C# 語句結尾缺少分號 ;",
        suggestion: "喺行尾補上 ;",
        lineIndex: idx,
        appendText: ";",
      });
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] using 指令提示、命名空間與 async/await 常見錯誤檢查 ========
function checkUsingDirectives(lines, results) {
  const hasSystem = lines.some((l) => /^\s*using\s+System\b/.test(l));
  const usesConsole = lines.some((l) => /\bConsole\./.test(l));
  if (usesConsole && !hasSystem) {
    results.push({
      line: 1,
      column: 1,
      severity: "warning",
      code: "W_CS_MISSING_SYSTEM",
      message: "使用咗 Console 但未見 using System;",
      suggestion: "喺檔頭加入 using System;",
    });
  }
}

export function checkAsyncAwait(lines, results) {
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/\bawait\b/.test(trimmed)) {
      const methodHeader = lines.slice(Math.max(0, idx - 6), idx + 1).join(" ");
      if (!/\basync\b/.test(methodHeader)) {
        results.push({
          line: idx + 1,
          column: 1,
          severity: "error",
          code: "E_CS_AWAIT_WITHOUT_ASYNC",
          message: "使用咗 await 但所在方法未標記 async",
          suggestion: "於方法簽名加上 async 關鍵字",
        });
      }
    }
  });
}

export function checkStringInterpolation(lines, results) {
  lines.forEach((line, idx) => {
    if (/\$"[^"]*\{[^}]*$/.test(line)) {
      results.push({
        line: idx + 1,
        column: line.length + 1,
        severity: "error",
        code: "E_CS_INTERPOLATION_UNCLOSED",
        message: "字串內插 ${...} 大括號未閉合",
        suggestion: "補上 } 或檢查引號配對。",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] C# 完整分析入口與 .NET 版本／平台提示 (完整結構) ========
export function analyzeCSharpFull(rawCode) {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const results = analyzeCSharp(rawCode);
  checkAsyncAwait(lines, results);
  checkStringInterpolation(lines, results);
  return results;
}

export function getCSharpHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/\busing\s+System\.Windows\.Forms\b/.test(source)) {
    hints.push({ line: 1, column: 1, severity: "info", code: "I_CS_WINFORMS", message: "偵測到 Windows Forms 專案語法" });
  }
  if (/\busing\s+Microsoft\.AspNetCore\b/.test(source)) {
    hints.push({ line: 1, column: 1, severity: "info", code: "I_CS_ASPNET", message: "偵測到 ASP.NET Core 專案語法" });
  }
  return hints;
}
// ======== [3/3] END ========
