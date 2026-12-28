// ======== [1/1] Diagnose Manager ========
import { DIAGNOSE_ORDER } from "../config.js";

const engines = {};

async function loadEngine(name) {
  if (engines[name]) return engines[name];
  try {
    const mod = await import(`./${name}.js`);
    engines[name] = mod;
    return mod;
  } catch (e) {
    console.warn(`[diagnose] load ${name} failed`, e.message);
    return null;
  }
}

export function init() {
  const tabs = document.getElementById("diagnoseTabs");
  if (!tabs) return;
  tabs.innerHTML = "";
  const labels = {
    htmlJs: "HTML+CSS+JS",
    python: "Python",
    cmdBat: "CMD/BAT",
    powershell: "PowerShell",
    swift: "Swift",
    csharp: "C#",
    cpp: "C++",
    rust: "Rust",
    dll: "DLL",
  };
  DIAGNOSE_ORDER.forEach((id, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "diagnose-tab" + (i === 0 ? " active" : "");
    btn.textContent = labels[id] || id;
    btn.dataset.engine = id;
    btn.addEventListener("click", () => {
      tabs.querySelectorAll(".diagnose-tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      run(id);
    });
    tabs.appendChild(btn);
  });
}

export async function run(engineId) {
  const body = document.getElementById("diagnoseBody");
  if (!body) return;
  body.innerHTML = '<div class="diag-empty">分析中…</div>';

  const id = engineId || DIAGNOSE_ORDER[0];
  const eng = await loadEngine(id);
  if (!eng || !eng.analyze) {
    body.innerHTML = `<div class="diag-empty">引擎「${id}」尚未實作或載入失敗</div>`;
    return;
  }

  const get = (fid) => window.__wvi?.editor?.getContent?.(fid) ?? "";
  const result = await eng.analyze({
    html: get("html"),
    css: get("css"),
    js1: get("js1"),
    js2: get("js2"),
    js3: get("js3"),
    py: get("py"),
  });

  renderResults(body, result || []);
}

function renderResults(body, items) {
  if (!items.length) {
    body.innerHTML = '<div class="diag-empty">✓ 未發現問題</div>';
    return;
  }
  body.innerHTML = "";
  items.forEach((it) => {
    const div = document.createElement("div");
    div.className = `diag-item ${it.severity || "info"}`;
    div.innerHTML = `
      <div class="diag-msg">
        <strong>${it.code || ""}</strong> ${it.message || ""}
        ${it.suggestion ? `<div style="margin-top:4px;color:var(--text-muted)">${it.suggestion}</div>` : ""}
      </div>
      <div class="diag-loc">${it.loc || ""}</div>
    `;
    if (it.fix) {
      const actions = document.createElement("div");
      actions.className = "diag-actions";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bubble-btn";
      btn.textContent = "套用修正";
      btn.addEventListener("click", () => it.fix());
      actions.appendChild(btn);
      div.appendChild(actions);
    }
    body.appendChild(div);
  });
}
// ======== [1/1] END ========
