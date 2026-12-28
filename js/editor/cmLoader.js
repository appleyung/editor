// ======== [1/1] CodeMirror 6 CDN Loader (multi-CDN fallback) ========
let cached = null;

const CDNS = [
  {
    name: "jsdelivr",
    base: (pkg, ver) =>
      `https://cdn.jsdelivr.net/npm/${pkg}@${ver}/+esm`,
  },
  {
    name: "esm.sh",
    base: (pkg, ver) => `https://esm.sh/${pkg}@${ver}`,
  },
];

const PKGS = [
  ["codemirror", "6.0.1"],
  ["@codemirror/state", "6.4.1"],
  ["@codemirror/view", "6.34.1"],
  ["@codemirror/commands", "6.7.1"],
  ["@codemirror/lang-html", "6.4.9"],
  ["@codemirror/lang-css", "6.3.1"],
  ["@codemirror/lang-javascript", "6.2.2"],
  ["@codemirror/lang-python", "6.1.6"],
  ["@codemirror/theme-one-dark", "6.1.2"],
];

async function importAll(cdn) {
  const mods = await Promise.all(
    PKGS.map(([pkg, ver]) => import(cdn.base(pkg, ver)))
  );
  const [
    cmPkg, statePkg, viewPkg, cmdPkg,
    htmlPkg, cssPkg, jsPkg, pyPkg, themePkg,
  ] = mods;

  const EditorView = viewPkg.EditorView || cmPkg.EditorView;
  const EditorState = statePkg.EditorState;
  const basicSetup = cmPkg.basicSetup;
  if (!EditorView || !EditorState || !basicSetup) {
    throw new Error("CM exports missing from " + cdn.name);
  }
  return {
    EditorView,
    EditorState,
    basicSetup,
    oneDark: themePkg.oneDark,
    keymap: viewPkg.keymap,
    defaultKeymap: cmdPkg.defaultKeymap,
    history: cmdPkg.history,
    historyKeymap: cmdPkg.historyKeymap,
    indentWithTab: cmdPkg.indentWithTab,
    langExt: {
      html: htmlPkg.html(),
      css: cssPkg.css(),
      javascript: jsPkg.javascript(),
      python: pyPkg.python(),
    },
  };
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, rej) =>
      setTimeout(() => rej(new Error(label + " timeout " + ms + "ms")), ms)
    ),
  ]);
}

export async function loadCodeMirror() {
  if (cached) return cached;
  let lastErr;
  for (const cdn of CDNS) {
    try {
      console.info("[cm] trying", cdn.name);
      cached = await withTimeout(importAll(cdn), 20000, cdn.name);
      console.info("[cm] loaded via", cdn.name);
      return cached;
    } catch (e) {
      console.warn("[cm] failed", cdn.name, e);
      lastErr = e;
    }
  }
  throw lastErr || new Error("All CDNs failed");
}

export function langForFile(fileId) {
  if (fileId === "html") return "html";
  if (fileId === "css") return "css";
  if (fileId === "py") return "python";
  return "javascript";
}
// ======== [1/1] END ========
