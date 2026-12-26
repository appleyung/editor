// ======== [1/4] Snippet 管理器初始化、分類渲染與自訂 Snippet 讀寫 ========
import {
  HTML_SNIPPETS,
  HTML_MEDIA_MORE,
  CSS_SNIPPETS,
  JS_SNIPPETS,
  applySnippetParams,
  getDefaultParamValues,
} from "./snippetData.js";
import { getFileContent } from "../editor/editorManager.js";
import { showToast } from "../ui/toast.js";

const CUSTOM_SNIPPETS_KEY = "webide_custom_snippets_v1";

export function initSnippetManager() {
  renderSnippetPanel();
  bindSnippetSearch();
  bindCustomSnippetAdd();
  bindQuickShortcutExpand();
  bindDrawerResize();
}

function bindDrawerResize() {
  const panel = document.getElementById("snippetPanel");
  if (!panel) return;

  let startY = 0;
  let startHeight = 0;
  let dragging = false;

  const onStart = (clientY) => {
    if (!panel.classList.contains("mobile-open")) return;
    dragging = true;
    startY = clientY;
    startHeight = panel.getBoundingClientRect().height;
    document.body.style.userSelect = "none";
  };

  const onMove = (clientY) => {
    if (!dragging) return;
    const delta = startY - clientY;
    const maxH = window.innerHeight * 0.88;
    const minH = 160;
    const nextH = Math.max(minH, Math.min(maxH, startHeight + delta));
    panel.style.height = `${nextH}px`;
  };

  const onEnd = () => {
    dragging = false;
    document.body.style.userSelect = "";
  };

  panel.addEventListener("touchstart", (e) => {
    const y = e.touches?.[0]?.clientY;
    const rect = panel.getBoundingClientRect();
    if (y && y - rect.top <= 36) {
      onStart(y);
    }
  }, { passive: true });

  panel.addEventListener("touchmove", (e) => {
    const y = e.touches?.[0]?.clientY;
    if (y) onMove(y);
  }, { passive: true });

  panel.addEventListener("touchend", onEnd);

  panel.addEventListener("mousedown", (e) => {
    const rect = panel.getBoundingClientRect();
    if (e.clientY - rect.top <= 36) {
      onStart(e.clientY);
      const mMove = (ev) => onMove(ev.clientY);
      const mUp = () => {
        onEnd();
        window.removeEventListener("mousemove", mMove);
        window.removeEventListener("mouseup", mUp);
      };
      window.addEventListener("mousemove", mMove);
      window.addEventListener("mouseup", mUp);
    }
  });
}

