// ======== [1/3] HTML 常用 Snippet 定義 (按鈕、輸入框、表單、表格、多媒體與容器) ========
export const HTML_SNIPPETS = Object.freeze([
  {
    id: "btn",
    label: "<button>",
    shortcut: "!btn",
    category: "表單與按鈕",
    template: '<button type="button" id="{{id}}" class="{{class}}">{{text}}</button>',
    params: [
      { key: "id", label: "ID", default: "btn1" },
      { key: "class", label: "Class", default: "btn" },
      { key: "text", label: "按鈕文字", default: "點我" },
    ],
  },
  {
    id: "input",
    label: "<input>",
    shortcut: "!input",
    category: "表單與按鈕",
    template: '<input type="text" id="{{id}}" name="{{name}}" placeholder="{{placeholder}}" />',
    params: [
      { key: "id", label: "ID", default: "input1" },
      { key: "name", label: "Name", default: "field1" },
      { key: "placeholder", label: "提示文字", default: "請輸入..." },
    ],
  },
  {
    id: "form",
    label: "<form>",
    shortcut: "!form",
    category: "表單與按鈕",
    template: '<form id="{{id}}" class="{{class}}" action="{{action}}" method="post">\n  <button type="submit">送出</button>\n</form>',
    params: [
      { key: "id", label: "ID", default: "form1" },
      { key: "class", label: "Class", default: "form" },
      { key: "action", label: "Action", default: "#" },
    ],
  },
  {
    id: "table",
    label: "<table>",
    shortcut: "!table",
    category: "資料與版面",
    template: '<table id="{{id}}" class="{{class}}">\n  <thead><tr><th>標題 1</th><th>標題 2</th></tr></thead>\n  <tbody><tr><td>內容 1</td><td>內容 2</td></tr></tbody>\n</table>',
    params: [
      { key: "id", label: "ID", default: "table1" },
      { key: "class", label: "Class", default: "table" },
    ],
  },
  {
    id: "div",
    label: "<div>",
    shortcut: "!div",
    category: "資料與版面",
    template: '<div id="{{id}}" class="{{class}}">\n  {{content}}\n</div>',
    params: [
      { key: "id", label: "ID", default: "box1" },
      { key: "class", label: "Class", default: "box" },
      { key: "content", label: "內容", default: "內容" },
    ],
  },
  {
    id: "img",
    label: "<img>",
    shortcut: "!img",
    category: "多媒體",
    template: '<img src="{{src}}" alt="{{alt}}" width="{{width}}" />',
    params: [
      { key: "src", label: "圖片路徑", default: "image.png" },
      { key: "alt", label: "替代文字", default: "圖片" },
      { key: "width", label: "寬度", default: "200" },
    ],
  },
  {
    id: "a",
    label: "<a>",
    shortcut: "!a",
    category: "資料與版面",
    template: '<a href="{{href}}" target="{{target}}">{{text}}</a>',
    params: [
      { key: "href", label: "連結", default: "#" },
      { key: "target", label: "Target", default: "_self" },
      { key: "text", label: "文字", default: "連結文字" },
    ],
  },
  {
    id: "select",
    label: "<select>",
    shortcut: "!select",
    category: "表單與按鈕",
    template: '<select id="{{id}}" name="{{name}}">\n  <option value="1">選項 1</option>\n  <option value="2">選項 2</option>\n</select>',
    params: [
      { key: "id", label: "ID", default: "select1" },
      { key: "name", label: "Name", default: "select1" },
    ],
  },
  {
    id: "textarea",
    label: "<textarea>",
    shortcut: "!textarea",
    category: "表單與按鈕",
    template: '<textarea id="{{id}}" name="{{name}}" rows="4" placeholder="{{placeholder}}"></textarea>',
    params: [
      { key: "id", label: "ID", default: "textarea1" },
      { key: "name", label: "Name", default: "textarea1" },
      { key: "placeholder", label: "提示", default: "輸入多行文字..." },
    ],
  },
  {
    id: "video",
    label: "<video>",
    shortcut: "!video",
    category: "多媒體",
    template: '<video id="{{id}}" src="{{src}}" controls width="{{width}}"></video>',
    params: [
      { key: "id", label: "ID", default: "video1" },
      { key: "src", label: "影片路徑", default: "video.mp4" },
      { key: "width", label: "寬度", default: "320" },
    ],
  },
]);
// ======== [1/3] END ========

