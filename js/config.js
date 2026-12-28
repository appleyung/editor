// ======== [1/1] App Config ========
export const APP_NAME = "Web Visual IDE";
export const APP_VERSION = "1.0.0";

export const FILES = [
  { id: "html", name: "index.html", lang: "html", default: true },
  { id: "css", name: "style.css", lang: "css", default: true },
  { id: "js1", name: "script1.js", lang: "javascript", default: true },
  { id: "js2", name: "script2.js", lang: "javascript", default: true },
  { id: "js3", name: "script3.js", lang: "javascript", default: true },
  { id: "py", name: "main.py", lang: "python", default: false },
];

export const DIAGNOSE_ORDER = [
  "htmlJs",
  "python",
  "cmdBat",
  "powershell",
  "swift",
  "csharp",
  "cpp",
  "rust",
  "dll",
];

export const TRANSLATE_LANGS = [
  { id: "zh", label: "繁體中文", model: "zh" },
  { id: "en", label: "English", model: "en" },
  { id: "id", label: "Bahasa Indonesia", model: "id" },
];

export const UPLOAD_LIMITS = {
  mobileHardMB: 50,
  desktopWarnMB: 50,
  zipMobileMaxMB: 200,
  zipWarnMB: 30,
};

export const SNIPPET_DRAWER = {
  minH: 160,
  maxH: "88dvh",
  defaultH: "55dvh",
};

export const GRID_SNAP = {
  default: 10,
  options: [5, 10],
};

export const PREVIEW_SANDBOX =
  "allow-scripts allow-same-origin allow-forms";

export const DEBOUNCE = {
  translate: 2000,
  previewSync: 400,
  draftSave: 1500,
};

export const STORAGE_KEYS = {
  drafts: "wvi_drafts",
  versions: "wvi_versions",
  theme: "wvi_theme",
  snippets: "wvi_snippets",
  settings: "wvi_settings",
};

export const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Preview</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <h1>Hello, Web Visual IDE</h1>
  <button type="button" id="btn">點我</button>
  <script src="script1.js"></script>
  <script src="script2.js"></script>
  <script src="script3.js"></script>
</body>
</html>`;

export const DEFAULT_CSS = `body {
  font-family: system-ui, sans-serif;
  margin: 2rem;
  background: #f8f9fa;
  color: #222;
}

h1 {
  color: #6c5ce7;
}

button {
  padding: 0.6rem 1.2rem;
  border-radius: 999px;
  border: none;
  background: #6c5ce7;
  color: #fff;
  cursor: pointer;
  font-size: 1rem;
}

button:hover {
  background: #7d6ff0;
}`;

export const DEFAULT_JS1 = `document.getElementById("btn")?.addEventListener("click", () => {
  alert("Hello from script1.js");
});`;

export const DEFAULT_JS2 = `// script2.js — add your code here
console.log("script2 loaded");`;

export const DEFAULT_JS3 = `// script3.js — add your code here
console.log("script3 loaded");`;

export const DEFAULT_PY = `# main.py
print("Hello from Python")`;
// ======== [1/1] END ========