export function loadCustomSnippets() {
  try {
    const raw = localStorage.getItem(CUSTOM_SNIPPETS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveCustomSnippets(list) {
  try {
    localStorage.setItem(CUSTOM_SNIPPETS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    showToast("自訂 Snippet 儲存失敗", "warn");
  }
}

export function addCustomSnippet({ label, template, category = "自訂" }) {
  if (!label || !template) return null;
  const list = loadCustomSnippets();
  const item = {
    id: `custom_${Date.now()}`,
    label: String(label),
    shortcut: `!${label.toLowerCase().replace(/\s+/g, "")}`,
    category,
    template: String(template),
    params: [],
    custom: true,
  };
  list.unshift(item);
  saveCustomSnippets(list);
  renderSnippetPanel();
  showToast(`已加入自訂 Snippet：${label}`, "success");
  return item;
}
// ======== [1/4] END ========

// ======== [2/4] Snippet 面板渲染、分類摺疊與點擊插入/參數表單流程 ========
function getSnippetsForActiveFile(fileId) {
  if (fileId === "css") return [...CSS_SNIPPETS, ...loadCustomSnippets()];
  if (fileId === "js1" || fileId === "js2" || fileId === "js3") {
    return [...JS_SNIPPETS, ...loadCustomSnippets()];
  }
  return [...HTML_SNIPPETS, ...HTML_MEDIA_MORE, ...loadCustomSnippets()];
}

function renderSnippetPanel(filterText = "") {
  const container = document.getElementById("snippetContainer");
  if (!container) return;
  container.innerHTML = "";

  const activeFile = document.querySelector(".file-tab.active")?.dataset.file || "html";
  const snippets = getSnippetsForActiveFile(activeFile);
  const keyword = filterText.trim().toLowerCase();

  const filtered = snippets.filter((s) =>
    !keyword ||
    s.label.toLowerCase().includes(keyword) ||
    s.shortcut.toLowerCase().includes(keyword) ||
    (s.category || "").toLowerCase().includes(keyword)
  );

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "snippet-empty";
    empty.textContent = "搵唔到相符 Snippet";
    container.appendChild(empty);
    return;
  }

  const grouped = {};
  filtered.forEach((s) => {
    const cat = s.category || "其他";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(s);
  });

  Object.entries(grouped).forEach(([category, items]) => {
    const section = document.createElement("div");
    section.className = "snippet-category";

    const header = document.createElement("div");
    header.className = "snippet-category-header";
    header.textContent = category;
    header.addEventListener("click", () => section.classList.toggle("collapsed"));

    const body = document.createElement("div");
    body.className = "snippet-category-body";

    items.forEach((snippet) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "snippet-item";
      btn.textContent = snippet.label;
      btn.title = `${snippet.shortcut} — ${snippet.label}`;
      btn.addEventListener("click", () => handleSnippetClick(snippet));
      body.appendChild(btn);
    });

    section.append(header, body);
    container.appendChild(section);
  });
}
// ======== [2/4] END ========

// ======== [3/4] 參數化表單彈出、插入至編輯器與快捷展開 (例如 !btn + Tab) ========
function handleSnippetClick(snippet) {
  if (!snippet.params || snippet.params.length === 0) {
    insertSnippetText(applySnippetParams(snippet, {}));
    return;
  }
  const defaults = getDefaultParamValues(snippet);
  const form = document.createElement("div");
  form.className = "snippet-param-form";
  form.innerHTML = `<strong style="font-size:var(--fs-xs);color:var(--pri);">${snippet.label} 參數</strong>`;

  const inputs = {};
  snippet.params.forEach((p) => {
    const label = document.createElement("label");
    label.textContent = p.label;
    const input = document.createElement("input");
    input.type = "text";
    input.value = defaults[p.key] ?? "";
    inputs[p.key] = input;
    label.appendChild(input);
    form.appendChild(label);
  });

  const actions = document.createElement("div");
  actions.className = "snippet-param-actions";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "取消";
  cancel.addEventListener("click", () => form.remove());

  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.textContent = "插入";
  confirm.className = "zip-open-btn";
  confirm.addEventListener("click", () => {
    const values = {};
    Object.entries(inputs).forEach(([k, el]) => { values[k] = el.value; });
    insertSnippetText(applySnippetParams(snippet, values));
    form.remove();
  });

  actions.append(cancel, confirm);
  form.appendChild(actions);

  const container = document.getElementById("snippetContainer");
  if (container) container.prepend(form);
}

export function insertSnippetText(text) {
  const ta = document.getElementById("editorFallbackTextarea");
  if (ta) {
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    ta.setRangeText(text, start, end, "end");
    ta.focus();
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    showToast("已插入 Snippet", "success", 1500);
    return;
  }
  window.dispatchEvent(new CustomEvent("app:insert-snippet", {
    detail: { text }
  }));
  showToast("已插入 Snippet", "success", 1500);
}
// ======== [3/4] END ========

// ======== [4/4] 搜尋列、自訂新增表單、快捷詞展開與手機抽屜整合 (完整結構) ========
function bindSnippetSearch() {
  const panel = document.getElementById("snippetPanel");
  if (!panel || panel.querySelector(".snippet-search")) return;

  const searchWrap = document.createElement("div");
  searchWrap.className = "snippet-search";
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "搜尋 Snippet / 快捷詞...";
  input.addEventListener("input", () => renderSnippetPanel(input.value));
  searchWrap.appendChild(input);
  panel.insertBefore(searchWrap, panel.querySelector("#snippetContainer"));
}

function bindCustomSnippetAdd() {
  const panel = document.getElementById("snippetPanel");
  if (!panel || panel.querySelector(".snippet-custom-add")) return;

  const wrap = document.createElement("div");
  wrap.className = "snippet-custom-add";
  const labelIn = document.createElement("input");
  labelIn.type = "text";
  labelIn.placeholder = "自訂名稱";
  const tplIn = document.createElement("input");
  tplIn.type = "text";
  tplIn.placeholder = "HTML/Code 模板";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "+";
  btn.addEventListener("click", () => {
    if (!labelIn.value || !tplIn.value) {
      showToast("請輸入名稱與模板", "warn");
      return;
    }
    addCustomSnippet({ label: labelIn.value, template: tplIn.value });
    labelIn.value = "";
    tplIn.value = "";
  });
  wrap.append(labelIn, tplIn, btn);
  panel.appendChild(wrap);
}

function bindQuickShortcutExpand() {
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const ta = document.getElementById("editorFallbackTextarea");
    if (!ta || document.activeElement !== ta) return;
    const pos = ta.selectionStart ?? 0;
    const before = ta.value.slice(0, pos);
    const match = before.match(/(![a-zA-Z0-9_-]+)$/);
    if (!match) return;
    const token = match[1];
    const snippet = [...HTML_SNIPPETS, ...CSS_SNIPPETS, ...JS_SNIPPETS, ...loadCustomSnippets()]
      .find((s) => s.shortcut.toLowerCase() === token.toLowerCase());
    if (!snippet) return;
    e.preventDefault();
    const replacement = applySnippetParams(snippet, getDefaultParamValues(snippet));
    ta.setRangeText(replacement, pos - token.length, pos, "end");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    showToast(`已展開 ${token}`, "success", 1200);
  });
}
// ======== [4/4] END ========
