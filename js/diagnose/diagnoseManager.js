// ======== [1/4] 診斷管理器初始化、固定 9 種語言順序與診斷結果渲染 (含一鍵套用入口) ========
import { DIAGNOSE_ORDER } from "../config.js";
import { getFileContent } from "../editor/editorManager.js";
import { applyErrorHighlights } from "../editor/highlight.js";
import { showToast } from "../ui/toast.js";
import { confirmRiskModal } from "../ui/modal.js";

const diagnoseState = {
  activeLang: "html",
  wasmLoadedInSession: new Set(),
  lastResults: [],
};

export function initDiagnoseManager() {
  renderLanguageBar();
  bindDiagnoseButtons();
  bindDiagnoseRequest();
}

function renderLanguageBar() {
  const panel = document.getElementById("diagnosePanel");
  if (!panel) return;
  let bar = panel.querySelector(".diagnose-lang-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "diagnose-lang-bar";
    panel.prepend(bar);
  }
  bar.innerHTML = "";

  DIAGNOSE_ORDER.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `diagnose-lang-btn${item.default ? " active" : ""}`;
    if (item.wasm) btn.classList.add("wasm-required");
    btn.dataset.lang = item.id;
    btn.textContent = item.label;
    btn.addEventListener("click", () => switchDiagnoseLanguage(item.id));
    bar.appendChild(btn);
  });
}

export function switchDiagnoseLanguage(langId) {
  const meta = DIAGNOSE_ORDER.find((d) => d.id === langId);
  if (!meta) return;

  if (meta.heavy && !diagnoseState.wasmLoadedInSession.has(langId)) {
    confirmRiskModal({
      title: `載入 ${meta.label} 重型 WASM 分析器`,
      message: `${meta.label} 嘅重型 compiler WASM 會用好多流量同記憶體，而且每次重新開頁都要再手動載入（session 唔記住，但檔案會快取）。\n確定要載入嗎？`,
      confirmText: "同意並載入 WASM",
      onConfirm: () => {
        diagnoseState.wasmLoadedInSession.add(langId);
        finalizeSwitchLanguage(meta);
      },
    });
    return;
  }
  finalizeSwitchLanguage(meta);
}

function finalizeSwitchLanguage(meta) {
  diagnoseState.activeLang = meta.id;
  document.querySelectorAll(".diagnose-lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === meta.id);
  });
  window.dispatchEvent(new CustomEvent("app:diagnose-lang-change", { detail: { lang: meta.id } }));
}
// ======== [1/4] END ========

// ======== [2/4] 診斷結果列表渲染、行號高亮與修改建議「一鍵套用」實作 ========
export function renderDiagnoseResults(results = []) {
  diagnoseState.lastResults = results;
  const out = document.getElementById("diagnoseOutput");
  if (!out) return;
  out.innerHTML = "";

  const errors = results.filter((r) => r.severity === "error").length;
  const warns = results.filter((r) => r.severity === "warning").length;

  const summary = document.createElement("div");
  summary.className = "diagnose-summary";
  summary.innerHTML = `<span>錯誤：<b class="diagnose-count-error">${errors}</b> ｜ 警告：<b class="diagnose-count-warn">${warns}</b></span>`;
  out.appendChild(summary);

  if (results.length === 0) {
    const empty = document.createElement("div");
    empty.className = "diagnose-empty";
    empty.textContent = "冇發現錯誤，程式碼通過靜態檢查。";
    out.appendChild(empty);
    applyErrorHighlights([]);
    return;
  }

  results.forEach((item) => {
    const card = document.createElement("div");
    card.className = `diagnose-item severity-${item.severity || "error"}`;

    const header = document.createElement("div");
    header.className = "diagnose-item-header";
    const loc = document.createElement("span");
    loc.className = "diagnose-location";
    loc.textContent = `${item.line || 1}:${item.column || 1}`;
    const code = document.createElement("span");
    code.className = "diagnose-code";
    code.textContent = item.code || "";
    header.append(loc, code);

    const msg = document.createElement("div");
    msg.className = "diagnose-message";
    msg.textContent = item.message || "";

    card.append(header, msg);

    if (item.suggestion) {
      const sug = document.createElement("div");
      sug.className = "diagnose-suggestion";
      sug.textContent = `建議：${item.suggestion}`;
      card.appendChild(sug);
    }

    if (item.fix) {
      const actions = document.createElement("div");
      actions.className = "diagnose-actions";
      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "diagnose-apply-btn";
      applyBtn.textContent = "一鍵套用建議";
      applyBtn.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("app:apply-single-fix", { detail: item }));
      });
      actions.appendChild(applyBtn);
      card.appendChild(actions);
    }
    out.appendChild(card);
  });

  applyErrorHighlights(results);
}
// ======== [2/4] END ========

