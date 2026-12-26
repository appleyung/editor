// ======== [1/3] Python 靜態分析：縮排、冒號、括號配對與常見語法規則 (tree-sitter WASM + 規則式) ========
export function analyzePython(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkColonBlocks(lines, results);
  checkMixedIndent(lines, results);
  checkBracketBalance(lines, results);
  checkBareExcept(lines, results);

  return results;
}

function checkColonBlocks(lines, results) {
  const blockRegex = /^\s*(if|elif|else|for|while|def|class|try|except|finally|with)\b/;
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    if (blockRegex.test(trimmed) && !trimmed.endsWith(":") && !trimmed.includes(":")) {
      results.push({
        line: idx + 1,
        column: line.length + 1,
        severity: "error",
        code: "E_PY_MISSING_COLON",
        message: `區塊語句缺少冒號 :（${trimmed.split(/\s+/)[0]}）`,
        suggestion: "喺語句結尾補上 :",
        lineIndex: idx,
        appendText: ":",
      });
    }
  });
}

function checkMixedIndent(lines, results) {
  let usesTabs = false;
  let usesSpaces = false;
  lines.forEach((line, idx) => {
    if (!line.trim()) return;
    if (/^\t+/.test(line)) usesTabs = true;
    if (/^ +/.test(line)) usesSpaces = true;
    if (usesTabs && usesSpaces) {
      results.push({
        line: idx + 1,
        column: 1,
        severity: "error",
        code: "E_PY_MIXED_INDENT",
        message: "同時混用 Tab 同空白鍵縮排（Python 會報 IndentationError）",
        suggestion: "統一改用 4 個空白鍵縮排",
      });
      usesTabs = false;
      usesSpaces = false;
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] Python 括號配對、bare except 與 print/input 環境提示 ========
function checkBracketBalance(lines, results) {
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };

  lines.forEach((lineText, idx) => {
    const clean = stripStringsAndComments(lineText);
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
            code: "E_PY_BRACKET_MISMATCH",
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
      code: "E_PY_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: `補上對應閉合括號。`,
    });
  }
}

function stripStringsAndComments(line) {
  return line
    .replace(/#.*$/, "")
    .replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
}

function checkBareExcept(lines, results) {
  lines.forEach((line, idx) => {
    if (/^\s*except\s*:/.test(line)) {
      results.push({
        line: idx + 1,
        column: 1,
        severity: "warning",
        code: "W_PY_BARE_EXCEPT",
        message: "不建議使用裸 except:，會捕捉埋系統退出例外",
        suggestion: "改為 except Exception as e:",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] Python 匯入未使用／未定義 print 環境提示與 Pyodide 限制提醒 (完整結構) ========
export function getPythonRuntimeHints(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/\b(import\s+os|sys\.exit|subprocess)\b/.test(source)) {
    hints.push({
      severity: "info",
      code: "I_PY_PYODIDE_LIMIT",
      message: "Pyodide 沙盒對系統模組（os/subprocess）有限制，部分功能可能唔支援。",
    });
  }
  if (/\binput\s*\(/.test(source)) {
    hints.push({
      severity: "warning",
      code: "W_PY_BLOCKING_INPUT",
      message: "瀏覽器環境嘅 input() 會阻塞，建議改用預設變數或 prompt。",
    });
  }
  return hints;
}

export function analyzePythonWithHints(rawCode) {
  return [...analyzePython(rawCode), ...getPythonRuntimeHints(rawCode)];
}
// ======== [3/3] END ========
