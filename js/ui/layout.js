// ======== [1/3] 版面模組初始化與桌面/手機模式偵測 (Desktop 左右 / Mobile 上下 + 安全區適配) ========
import { isMobileDevice } from "../config.js";

const MOBILE_BREAKPOINT = 860;
let isMobileLayout = false;

export function initLayout() {
  updateLayoutMode();
  bindResizeEvents();
  bindSidePanelTriggers();
  bindWorkspaceToolSwitch();
}

function updateLayoutMode() {
  const mobile = window.innerWidth <= MOBILE_BREAKPOINT || isMobileDevice();
  if (mobile === isMobileLayout) return;
  isMobileLayout = mobile;

  document.body.classList.toggle("is-mobile", mobile);
  document.body.classList.toggle("is-desktop", !mobile);

  if (!mobile) {
    closeAllMobileDrawers();
  }

  window.dispatchEvent(new CustomEvent("app:layout-change", {
    detail: { isMobile: mobile, width: window.innerWidth, height: window.innerHeight }
  }));
}

function bindResizeEvents() {
  let rafId = null;
  const handleResize = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      updateLayoutMode();
      rafId = null;
    });
  };

  window.addEventListener("resize", handleResize, { passive: true });
  window.addEventListener("orientationchange", () => {
    setTimeout(handleResize, 120);
  });
}

export function getLayoutMode() {
  return {
    isMobile: isMobileLayout,
    width: window.innerWidth,
    height: window.innerHeight,
  };
}
// ======== [1/3] END ========

// ======== [2/3] 手機底部抽屜與側邊面板開關控制 (元素樹 / 屬性 / Snippet 面板) ========
const SIDE_PANEL_IDS = [
  "elementTreePanel",
  "propsPanel",
  "snippetPanel",
];

function bindSidePanelTriggers() {
  const btnSnippet = document.getElementById("btnSnippet");
  if (btnSnippet) {
    btnSnippet.addEventListener("click", () => toggleSidePanel("snippetPanel"));
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-panel]");
    if (!trigger) return;
    const panelId = trigger.dataset.openPanel;
    if (panelId) toggleSidePanel(panelId);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllMobileDrawers();
    }
  });
}

export function toggleSidePanel(panelId) {
  const target = document.getElementById(panelId);
  if (!target) return;

  const willOpen = !target.classList.contains("mobile-open");
  closeAllMobileDrawers();

  if (willOpen) {
    target.classList.add("mobile-open");
    dispatchPanelEvent(panelId, true);
  }
}

export function closeAllMobileDrawers() {
  SIDE_PANEL_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.classList.contains("mobile-open")) {
      el.classList.remove("mobile-open");
      dispatchPanelEvent(id, false);
    }
  });
}

function dispatchPanelEvent(panelId, open) {
  window.dispatchEvent(new CustomEvent("app:panel-toggle", {
    detail: { panelId, open }
  }));
}
// ======== [2/3] END ========

// ======== [3/3] 工具面板切換、預覽響應式視圖與安全區動態更新 (對外事件與初始呼叫) ========
function bindWorkspaceToolSwitch() {
  const previewContainer = document.getElementById("previewContainer");
  const btnResponsive = document.getElementById("btnResponsive");

  if (btnResponsive && previewContainer) {
    btnResponsive.addEventListener("click", () => {
      const isMobileView = previewContainer.classList.toggle("mobile-view");
      btnResponsive.textContent = isMobileView ? "切換桌面預覽" : "桌面／手機預覽";
      window.dispatchEvent(new CustomEvent("app:preview-responsive-change", {
        detail: { mobileView: isMobileView }
      }));
    });
  }

  window.addEventListener("app:tool-change", (e) => {
    const tool = e.detail?.tool;
    if (!tool) return;
    syncVisibleToolPanels(tool);
  });
}

export function syncVisibleToolPanels(activeTool) {
  const workspace = document.getElementById("mainWorkspace");
  const editorTools = ["html", "python", "cmdbat", "powershell", "swift", "csharp", "cpp", "rust", "dll"];
  const isEditorTool = editorTools.includes(activeTool);

  if (workspace) {
    workspace.style.display = isEditorTool ? "" : "none";
  }

  const toolPanels = ["diagnosePanel", "translatePanel", "spreadsheetPanel", "zipPanel"];
  toolPanels.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const match = (id === `${activeTool}Panel`);
    el.classList.toggle("active", match);
  });
}

export function updateSafeAreaInsets() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none;";
  document.body.appendChild(probe);
  const topInset = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  document.documentElement.style.setProperty("--safe-top", `${topInset}px`);
}
// ======== [3/3] END ========