// ======== [3/4] 診斷請求、各語言模組動態掛載與一鍵套用建議按鈕事件 ========
function bindDiagnoseButtons() {
  const btnApply = document.getElementById("btnApplyFix");
  if (btnApply) {
    btnApply.addEventListener("click", () => {
      const applicable = diagnoseState.lastResults.filter((r) => typeof r.fix === "function" || r.fixedText);
      if (applicable.length === 0) {
        showToast("目前冇可自動套用嘅修改建議", "info");
        return;
      }
      window.dispatchEvent(new CustomEvent("app:apply-all-fixes", { detail: { items: applicable } }));
    });
  }
}

function bindDiagnoseRequest() {
  window.addEventListener("app:diagnose-request", async (e) => {
    const file = e.detail?.file || "html";
    const content = e.detail?.content ?? getFileContent(file);
    await runStaticAnalysis(diagnoseState.activeLang, file, content);
  });
}

export async function runStaticAnalysis(langId, fileId, content) {
  try {
    const results = await invokeLanguageAnalyzer(langId, fileId, content);
    renderDiagnoseResults(results);
    return results;
  } catch (err) {
    showToast(`診斷失敗：${err.message}`, "error");
    return [];
  }
}

async function invokeLanguageAnalyzer(langId, fileId, content) {
  if (langId === "html") {
    const mod = await import("./htmlJs.js");
    if (typeof mod.analyzeAllHtmlCssJs === "function") {
      const edMod = await import("../editor/editorManager.js");
      return mod.analyzeAllHtmlCssJs(
        content,
        edMod.getFileContent("css"),
        [edMod.getFileContent("js1"), edMod.getFileContent("js2"), edMod.getFileContent("js3")]
      );
    }
    return mod.analyzeHtmlCssJs(content);
  }
  const map = {
    python: () => import("./python.js").then((m) => m.analyzePython(content)),
    cmdbat: () => import("./cmdBat.js").then((m) => m.analyzeCmdBat(content)),
    powershell: () => import("./powershell.js").then((m) => m.analyzePowerShell(content)),
    swift: () => import("./swift.js").then((m) => m.analyzeSwift(content)),
    csharp: () => import("./csharp.js").then((m) => m.analyzeCSharp(content)),
    cpp: () => import("./cpp.js").then((m) => m.analyzeCpp(content)),
    rust: () => import("./rust.js").then((m) => m.analyzeRust(content)),
    dll: () => import("./dll.js").then((m) => m.analyzeDll(content, fileId)),
  };
  const runner = map[langId] || (() => import("./htmlJs.js").then((m) => m.analyzeHtmlCssJs(content)));
  return await runner();
}
// ======== [3/4] END ========

// ======== [4/4] 狀態查詢與外部觸發 API (完整結構) ========
export function getDiagnoseState() {
  return {
    activeLang: diagnoseState.activeLang,
    wasmLoadedInSession: Array.from(diagnoseState.wasmLoadedInSession),
    resultCount: diagnoseState.lastResults.length,
  };
}

export function clearDiagnoseResults() {
  diagnoseState.lastResults = [];
  const out = document.getElementById("diagnoseOutput");
  if (out) out.innerHTML = "";
  applyErrorHighlights([]);
}
// ======== [4/4] END ========
