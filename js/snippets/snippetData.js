// ======== [1/1] Snippet Data ========
export const SNIPPETS = {
  html: [
    { id: "btn", label: "Button", code: '<button type="button">點我</button>' },
    { id: "input", label: "Input", code: '<input type="text" placeholder="輸入文字" />' },
    { id: "form", label: "Form", code: `<form action="#" method="post">
  <label>名稱 <input name="name" required /></label>
  <button type="submit">送出</button>
</form>` },
    { id: "table", label: "Table", code: `<table>
  <thead><tr><th>欄1</th><th>欄2</th></tr></thead>
  <tbody><tr><td>A</td><td>B</td></tr></tbody>
</table>` },
    { id: "div", label: "Div", code: '<div class="box"></div>' },
    { id: "img", label: "Img", code: '<img src="" alt="描述" width="200" />' },
    { id: "a", label: "Link", code: '<a href="#" target="_blank" rel="noopener">連結</a>' },
    { id: "select", label: "Select", code: `<select>
  <option value="">請選擇</option>
  <option value="1">選項一</option>
</select>` },
    { id: "textarea", label: "Textarea", code: '<textarea rows="4" placeholder="多行文字"></textarea>' },
    { id: "video", label: "Video", code: '<video controls src="" width="320"></video>' },
    { id: "audio", label: "Audio", code: '<audio controls src=""></audio>' },
    { id: "canvas", label: "Canvas", code: '<canvas id="c" width="300" height="150"></canvas>' },
  ],
  css: [
    { id: "flex", label: "Flex Center", code: `display: flex;
align-items: center;
justify-content: center;` },
    { id: "grid", label: "Grid 2-col", code: `display: grid;
grid-template-columns: 1fr 1fr;
gap: 1rem;` },
    { id: "card", label: "Card", code: `padding: 1rem;
border-radius: 12px;
background: #fff;
box-shadow: 0 4px 16px rgba(0,0,0,.08);` },
  ],
  js: [
    { id: "ready", label: "DOM Ready", code: `document.addEventListener("DOMContentLoaded", () => {
  // ...
});` },
    { id: "click", label: "Click Handler", code: `el.addEventListener("click", (e) => {
  e.preventDefault();
});` },
    { id: "fetch", label: "Fetch JSON", code: `const res = await fetch(url);
const data = await res.json();` },
  ],
};
// ======== [1/1] END ========
