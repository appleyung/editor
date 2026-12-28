// ======== [1/1] PDF Export via pdf-lib CDN ========
export async function exportPdf({ title = "export", content = "", filename = "export.pdf" } = {}) {
  const { PDFDocument, StandardFonts, rgb } = await import(
    "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm"
  );

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  // Note: full CJK needs custom font; StandardFonts cover Latin
  let page = doc.addPage([595, 842]); // A4
  const margin = 50;
  const fontSize = 11;
  const lineH = 16;
  let y = page.getHeight() - margin;
  const maxW = page.getWidth() - margin * 2;

  // title
  page.drawText(title.slice(0, 80), {
    x: margin, y, size: 16, font, color: rgb(0.2, 0.2, 0.4),
  });
  y -= 28;

  const lines = String(content).split(/\r?\n/);
  for (const line of lines) {
    // simple wrap
    let rest = line || " ";
    while (rest.length > 0) {
      if (y < margin) {
        page = doc.addPage([595, 842]);
        y = page.getHeight() - margin;
      }
      // approximate char width
      let take = Math.min(rest.length, Math.floor(maxW / (fontSize * 0.5)));
      const chunk = rest.slice(0, take);
      try {
        page.drawText(chunk, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
      } catch {
        // non-winansi chars — skip or replace
        page.drawText(chunk.replace(/[^\x00-\x7F]/g, "?"), {
          x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1),
        });
      }
      y -= lineH;
      rest = rest.slice(take);
    }
  }

  const bytes = await doc.save();
  const blob = new Blob([bytes], { type: "application/pdf" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  window.__wvi?.showToast?.("已匯出 PDF（拉丁字元；繁中需自訂字型）", "success");
}
// ======== [1/1] END ========
