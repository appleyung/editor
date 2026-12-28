// ======== [1/1] Drafts & Version History ========
import { STORAGE_KEYS } from "../config.js";

const MAX_VERSIONS = 5;

export function saveVersion(snapshot) {
  try {
    let list = JSON.parse(localStorage.getItem(STORAGE_KEYS.versions) || "[]");
    list.unshift({
      ts: Date.now(),
      data: snapshot,
    });
    list = list.slice(0, MAX_VERSIONS);
    localStorage.setItem(STORAGE_KEYS.versions, JSON.stringify(list));
  } catch (e) {
    console.warn("[drafts] saveVersion failed", e);
  }
}

export function listVersions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.versions) || "[]");
  } catch {
    return [];
  }
}

export function restoreVersion(index) {
  const list = listVersions();
  if (!list[index]) return null;
  return list[index].data;
}

export function init() {
  // Manual save hook can call saveVersion
}
// ======== [1/1] END ========
