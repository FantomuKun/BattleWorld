// Compact numbers as in the reference, with a decimal comma: 9999, then 11,1k, 16,8B. Glyph version for the number atlas, string version for the DOM.
export const GLYPHS = '0123456789,kMBT+';
const COMMA = 10, K = 11;

// Writes glyph indices, no allocation. out: Uint8Array(>= 8); returns the length.
export function writeCompact(value, out) {
  let v = value > 0 ? Math.round(value) : 0, suffix = -1, frac = -1;
  if (v >= 10000) {
    let unit = 1000; suffix = K;
    while (suffix < K + 3 && Math.round(v / (unit / 10)) >= 10000) { unit *= 1000; suffix++; }
    const tenths = Math.min(Math.round(v / (unit / 10)), 99999);     // the glyph version ends at 9999,9T
    v = Math.floor(tenths / 10); frac = tenths % 10;
  }
  let len = 0;
  do { out[len++] = v % 10; v = Math.floor(v / 10); } while (v > 0 && len < 5);
  for (let i = 0, j = len - 1; i < j; i++, j--) { const t = out[i]; out[i] = out[j]; out[j] = t; }
  if (frac >= 0) { out[len++] = COMMA; out[len++] = frac; }
  if (suffix >= 0) out[len++] = suffix;
  return len;
}

const comma = (text) => text.replace('.', ',');
const UNITS = ['k', 'M', 'B', 'T'];
export function compact(value) {
  if (!(value > 0)) return '0';
  if (value === Infinity) return '∞';
  if (Math.round(value) < 10000) return String(Math.round(value));
  let v = value / 1000, u = 0;
  while (u < 3 && Math.round(v * 10) >= 10000) { v /= 1000; u++; }
  return Math.round(v * 10) >= 100000 ? comma(value.toExponential(1).replace('+', '')) : comma(`${v.toFixed(1)}${UNITS[u]}`);
}
// Small bonus values: 6.25 -> 6,3, 10 -> 10
export const decimal = (v) => (compact(v).length > 4 && v >= 10000 ? compact(v) : comma(String(Math.round(v * 10) / 10)));
export const percent = (factor) => `${decimal(factor * 100)}\u00a0%`;
export function clock(seconds) {
  const s = Math.floor(seconds), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
