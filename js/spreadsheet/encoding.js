// ======== [1/1] Encoding Helpers ========
export const CODEPAGES = {
  65001: "UTF-8",
  950: "Big5",
  936: "GBK",
  932: "Shift_JIS",
  949: "EUC-KR",
  437: "IBM437",
};

export function detectEncoding(bytes) {
  // BOM checks
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return "UTF-8";
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return "UTF-16LE";
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return "UTF-16BE";
  return "UTF-8"; // default guess
}

export function decode(bytes, label = "utf-8") {
  try {
    return new TextDecoder(label).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}
// ======== [1/1] END ========
