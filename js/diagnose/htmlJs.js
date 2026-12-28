// ======== [1/1] HTML + CSS + JS Diagnose ========
/**
 * Static analysis for HTML/CSS/JS1-3.
 * Includes E_HTML_TRAILING_TEXT for noise after tags.
 */
export async function analyze({ html = "", css = "", js1 = "", js2 = "", js3 = "" }) {
  const issues = [];

  // --- HTML ---
  // Trailing text after opening tag name before attributes/> (noise)
  const trailingRe = /<([a-zA-Z][\w:-]*)\s+[^>]*?>([^<]*?)</g;
  // Simpler: tag followed immediately by non-whitespace text that looks wrong
  // Spec example: <html lang="zh-Hant">123  → trailing text after tag
  const afterTagRe = /<[a-zA-Z][^>]*>\s*([^<\s][^<]{0,40})/g;
  let m;
  const lines = html.split("\n");
  lines.forEach((line, idx) => {
    // Match > followed by non-space text before next < or end
    const re = />([^<\n]+)/g;
    let mm;
    while ((mm = re.exec(line)) !== null) {
      const text = mm[1].trim();
      // ignore pure whitespace / common text content contexts roughly
      // Flag if it looks like accidental noise right after structural tags
      if (text && /^(html|head|body|div|span|section|main|header|footer)/i.test(line)) {
        // only if the text is short alphanumeric noise
        if (/^[\d\w]{1,20}$/.test(text) && !/^(doctype)/i.test(text)) {
          issues.push({
            severity: "error",
            code: "E_HTML_TRAILING_TEXT",
            message: `標籤後多餘文字「${text}」`,
            loc: `HTML:${idx + 1}`,
            suggestion: "移除標籤結束後的多餘文字，或將其包在適當元素內",
          });
        }
      }
    }
  });

  // Unclosed tags (very basic)
  const openTags = html.match(/<[a-zA-Z][\w:-]*(?=\s|>)/g) || [];
  const closeTags = html.match(/<\/[a-zA-Z][\w:-]*>/g) || [];
  if (openTags.length > closeTags.length + 5) {
    issues.push({
      severity: "warning",
      code: "W_HTML_UNCLOSED",
      message: "可能存在未閉合標籤",
      loc: "HTML",
      suggestion: "檢查配對的結束標籤",
    });
  }

  // --- CSS ---
  const braceOpen = (css.match(/\{/g) || []).length;
  const braceClose = (css.match(/\}/g) || []).length;
  if (braceOpen !== braceClose) {
    issues.push({
      severity: "error",
      code: "E_CSS_BRACE",
      message: `大括號不匹配（開 ${braceOpen} / 閉 ${braceClose}）`,
      loc: "CSS",
    });
  }

  // --- JS ---
  [js1, js2, js3].forEach((src, i) => {
    const name = `JS${i + 1}`;
    try {
      // eslint-disable-next-line no-new-func
      new Function(src);
    } catch (err) {
      issues.push({
        severity: "error",
        code: "E_JS_SYNTAX",
        message: err.message,
        loc: name,
        suggestion: "修正語法錯誤後再執行",
      });
    }
  });

  return issues;
}
// ======== [1/1] END ========
