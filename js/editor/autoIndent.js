// ======== [1/3] 自動縮排規則、括號配對與 2/4 空白鍵計算 (括號內每行 2 空白鍵、嵌套 4 空白鍵) ========
import { APP_CONFIG } from "../config.js";

const INDENT_2 = APP_CONFIG.PREVIEW_LAYOUT.INDENT_SINGLE; // "  "
const INDENT_4 = APP_CONFIG.PREVIEW_LAYOUT.INDENT_NESTED; // "    "

export function getIndentForDepth(depth) {
  const safeDepth = Math.max(0, Number(depth) || 0);
  if (safeDepth === 0) return "";
  if (safeDepth === 1) return INDENT_2;
  return INDENT_4 + INDENT_2.repeat(Math.max(0, safeDepth - 2));
}

export function calculateLineIndent(lineText) {
  let depth = 0;
  for (const ch of String(lineText || "")) {
    if (ch === "{" || ch === "(" || ch === "[") depth += 1;
    if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
  }
  return getIndentForDepth(depth);
}

export function autoIndentText(rawCode, language = "javascript") {
  const lines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
  const openTokens = ["{", "(", "["];
  const closeTokens = ["}", ")", "]"];
  let depth = 0;
  const formatted = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      formatted.push("");
      continue;
    }

    const startsWithClose = closeTokens.some((t) => trimmed.startsWith(t));
    if (startsWithClose) depth = Math.max(0, depth - 1);

    const indent = getIndentForDepth(depth);
    formatted.push(indent + trimmed);

    const opens = openTokens.reduce((n, t) => n + countChar(trimmed, t), 0);
    const closes = closeTokens.reduce((n, t) => n + countChar(trimmed, t), 0);
    depth = Math.max(0, depth + opens - closes);
  }

  return formatted.join("\n");
}

function countChar(str, ch) {
  let count = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === ch) count++;
  }
  return count;
}
// ======== [1/3] END ========

// ======== [2/3] 編輯器括號自動補齊、選取包覆與 Enter 換行自動對齊 (Keymap 擴充) ========
const PAIRS = {
  "(": ")",
  "{": "}",
  "[": "]",
  "\"": "\"",
  "'": "'",
  "`": "`",
};

export function handleAutoPairKeydown(event) {
  const { key, target } = event;
  if (!target || !(target.tagName === "TEXTAREA" || target.isContentEditable)) {
    return false;
  }

  const start = target.selectionStart ?? 0;
  const end = target.selectionEnd ?? 0;
  const value = target.value ?? "";

  if (PAIRS[key]) {
    const closeChar = PAIRS[key];
    const selected = value.slice(start, end);
    event.preventDefault();
    const replacement = key + selected + closeChar;
    target.setRangeText(replacement, start, end, "end");
    if (!selected) {
      target.selectionStart = target.selectionEnd = start + 1;
    }
    target.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  if (key === "Backspace" && start === end && start > 0) {
    const prev = value[start - 1];
    const next = value[start];
    if (PAIRS[prev] && PAIRS[prev] === next) {
      event.preventDefault();
      target.setRangeText("", start - 1, start + 1, "end");
      target.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
  }

  return false;
}

export function handleAutoIndentEnter(event) {
  const { key, target } = event;
  if (key !== "Enter" || !target) return false;
  const start = target.selectionStart ?? 0;
  const value = target.value ?? "";
  const before = value.slice(0, start);
  const currentLine = before.split("\n").pop() || "";
  const indent = calculateLineIndent(currentLine);

  if (indent || /[{([]\s*$/.test(currentLine)) {
    event.preventDefault();
    const nextIndent = /[{([]\s*$/.test(currentLine) ? indent + INDENT_2 : indent;
    target.setRangeText("\n" + nextIndent, start, target.selectionEnd ?? start, "end");
    target.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  return false;
}

export function bindAutoIndentToTextarea(textareaEl) {
  if (!textareaEl) return () => {};
  const onKeyDown = (e) => {
    if (handleAutoPairKeydown(e)) return;
    handleAutoIndentEnter(e);
  };
  textareaEl.addEventListener("keydown", onKeyDown);
  return () => textareaEl.removeEventListener("keydown", onKeyDown);
}
// ======== [2/3] END ========

// ======== [3/3] 格式化入口、CodeMirror 6 擴充預留與檔案語言對應 (完整結構) ========
export function formatCurrentFile(fileId, content) {
  const lang = mapLangByFile(fileId);
  if (lang === "css") {
    return String(content || "")
      .replace(/\s*\{\s*/g, " {\n" + INDENT_2)
      .replace(/;\s*/g, ";\n" + INDENT_2)
      .replace(/\s*\}\s*/g, "\n}\n");
  }
  return autoIndentText(content, lang);
}

function mapLangByFile(fileId) {
  if (fileId === "css") return "css";
  if (fileId === "html") return "html";
  if (fileId === "py") return "python";
  return "javascript";
}

export function getCodeMirrorIndentExtension() {
  return {
    indentUnit: INDENT_2,
    tabSize: APP_CONFIG.EDITOR.TAB_SIZE,
    indentOnInput: /^\s*[{}()[\]]$/,
    bracketMatching: true,
    closeBrackets: true,
  };
}
// ======== [3/3] END ========