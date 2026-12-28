// ======== [1/1] Simulator ========
import { DEFAULT_HTML, DEFAULT_CSS, DEFAULT_JS1, DEFAULT_JS2, DEFAULT_JS3 } from "../config.js";

let allowFetch = false;

export function setAllowFetch(v) {
  allowFetch = !!v;
}

export async function run() {
  const get = (id) => window.__wvi?.editor?.getContent?.(id);
  const html = get("html") ?? DEFAULT_HTML;
  const css = get("css") ?? DEFAULT_CSS;
  const jsList = [
    get("js1") ?? DEFAULT_JS1,
    get("js2") ?? DEFAULT_JS2,
    get("js3") ?? DEFAULT_JS3,
  ];
  const py = get("py") || "";

  let doc = html
    .replace(/<link[^>]+href=["']style\.css["'][^>]*>/gi, "")
    .replace(/<script\s+src=["']script\d\.js["']\s*>\s*<\/script>/gi, "");

  if (doc.includes("</head>")) {
    doc = doc.replace("</head>", `<style>${css}</style></head>`);
  } else {
    doc = `<style>${css}</style>` + doc;
  }

  const guard = allowFetch
    ? ""
    : `window.fetch=()=>Promise.reject(new Error("fetch 已禁用"));`;
  const consoleHook = [
    "window.__simLogs=[];",
    '["log","warn","error","info"].forEach(k=>{',
    "  const o=console[k].bind(console);",
    "  console[k]=(...a)=>{window.__simLogs.push({k,args:a.map(String)});o(...a)};",
    "});",
    'window.onerror=(m,s,l,c)=>{window.__simLogs.push({k:"error",args:[String(m),l+":"+c]})};',
    'window.addEventListener("unhandledrejection",e=>{',
    '  window.__simLogs.push({k:"error",args:["Unhandled: "+e.reason]});',
    "});",
  ].join("\n");
  const js = jsList.filter(Boolean).join("\n;\n");
  const scriptBody = guard + "\n" + consoleHook + "\n" + js;
  const scriptTag = "<script>" + scriptBody + "</" + "script>";
  if (doc.includes("</body>")) {
    doc = doc.replace("</body>", scriptTag + "</body>");
  } else {
    doc += scriptTag;
  }

  const iframe = document.getElementById("previewFrame");
  if (iframe) {
    iframe.srcdoc = doc;
    window.__wvi?.showToast?.(
      "模擬測試已執行（fetch " + (allowFetch ? "允許" : "禁用") + "）",
      "success"
    );
  }

  if (py.trim()) {
    const runPy = confirm("偵測到 main.py，是否用 Pyodide 執行？");
    if (runPy) {
      try {
        const { runPython } = await import("./pythonLoader.js");
        const result = await runPython(py);
        window.__wvi?.showToast?.("Python 執行完成：" + String(result ?? "ok"), "success", 4000);
      } catch (e) {
        window.__wvi?.showToast?.("Python 錯誤：" + e.message, "error", 5000);
      }
    }
  }
}

export function init() {}
// ======== [1/1] END ========
