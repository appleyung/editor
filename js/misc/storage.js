// ======== [1/1] Storage Helpers ========
export function getJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function setJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn("[storage] set failed", e);
    return false;
  }
}

export function remove(key) {
  localStorage.removeItem(key);
}
// ======== [1/1] END ========
