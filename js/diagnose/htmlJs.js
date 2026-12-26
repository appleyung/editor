// ======== [1/3] HTML+CSS+JS 診斷模組：HTML 結構與標籤配對檢查 ========
const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

export function analyzeHtmlCssJs(rawCode) {
  const source = String(rawCode || "");
  const results = [];
  checkInvalidTextOutsideTags(source, results);
  checkUnclosedTags(source, results);
  checkDuplicateIds(source, results);
  checkMissingAltOnImg(source, results);
  checkInlineHandlers(source, results);
  return results;
}

function checkInvalidTextOutsideTags(source, results) {
  const lines = source.split("\n");
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    // 檢查標籤結尾後多餘非法字元，例如 <html lang="zh-Hant">123:
    const m = trimmed.match(/(<\/?[a-zA-Z0-9-]+[^>]*>)([^<\s].*)$/);
    if (m && !/^<!(DOCTYPE|--)/i.test(trimmed)) {
      results.push({
        line: idx + 1,
        column: m[1].length + 1,
        severity: "error",
        code: "E_HTML_TRAILING_TEXT",
        message: `標籤後出現非預期文字：${m[2]}`,
        suggestion: "刪除多餘文字，或移入標籤內部",
      });
    }
  });
}
// ======== [1/3] END ========

// ======== [2/3] 重複 ID、圖片 alt 缺失與內聯事件處理器規則檢查 (可一鍵套用) ========
function checkDuplicateIds(source, results) {
  const seen = new Map();
  const regex = /<[a-zA-Z0-9-]+[^>]*\sid=["']([^"']+)["'][^>]*>/gi;
  const lines = source.split("\n");

  lines.forEach((lineText, idx) => {
    let m;
    while ((m = regex.exec(lineText)) !== null) {
      const id = m[1];
      if (seen.has(id)) {
        results.push({
          line: idx + 1,
          column: m.index + 1,
          severity: "warning",
          code: "W_HTML_DUP_ID",
          message: `id="${id}" 重複出現（首次出現於第 ${seen.get(id)} 行）`,
          suggestion: `將重複 ID 改為唯一名稱，例如 ${id}_${idx + 1}`,
        });
      } else {
        seen.set(id, idx + 1);
      }
    }
  });
}

function checkMissingAltOnImg(source, results) {
  const lines = source.split("\n");
  lines.forEach((lineText, idx) => {
    const regex = /<img\b[^>]*>/gi;
    let m;
    while ((m = regex.exec(lineText)) !== null) {
      const tagStr = m[0];
      if (!/\balt\s*=/i.test(tagStr)) {
        const fixedTag = tagStr.replace(/>$/, ' alt="">');
        results.push({
          line: idx + 1,
          column: m.index + 1,
          severity: "warning",
          code: "W_HTML_IMG_ALT",
          message: "<img> 缺少 alt 屬性，影響無障礙 AA 標準",
          suggestion: '補上 alt="" 或描述文字',
          original: tagStr,
          replacement: fixedTag,
        });
      }
    }
  });
}

function checkInlineHandlers(source, results) {
  const lines = source.split("\n");
  lines.forEach((lineText, idx) => {
    const match = lineText.match(/\son(click|change|input|load)\s*=\s*["'][^"']+["']/i);
    if (match) {
      results.push({
        line: idx + 1,
        column: match.index + 1,
        severity: "warning",
        code: "W_HTML_INLINE_HANDLER",
        message: `發現內聯事件處理器 ${match[0].trim()}，建議改用 addEventListener`,
        suggestion: "移除 on... 屬性，喺 JS 檔用 addEventListener 綁定。",
      });
    }
  });
}
// ======== [2/3] END ========

// ======== [3/3] CSS/JS 基礎語法檢查整合與多檔聯合分析 ========
export function analyzeCssSyntax(cssCode) {
  const results = [];
  const text = String(cssCode || "");
  let depth = 0;
  const lines = text.split("\n");
  lines.forEach((lineText, idx) => {
    for (const ch of lineText) {
      if (ch === "{") depth++;
      if (ch === "}") depth--;
      if (depth < 0) {
        results.push({
          line: idx + 1, column: 1, severity: "error",
          code: "E_CSS_EXTRA_BRACE",
          message: "多咗一個閉合大括號 }",
          suggestion: "刪除多餘嘅 }",
        });
        depth = 0;
      }
    }
  });
  if (depth > 0) {
    results.push({
      line: lines.length, column: 1, severity: "error",
      code: "E_CSS_UNCLOSED_BRACE",
      message: `仲有 ${depth} 個大括號 { 未閉合`,
      suggestion: "喺 CSS 尾段補上對應數量嘅 }",
    });
  }
  return results;
}

export function analyzeJsSyntax(jsCode) {
  const results = [];
  const lines = String(jsCode || "").split("\n");
  lines.forEach((lineText, idx) => {
    const trimmed = lineText.trim();
    if (/^(var|let|const)\s+[a-zA-Z_$][\w$]*\s*=/.test(trimmed) && !trimmed.endsWith(";") && !trimmed.endsWith(",")) {
      results.push({
        line: idx + 1, column: trimmed.length + 1, severity: "warning",
        code: "W_JS_SEMICOLON",
        message: "變數宣告語句結尾可能缺少分號 ;",
        suggestion: "喺行尾加上分號 ;",
        lineIndex: idx, appendText: ";",
      });
    }
  });
  return results;
}

export function analyzeAllHtmlCssJs(html, css, jsList = []) {
  const results = [...analyzeHtmlCssJs(html), ...analyzeCssSyntax(css)];
  jsList.forEach((code) => {
    results.push(...analyzeJsSyntax(code));
  });
  return results;
}
// ======== [3/3] END ========