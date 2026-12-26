// ======== [1/3] Windows PowerShell 靜態分析：括號配對、變數格式與常見 Cmdlet 錯誤 ========
export function analyzePowerShell(rawCode) {
  const source = String(rawCode || "");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const results = [];

  checkBracketBalance(lines, results);
  checkVarSyntax(lines, results);
  checkParamBlocks(lines, results);
  return results;
}

function checkBracketBalance(lines, results) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  lines.forEach((line, idx) => {
    const clean = line.replace(/#.*$/, "").replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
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
            code: "E_PS_BRACKET_MISMATCH",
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
      code: "E_PS_BRACKET_UNCLOSED",
      message: `括號 ${item.ch} 未閉合`,
      suggestion: "補上對應閉合括號。",
    });
  }
}

function checkVarSyntax(lines, results) {
  lines.forEach((line, idx) => {
    const m = line.match(/\$([a-zA-Z0-9_]+)-([a-zA-Z0-9_]+)/);
    if (m && !/^[a-zA-Z]+$/.test(m[2])) {
      results.push({
        line: idx + 1,
        column: (m.index || 0) + 1,
        severity: "warning",
        code: "W_PS_VAR_NAME",
        message: `變數名稱可能包含非法連字號：$${m[1]}-${m[2]}`,
        suggestion: "PowerShell 變數建議使用底線 _ 或駝峰命名，並用 ${} 包裹特殊字元。",
      });
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] Param 區塊檢查、執行原則提示與常見 cmdlet 別名規範 ========
function checkParamBlocks(lines, results) {
  const firstCodeIdx = lines.findIndex((l) => l.trim() && !l.trim().startsWith("#"));
  if (firstCodeIdx === -1) return;
  const joined = lines.slice(0, 15).join("\n");
  if (/\bparam\s*\(/i.test(joined)) {
    const paramLineIdx = lines.findIndex((l) => /\bparam\s*\(/i.test(l));
    if (paramLineIdx > firstCodeIdx) {
      results.push({
        line: paramLineIdx + 1,
        column: 1,
        severity: "warning",
        code: "W_PS_PARAM_ORDER",
        message: "param() 區塊通常應放喺腳本最開頭（註解之後）",
        suggestion: "將 param(...) 移至檔案頂部。",
      });
    }
  }
}

export function checkExecutionPolicyHint(rawCode) {
  const source = String(rawCode || "");
  const hints = [];
  if (/Invoke-Expression|iex\b/i.test(source)) {
    hints.push({
      line: 1,
      column: 1,
      severity: "warning",
      code: "W_PS_IEX",
      message: "使用咗 Invoke-Expression (iex)，執行不明字串有安全風險",
      suggestion: "避免直接 iex 外部輸入，改用 & 呼叫指令或限制白名單。",
    });
  }
  return hints;
}

function checkCommonAliases(lines, results) {
  const aliasMap = { ls: "Get-ChildItem", cd: "Set-Location", cat: "Get-Content", rm: "Remove-Item" };
  lines.forEach((line, idx) => {
    Object.keys(aliasMap).forEach((alias) => {
      const re = new RegExp(`^\\s*${alias}\\b`, "i");
      if (re.test(line)) {
        results.push({
          line: idx + 1,
          column: 1,
          severity: "info",
          code: "I_PS_ALIAS",
          message: `使用咗別名 ${alias}，跨平台或腳本可讀性建議改用 ${aliasMap[alias]}`,
          suggestion: `將 ${alias} 改為 ${aliasMap[alias]}`,
        });
      }
    });
  });
}
// ======== [2/3] END ========

// ======== [3/3] 完整 PowerShell 分析入口與編碼／BOM 提示 (完整結構) ========
export function analyzePowerShellFull(rawCode) {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const results = [...analyzePowerShell(rawCode), ...checkExecutionPolicyHint(rawCode)];
  checkCommonAliases(lines, results);
  return results;
}
// ======== [3/3] END ========