// ======== [2/3] 其餘 HTML（audio/canvas）、CSS 與 JS 常用 Snippet 定義 ========
export const HTML_MEDIA_MORE = Object.freeze([
  {
    id: "audio",
    label: "<audio>",
    shortcut: "!audio",
    category: "多媒體",
    template: '<audio id="{{id}}" src="{{src}}" controls></audio>',
    params: [
      { key: "id", label: "ID", default: "audio1" },
      { key: "src", label: "音訊路徑", default: "audio.mp3" },
    ],
  },
  {
    id: "canvas",
    label: "<canvas>",
    shortcut: "!canvas",
    category: "多媒體",
    template: '<canvas id="{{id}}" width="{{width}}" height="{{height}}"></canvas>',
    params: [
      { key: "id", label: "ID", default: "canvas1" },
      { key: "width", label: "寬", default: "320" },
      { key: "height", label: "高", default: "200" },
    ],
  },
]);

export const CSS_SNIPPETS = Object.freeze([
  {
    id: "flex-center",
    label: "Flex 置中",
    shortcut: "!flex",
    category: "CSS 版面",
    template: 'display: flex;\nalign-items: center;\njustify-content: center;',
    params: [],
  },
  {
    id: "grid-cols",
    label: "Grid 兩欄",
    shortcut: "!grid",
    category: "CSS 版面",
    template: 'display: grid;\ngrid-template-columns: repeat(2, 1fr);\ngap: 12px;',
    params: [],
  },
  {
    id: "box-shadow",
    label: "陰影",
    shortcut: "!shadow",
    category: "CSS 視覺",
    template: 'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);',
    params: [],
  },
]);

export const JS_SNIPPETS = Object.freeze([
  {
    id: "console-log",
    label: "console.log",
    shortcut: "!log",
    category: "JS 除錯",
    template: 'console.log("{{text}}", {{varName}});',
    params: [
      { key: "text", label: "標籤文字", default: "debug" },
      { key: "varName", label: "變數", default: "value" },
    ],
  },
  {
    id: "add-event",
    label: "addEventListener",
    shortcut: "!event",
    category: "JS 事件",
    template: 'document.getElementById("{{id}}").addEventListener("{{event}}", function (e) {\n  console.log("{{event}}", e);\n});',
    params: [
      { key: "id", label: "元素 ID", default: "btn1" },
      { key: "event", label: "事件名稱", default: "click" },
    ],
  },
  {
    id: "fetch-get",
    label: "fetch GET",
    shortcut: "!fetch",
    category: "JS 網絡",
    template: 'fetch("{{url}}")\n  .then(function (r) { return r.json(); })\n  .then(function (data) { console.log(data); });',
    params: [
      { key: "url", label: "URL", default: "https://example.com/api" },
    ],
  },
]);
// ======== [2/3] END ========

// ======== [3/3] 類別查詢、快捷詞搜尋與參數套用工具函式 (完整結構) ========
export const ALL_SNIPPET_CATEGORIES = Object.freeze([
  ...HTML_SNIPPETS,
  ...HTML_MEDIA_MORE,
  ...CSS_SNIPPETS,
  ...JS_SNIPPETS,
]);

export function findSnippetById(snippetId) {
  return ALL_SNIPPET_CATEGORIES.find((s) => s.id === snippetId) || null;
}

export function findSnippetByShortcut(shortcutToken) {
  const token = String(shortcutToken || "").trim().toLowerCase();
  return ALL_SNIPPET_CATEGORIES.find((s) => s.shortcut.toLowerCase() === token) || null;
}

export function applySnippetParams(snippet, paramValues = {}) {
  if (!snippet) return "";
  let output = snippet.template;
  (snippet.params || []).forEach((p) => {
    const val = paramValues[p.key] !== undefined ? paramValues[p.key] : p.default;
    output = output.replace(new RegExp(`\\{\\{${p.key}\\}\\}`, "g"), String(val ?? ""));
  });
  return output;
}

export function getDefaultParamValues(snippet) {
  const map = {};
  (snippet?.params || []).forEach((p) => {
    map[p.key] = p.default;
  });
  return map;
}
// ======== [3/3] END ========
