// ======== [1/1] Python Diagnose (stub) ========
export async function analyze({ py = "" }) {
  const issues = [];
  if (!py.trim()) {
    return [{ severity: "info", code: "I_EMPTY", message: "main.py 為空", loc: "Python" }];
  }
  // Very basic: mixed tabs/spaces
  if (/\t/.test(py) && /^( +)/m.test(py)) {
    issues.push({
      severity: "warning",
      code: "W_PY_MIXED_INDENT",
      message: "混用 Tab 與空白縮排",
      loc: "Python",
      suggestion: "統一使用 4 空白鍵",
    });
  }
  // Unmatched brackets rough check
  const pairs = { "(": ")", "[": "]", "{": "}" };
  const stack = [];
  for (const ch of py) {
    if (pairs[ch]) stack.push(pairs[ch]);
    else if (Object.values(pairs).includes(ch)) {
      if (stack.pop() !== ch) {
        issues.push({
          severity: "error",
          code: "E_PY_BRACKET",
          message: "括號不匹配",
          loc: "Python",
        });
        break;
      }
    }
  }
  return issues;
}
// ======== [1/1] END ========
