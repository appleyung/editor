// ======== [1/1] Monaco Editor CDN Loader ========
const MONACO_VER = "0.52.2";
const BASE = `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VER}/min`;

let monaco = null;

export async function loadMonaco() {
  if (monaco) return monaco;

  if (!window.require) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `${BASE}/vs/loader.js`;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  window.require.config({ paths: { vs: `${BASE}/vs` } });

  // Proxy worker so CDN scripts work cross-origin
  window.MonacoEnvironment = {
    getWorkerUrl: function (_moduleId, label) {
      const workers = {
        json: "json",
        css: "css",
        scss: "css",
        less: "css",
        html: "html",
        handlebars: "html",
        razor: "html",
        typescript: "ts",
        javascript: "ts",
      };
      const name = workers[label] ? `${workers[label]}.worker` : "editor.worker";
      const path = workers[label]
        ? `${BASE}/vs/language/${workers[label] === "ts" ? "typescript" : workers[label]}/${name}.js`
        : `${BASE}/vs/editor/editor.worker.js`;
      return URL.createObjectURL(new Blob(
        [`self.MonacoEnvironment={baseUrl:'${BASE}/'};importScripts('${path}');`],
        { type: "text/javascript" }
      ));
    },
  };

  monaco = await new Promise((resolve, reject) => {
    window.require(["vs/editor/editor.main"], () => {
      if (window.monaco) resolve(window.monaco);
      else reject(new Error("monaco missing"));
    });
  });
  return monaco;
}

export function monacoLang(fileId) {
  if (fileId === "html") return "html";
  if (fileId === "css") return "css";
  if (fileId === "py") return "python";
  return "javascript";
}

export function disposeMonaco(editor) {
  if (editor) editor.dispose();
}
// ======== [1/1] END ========
