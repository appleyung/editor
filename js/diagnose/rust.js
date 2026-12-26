// ======== [1/3] Rust 括號配對、分號與 fn main 檢查 ========
export function analyzeRust(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkBracketBalance(lines, results);
  checkMissingSemicolon(lines, results);
  checkFnMain(lines, results);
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
            code: "E_RS_BRACKET_MISMATCH",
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
      code: "E_RS_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: "補上對應閉合括號。",
    });
  }
}

function checkMissingSemicolon(lines, results) {
  const stmtRegex = /^\s*(let|const|use|println!|return\s+[^;]+)/;
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.endsWith("{") || trimmed.endsWith("}") || trimmed.endsWith(";")) return;
    if (stmtRegex.test(trimmed) && !trimmed.endsWith(",")) {
      results.push({
        line: idx + 1, column: trimmed.length + 1, severity: "error",
        code: "E_RS_MISSING_SEMICOLON",
        message: "Rust 語句結尾缺少分號 ;",
        suggestion: "喺行尾補上 ;",
        lineIndex: idx, appendText: ";",
      });
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] Rust fn main、所有權借用與可變性提示 ========
function checkFnMain(lines, results) {
  const hasMain = lines.some((l) => /\bfn\s+main\s*\(\s*\)/.test(l));
  const hasOtherFn = lines.some((l) => /\bfn\s+[a-zA-Z_]/.test(l));
  if (hasOtherFn && !hasMain && !lines.some((l) => /pub\s+fn\s+/.test(l))) {
    results.push({
      line: 1, column: 1, severity: "info",
      code: "I_RS_NO_MAIN",
      message: "檔案未見 fn main()，若為獨立執行檔需加入 main 函式",
      suggestion: "加入 fn main() { ... }",
    });
  }
}

export function checkOwnershipBorrow(lines, results) {
  lines.forEach((line, idx) => {
    if (/&mut\b/.test(line) && !/\blet\s+mut\b/.test(lines.slice(Math.max(0, idx - 5), idx + 1).join(" "))) {
      results.push({
        line: idx + 1, column: 1, severity: "warning",
        code: "W_RS_MUT_BORROW",
        message: "使用 &mut 可變借用，但附近未見 let mut 宣告",
        suggestion: "檢查變數是否為 mut：let mut x = ...",
      });
    }
  });
}

export function checkUnwrap(lines, results) {
  lines.forEach((line, idx) => {
    if (/\.unwrap\(\)/.test(line)) {
      results.push({
        line: idx + 1, column: line.indexOf(".unwrap") + 1, severity: "warning",
        code: "W_RS_UNWRAP",
        message: "使用 .unwrap() 遇到 Err/None 會 panic",
        suggestion: "改用 match、if let 或 ? 運算子處理錯誤",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] Rust 完整分析入口與 edition/Cargo 提示 ========
export function analyzeRustFull(rawCode) {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const results = analyzeRust(rawCode);
  checkOwnershipBorrow(lines, results);
  checkUnwrap(lines, results);
  return results;
}

export function getRustHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/#!\[(allow|deny|warn)/.test(source)) {
    hints.push({ line: 1, column: 1, severity: "info", code: "I_RS_ATTR", message: "檔案包含 crate 層級屬性設定" });
  }
  if (/tokio::/.test(source)) {
    hints.push({ line: 1, column: 1, severity: "info", code: "I_RS_TOKIO", message: "偵測到 Tokio 非同步執行環境" });
  }
  return hints;
}
// ======== [3/3] END ========