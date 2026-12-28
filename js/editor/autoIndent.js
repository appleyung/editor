// ======== [1/1] Auto Indent Helpers ========
/**
 * Returns indent string for next line based on current line.
 * Rule: 2 spaces inside brackets, nested 4 (no upper limit).
 */
export function nextIndent(line, cursorCol) {
  const before = line.slice(0, cursorCol);
  const open = (before.match(/[\{\[\(]/g) || []).length;
  const close = (before.match(/[\}\]\)]/g) || []).length;
  const depth = Math.max(0, open - close);
  // base 2 spaces per level; nested adds extra feel via depth*2
  return "  ".repeat(depth);
}

export function shouldIndentAfter(char) {
  return ["{", "[", "("].includes(char);
}

export function init() {}
// ======== [1/1] END ========
