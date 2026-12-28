// ======== [1/1] Layers 0–4 ========
/**
 * Map arbitrary z-index values into discrete layers 0–4.
 */
export function mapToLayers(elements) {
  // elements: { el, zIndex }[]
  const sorted = [...elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
  const n = sorted.length;
  if (n === 0) return [];
  return sorted.map((item, i) => {
    const layer = n === 1 ? 2 : Math.round((i / (n - 1)) * 4);
    return { ...item, layer: Math.min(4, Math.max(0, layer)) };
  });
}

export function clampLayer(v) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return 0;
  return Math.min(4, Math.max(0, n));
}

export function init() {}
// ======== [1/1] END ========
