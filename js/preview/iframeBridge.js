// ======== [1/3] Iframe 橋接初始化、Sandbox 安全設定與 Fetch 攔截控制 ========
import { APP_CONFIG } from "../config.js";

let previewIframe = null;
let allowFetch = APP_CONFIG.PREVIEW_LAYOUT.ALLOW_FETCH_DEFAULT;

export function initIframeBridge() {
  previewIframe = document.getElementById("previewIframe");
  if (!previewIframe) {
    console.warn("搵唔到 #previewIframe");
    return;
  }

  previewIframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
  bindIframeMessages();
  bindFetchToggle();
  bindRunTestEvent();

  // 確保 iframe 載入完成後有初始內容
  previewIframe.addEventListener("load", () => {
    console.info("預覽 iframe 已載入");
  });
}

function bindIframeMessages() {
  window.addEventListener("message", (event) => {
    const iframe = document.getElementById("previewIframe");
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;

    if (data.type === "console") {
      window.dispatchEvent(new CustomEvent("app:preview-console", {
        detail: { level: data.level, args: data.args, timestamp: Date.now() }
      }));
    }
    if (data.type === "error") {
      window.dispatchEvent(new CustomEvent("app:preview-error", {
        detail: { message: data.message, stack: data.stack, line: data.line, column: data.column }
      }));
    }
  });
}

function bindFetchToggle() {
  const chk = document.getElementById("chkAllowFetch");
  if (!chk) return;
  chk.checked = allowFetch;
  chk.addEventListener("change", () => {
    allowFetch = chk.checked;
    window.dispatchEvent(new CustomEvent("app:fetch-policy-change", {
      detail: { allowFetch }
    }));
  });
}

export function getFetchPolicy() {
  return allowFetch;
}

export function setFetchPolicy(allow) {
  allowFetch = Boolean(allow);
  const chk = document.getElementById("chkAllowFetch");
  if (chk) chk.checked = allowFetch;
}
// ======== [1/3] END ========

// ======== [2/3] 組合 HTML+CSS+JS 注入與 Console/錯誤捕捉腳本 ========
export function buildPreviewDocument({ html = "", css = "", jsList = [] }) {
  const bridgeScript = `
<script>
(function(){
  var ALLOW_FETCH = ${allowFetch ? "true" : "false"};
  var origFetch = window.fetch;
  if (!ALLOW_FETCH && origFetch) {
    window.fetch = function() {
      return Promise.reject(new Error("fetch 已被禁止，請先於預覽工具列允許 fetch"));
    };
  }
  function post(type, payload) {
    parent.postMessage(Object.assign({ type: type }, payload || {}), "*");
  }
  ["log","warn","error","info"].forEach(function(level){
    var orig = console[level];
    console[level] = function(){
      var args = Array.prototype.slice.call(arguments).map(function(a){
        try { return typeof a === "object" ? JSON.stringify(a) : String(a); }
        catch(e){ return String(a); }
      });
      post("console", { level: level, args: args });
      if (orig) orig.apply(console, arguments);
    };
  });
  window.onerror = function(msg, src, line, col, err){
    post("error", { message: msg, line: line, column: col, stack: err && err.stack ? err.stack : "" });
  };
})();
<\/script>`;

  const safeJs = (jsList || [])
    .filter((code) => typeof code === "string" && code.trim().length > 0)
    .map((code) => `<script>\n${code.replace(/<\/script>/gi, "<\\/script>")}\n<\/script>`)
    .join("\n");

  if (html && /<html[\s>]/i.test(html)) {
    const injectedHead = `<head><style>\n${css}\n</style>${bridgeScript}`;
    return html
      .replace(/<head([^>]*)>/i, (m, attrs) => injectedHead.replace("<head>", `<head${attrs}>`))
      .replace(/<\/body>/i, `${safeJs}\n</body>`);
  }

  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><style>\n${css}\n</style>${bridgeScript}</head><body>\n${html}\n${safeJs}\n</body></html>`;
}

export function renderPreview(payload) {
  previewIframe = document.getElementById("previewIframe");
  if (!previewIframe) return;

  const docHtml = buildPreviewDocument(payload || {});
  previewIframe.srcdoc = docHtml;

  // 後備：部分 Safari 對 srcdoc 更新慢，再用 contentDocument 寫入一次
  setTimeout(() => {
    try {
      if (previewIframe.contentDocument && previewIframe.contentDocument.body &&
          previewIframe.contentDocument.body.innerHTML.trim() === "") {
        previewIframe.contentDocument.open();
        previewIframe.contentDocument.write(docHtml);
        previewIframe.contentDocument.close();
      }
    } catch {}
  }, 80);

  window.dispatchEvent(new CustomEvent("app:preview-rendered", {
    detail: { bytes: docHtml.length }
  }));
}

function bindRunTestEvent() {
  window.addEventListener("app:run-test", () => {
    window.dispatchEvent(new CustomEvent("app:preview-run-request"));
  });
}

export function clearPreview() {
  if (!previewIframe) return;
  previewIframe.srcdoc = "<!DOCTYPE html><html><body></body></html>";
}

export function getPreviewWindow() {
  return previewIframe ? previewIframe.contentWindow : null;
}
// ======== [2/3] END ========

// ======== [3/3] 渲染預覽文件、清理與對外事件派發 (完整結構) ========
export function renderPreview(payload) {
  if (!previewIframe) previewIframe = document.getElementById("previewIframe");
  if (!previewIframe) return;

  const docHtml = buildPreviewDocument(payload);
  previewIframe.srcdoc = docHtml;

  window.dispatchEvent(new CustomEvent("app:preview-rendered", {
    detail: { bytes: docHtml.length }
  }));
}

function bindRunTestEvent() {
  window.addEventListener("app:run-test", () => {
    window.dispatchEvent(new CustomEvent("app:preview-run-request"));
  });
}

export function clearPreview() {
  if (!previewIframe) return;
  previewIframe.srcdoc = "<!DOCTYPE html><html><body></body></html>";
}

export function getPreviewWindow() {
  return previewIframe ? previewIframe.contentWindow : null;
}
// ======== [3/3] END ========
