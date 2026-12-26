// ======== [1/3] 無障礙初始化、鍵盤導航與 Skip-link 焦點管理 (WCAG AA 標準) ========
export function initA11y() {
  bindSkipLink();
  observeThemeForContrast();
  ensureAriaLabels();
}

function bindSkipLink() {
  const skip = document.querySelector(".skip-link");
  if (!skip) return;
  skip.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.getElementById("mainWorkspace");
    if (target) {
      target.setAttribute("tabindex", "-1");
      target.focus();
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
}

function ensureAriaLabels() {
  const iconOnlyButtons = document.querySelectorAll("button:not([aria-label])");
  iconOnlyButtons.forEach((btn) => {
    const text = (btn.textContent || "").trim();
    if (!text) {
      btn.setAttribute("aria-label", btn.title || btn.id || "操作按鈕");
    }
  });
}

export function announceToScreenReader(message) {
  const live = document.getElementById("a11yLiveRegion") || createLiveRegion();
  live.textContent = "";
  requestAnimationFrame(() => {
    live.textContent = String(message ?? "");
  });
}

function createLiveRegion() {
  const el = document.createElement("div");
  el.id = "a11yLiveRegion";
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  el.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;";
  document.body.appendChild(el);
  return el;
}
// ======== [1/3] END ========

// ======== [2/3] WCAG AA 對比度計算與自動修正建議 (色彩亮度、Hex 轉換與達標檢查) ========
function observeThemeForContrast() {
  const btnTheme = document.getElementById("btnTheme");
  if (!btnTheme) return;
  btnTheme.addEventListener("click", () => {
    setTimeout(runContrastCheckAndSuggest, 60);
  });
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function getLuminance(hexOrRgb) {
  const rgb = typeof hexOrRgb === "string" ? hexToRgb(hexOrRgb) : hexOrRgb;
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(fgHex, bgHex) {
  const l1 = getLuminance(fgHex);
  const l2 = getLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function checkWCAG_AA(fgHex, bgHex, isLargeText = false) {
  const ratio = getContrastRatio(fgHex, bgHex);
  const minRequired = isLargeText ? 3.0 : 4.5;
  return { ratio: Number(ratio.toFixed(2)), pass: ratio >= minRequired, minRequired };
}
// ======== [2/3] END ========

// ======== [3/3] 對比度自動修正建議與焦點可視化輔助 (提升 AA 達標率) ========
export function suggestAccessibleColor(fgHex, bgHex, minRatio = 4.5) {
  const rgb = hexToRgb(fgHex);
  let factor = 1;
  const bgLum = getLuminance(bgHex);
  const direction = bgLum > 0.5 ? -1 : 1; // 淺底變深、深底變淺

  while (factor < 20) {
    const step = factor * 16 * direction;
    const candidate = {
      r: Math.max(0, Math.min(255, Math.round(rgb.r + step))),
      g: Math.max(0, Math.min(255, Math.round(rgb.g + step))),
      b: Math.max(0, Math.min(255, Math.round(rgb.b + step))),
    };
    const hex = `#${[candidate.r, candidate.g, candidate.b]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")}`;
    if (getContrastRatio(hex, bgHex) >= minRatio) {
      return { suggestedHex: hex, ratio: Number(getContrastRatio(hex, bgHex).toFixed(2)) };
    }
    factor += 0.5;
  }
  return { suggestedHex: direction > 0 ? "#ffffff" : "#0f172a", ratio: minRatio };
}

export function runContrastCheckAndSuggest() {
  const styles = getComputedStyle(document.documentElement);
  const bg = styles.getPropertyValue("--bg").trim() || "#0b0f19";
  const text = styles.getPropertyValue("--text").trim() || "#f8fafc";
  const muted = styles.getPropertyValue("--muted").trim() || "#94a3b8";

  const textRes = checkWCAG_AA(text, bg, false);
  const mutedRes = checkWCAG_AA(muted, bg, false);

  const report = {
    bg,
    text: { ...textRes, fix: textRes.pass ? null : suggestAccessibleColor(text, bg, 4.5) },
    muted: { ...mutedRes, fix: mutedRes.pass ? null : suggestAccessibleColor(muted, bg, 4.5) },
  };

  window.dispatchEvent(new CustomEvent("app:contrast-report", { detail: report }));
  return report;
}
// ======== [3/3] END ========