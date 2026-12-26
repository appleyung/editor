// ======== [1/3] Swift / Xcode 靜態分析：括號配對、import 與常見語法規則 ========
export function analyzeSwift(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkBracketBalance(lines, results);
  checkImportFoundation(lines, results);
  checkVarLetMutability(lines, results);
  checkGuardElse(lines, results);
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
            code: "E_SWIFT_BRACKET_MISMATCH",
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
      code: "E_SWIFT_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: "補上對應閉合括號。",
    });
  }
}

function checkImportFoundation(lines, results) {
  const hasImport = lines.some((l) => /^\s*import\s+[A-Za-z0-9_]+/.test(l));
  const usesFoundation = lines.some((l) => /\b(URL|Data|Date|FileManager|String\(contentsOf|JSONDecoder)\b/.test(l));
  if (usesFoundation && !hasImport) {
    results.push({
      line: 1,
      column: 1,
      severity: "warning",
      code: "W_SWIFT_MISSING_IMPORT",
      message: "使用咗 Foundation 類型但檔案未見 import Foundation",
      suggestion: "喺檔案頂部加入 import Foundation",
    });
  }
}
// ======== [1/3] END ========
// ======== [2/3] Swift 不可變/可變宣告、guard else 與強制解包警告 ========
function checkVarLetMutability(lines, results) {
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/^var\s+[a-zA-Z_][\w]*\s*=/.test(trimmed) && !line.includes("=") === false) {
      // 提示未再賦值嘅 var 可改 let
      const varName = trimmed.match(/^var\s+([a-zA-Z_][\w]*)/)?.[1];
      if (varName) {
        const rest = lines.slice(idx + 1).join("\n");
        const reassigned = new RegExp(`\\b${varName}\\s*=[^=]`).test(rest);
        if (!reassigned) {
          results.push({
            line: idx + 1,
            column: 1,
            severity: "info",
            code: "I_SWIFT_USE_LET",
            message: `var ${varName} 之後未見重新賦值，可考慮改用 let`,
            suggestion: `將 var 改為 let ${varName}`,
            lineIndex: idx,
            replacement: trimmed.replace(/^var\b/, "let"),
          });
        }
      }
    }
  });
}

function checkGuardElse(lines, results) {
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/^guard\b/.test(trimmed) && !/\belse\b/.test(trimmed)) {
      results.push({
        line: idx + 1,
        column: 1,
        severity: "error",
        code: "E_SWIFT_GUARD_ELSE",
        message: "guard 語句必須包含 else 區塊",
        suggestion: "補上 else { return / break / continue }",
      });
    }
  });
}

export function checkForceUnwrap(lines, results) {
  lines.forEach((line, idx) => {
    if (/[a-zA-Z0-9_)\]]!(?![=])/.test(line) && !line.includes("!=")) {
      results.push({
        line: idx + 1,
        column: line.indexOf("!") + 1,
        severity: "warning",
        code: "W_SWIFT_FORCE_UNWRAP",
        message: "使用強制解包 !，若值為 nil 會 crash",
        suggestion: "改用 if let / guard let 安全解包",
      });
    }
  });
}
// ======== [2/3] END ========
// ======== [3/3] Swift 完整分析入口與 SwiftUI／Xcode 提示 (完整結構) ========
export function analyzeSwiftFull(rawCode) {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const results = analyzeSwift(rawCode);
  checkForceUnwrap(lines, results);
  return results;
}

export function getSwiftPlatformHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/\bimport\s+SwiftUI\b/.test(source)) {
    hints.push({
      line: 1, column: 1, severity: "info", code: "I_SWIFT_SWIFTUI",
      message: "偵測到 SwiftUI 專案語法（Xcode 專用）",
    });
  }
  if (/\bimport\s+AppKit\b/.test(source)) {
    hints.push({
      line: 1, column: 1, severity: "info", code: "I_SWIFT_APPKIT",
      message: "偵測到 macOS AppKit 專案語法",
    });
  }
  return hints;
}
// ======== [3/3] END ========

