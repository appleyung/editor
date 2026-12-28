// ======== [1/1] Preview iframe Bridge ========
import { PREVIEW_SANDBOX } from "../config.js";

let iframe = null;

export function init() {
  iframe = document.getElementById("previewFrame");
  if (iframe) {
    iframe.setAttribute("sandbox", PREVIEW_SANDBOX);
  }
}

/**
 * Render preview. Must be called once after init to avoid blank pane.
 * @param {{ html: string, css: string, jsList: string[] }} payload
 */
export function renderPreview({ html, css, jsList = [] }) {
  if (!iframe) iframe = document.getElementById("previewFrame");
  if (!iframe) return;

  // Inline CSS & JS so srcdoc works offline without external fetches
  let doc = html || "<!DOCTYPE html><html><body></body></html>";

  // Inject CSS
  if (css) {
    if (doc.includes("</head>")) {
      doc = doc.replace("</head>", `<style id="wvi-css">\n${css}\n</style></head>`);
    } else if (doc.includes("<head>")) {
      doc = doc.replace("<head>", `<head><style id="wvi-css">\n${css}\n</style>`);
    } else {
      doc = `<style id="wvi-css">\n${css}\n</style>` + doc;
    }
  }

  // Remove external script tags that point to local files, then inject
  doc = doc.replace(/<script\s+src=["']script\d\.js["']\s*>\s*<\/script>/gi, "");
  doc = doc.replace(/<link[^>]+href=["']style\.css["'][^>]*>/gi, "");

  const jsCombined = jsList.filter(Boolean).join("\n;\n");
  if (jsCombined) {
    if (doc.includes("</body>")) {
      doc = doc.replace("</body>", `<script>\n${jsCombined}\n<\/script></body>`);
    } else {
      doc += `<script>\n${jsCombined}\n<\/script>`;
    }
  }

  try {
    iframe.srcdoc = doc;
  } catch (err) {
    console.error("[preview] render failed", err);
  }
}

export function getIframe() {
  return iframe;
}
// ======== [1/1] END ========
