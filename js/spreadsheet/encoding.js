// ======== [1/2] 編碼偵測、BOM 切換與 CMD 字碼頁（65001/950/936/932/949/437） ========
export const CMD_CODEPAGES = Object.freeze({
  "65001": { label: "UTF-8", encoding: "utf-8" },
  "950":   { label: "Big5 (繁中)", encoding: "big5" },
  "936":   { label: "GBK (簡中)", encoding: "gbk" },
  "932":   { label: "Shift_JIS (日文)", encoding: "shift_jis" },
  "949":   { label: "EUC-KR (韓文)", encoding: "euc-kr" },
  "437":   { label: "US OEM", encoding: "ibm866" },
});

export function detectCsvEncoding(uint8Array) {
  if (uint8Array.length >= 3 &&
      uint8Array[0] === 0xef && uint8Array[1] === 0xbb && uint8Array[2] === 0xbf) {
    return { encoding: "utf-8", hasBom: true };
  }
  if (uint8Array.length >= 2 && uint8Array[0] === 0xff && uint8Array[1] === 0xfe) {
    return { encoding: "utf-16le", hasBom: true };
  }
  return { encoding: "utf-8", hasBom: false };
}

export function decodeBuffer(buffer, codepage = "65001", stripBom = true) {
  const meta = CMD_CODEPAGES[codepage] || CMD_CODEPAGES["65001"];
  const bytes = new Uint8Array(buffer);
  let arr = bytes;
  if (stripBom && bytes.length >= 3 &&
      bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    arr = bytes.slice(3);
  }
  try {
    return new TextDecoder(meta.encoding).decode(arr);
  } catch {
    return new TextDecoder("utf-8").decode(arr);
  }
}
// ======== [1/2] END ========

// ======== [2/2] 編碼輸出（有／無 BOM 切換）與分隔符自動偵測 ========
export function encodeTextWithBom(text, codepage = "65001", withBom = false) {
  const encoder = new TextEncoder();
  const body = encoder.encode(String(text ?? ""));
  if (!withBom || codepage !== "65001") return body;
  const out = new Uint8Array(body.length + 3);
  out[0] = 0xef; out[1] = 0xbb; out[2] = 0xbf;
  out.set(body, 3);
  return out;
}

export function detectDelimiter(sampleText) {
  const line = String(sampleText || "").split(/\r?\n/)[0] || "";
  const counts = { ",": 0, ";": 0, "\t": 0, "|": 0 };
  for (const ch of line) {
    if (ch in counts) counts[ch]++;
  }
  let best = ",";
  let max = 0;
  Object.entries(counts).forEach(([k, v]) => {
    if (v > max) { max = v; best = k; }
  });
  return best;
}
// ======== [2/2] END ========
