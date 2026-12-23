// Seedable random (mulberry32). Usable as function: rng() -> [0, 1). Same seed -> same sequence.
export function createRng(seed = 1) {
  let s = seed >>> 0;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.next = rng;
  rng.range = (a, b) => a + (b - a) * rng();
  rng.int = (n) => Math.floor(rng() * n);            // 0 .. n-1
  rng.reseed = (v) => { s = v >>> 0; };
  rng.state = () => s;
  return rng;
}
