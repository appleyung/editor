// ======== [1/3] C++ 括號配對、分號與常見語法靜態檢查 ========
export function analyzeCpp(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkBracketBalance(lines, results);
  checkMissingSemicolon(lines, results);
  checkIncludeGuards(lines, results);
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
            line: idx + 1, column: i + 1, severity: "error",
            code: "E_CPP_BRACKET_MISMATCH",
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
      line: item.line, column: 1, severity: "error",
      code: "E_CPP_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: "補上對應閉合括號。",
    });
  }
}

function checkMissingSemicolon(lines, results) {
  const stmtRegex = /^\s*(int|float|double|char|bool|std::|cout|cin|return\s+[^;]+|#include|using\s+namespace)/;
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("#")) return;
    if (trimmed.endsWith("{") || trimmed.endsWith("}") || trimmed.endsWith(",") || trimmed.endsWith(";")) return;
    if (stmtRegex.test(trimmed) && !trimmed.startsWith("#include") && !trimmed.includes("(")) {
      results.push({
        line: idx + 1, column: trimmed.length + 1, severity: "error",
        code: "E_CPP_MISSING_SEMICOLON",
        message: "C++ 語句結尾缺少分號 ;",
        suggestion: "喺行尾補上 ;",
        lineIndex: idx, appendText: ";",
      });
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] C++ 標頭檔 include guard、main 回傳與 using namespace 檢查 ========
function checkIncludeGuards(lines, results) {
  const hasInclude = lines.some((l) => /^\s*#include\b/.test(l));
  const hasPragmaOnce = lines.some((l) => /^\s*#pragma\s+once\b/.test(l));
  const hasIfndef = lines.some((l) => /^\s*#ifndef\b/.test(l));
  const isHeader = lines.some((l) => /\.(h|hpp)["']/.test(l) || /^\s*class\s+/.test(l));
  if (hasInclude && isHeader && !hasPragmaOnce && !hasIfndef) {
    results.push({
      line: 1, column: 1, severity: "warning",
      code: "W_CPP_NO_INCLUDE_GUARD",
      message: "標頭檔可能缺少 include guard (#pragma once 或 #ifndef)",
      suggestion: "喺檔頭加入 #pragma once",
    });
  }
}

export function checkMainReturn(lines, results) {
  const mainIdx = lines.findIndex((l) => /\bint\s+main\s*\(/.test(l));
  if (mainIdx === -1) return;
  const body = lines.slice(mainIdx, mainIdx + 25).join("\n");
  if (!/\breturn\s+0\s*;/.test(body) && !/\breturn\s+[a-zA-Z0-9_]+\s*;/.test(body)) {
    results.push({
      line: mainIdx + 1, column: 1, severity: "warning",
      code: "W_CPP_MAIN_NO_RETURN",
      message: "main() 未見 return 陳述（C++ 預設回傳 0，但建議明示）",
      suggestion: "喺 main() 結尾加入 return 0;",
    });
  }
}

export function checkUsingNamespaceStd(lines, results) {
  lines.forEach((line, idx) => {
    if (/^\s*using\s+namespace\s+std\s*;/.test(line)) {
      results.push({
        line: idx + 1, column: 1, severity: "info",
        code: "I_CPP_USING_NAMESPACE_STD",
        message: "大型專案使用 using namespace std; 容易造成名稱衝突",
        suggestion: "改用 std:: 前綴或特定 using std::cout;",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] C++ 完整分析入口與標準版本／C++ 特性提示 ========
export function analyzeCppFull(rawCode) {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const results = analyzeCpp(rawCode);
  checkMainReturn(lines, results);
  checkUsingNamespaceStd(lines, results);
  return results;
}

export function getCppHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/#include\s+<iostream>/.test(source) && !/#include\s+<cstdio>/.test(source)) {
    hints.push({
      line: 1, column: 1, severity: "info",
      code: "I_CPP_IO_STREAM",
      message: "使用 iostream（C++ 標準串流）",
    });
  }
  if (/auto\s+\[/.test(source) || /std::ranges/.test(source)) {
    hints.push({
      line: 1, column: 1, severity: "info",
      code: "I_CPP_MODERN",
      message: "使用 C++17/20 新特性，需對應 compiler 標準",
    });
  }
  return hints;
}
// ======== [3/3] END ========