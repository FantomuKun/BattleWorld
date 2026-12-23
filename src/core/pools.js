// Struct-of-arrays pool. Dense: entries 0 .. n-1 are alive. No allocation after creation.
//   const p = createPool(500, { x: 'f32', hp: 'f64', type: 'i32' });
//   const i = p.add();        // -1 when full; the caller sets EVERY column
//   p.remove(i);              // moves the last entry to i: iterate backwards while removing
const TYPES = { f32: Float32Array, f64: Float64Array, i32: Int32Array, u8: Uint8Array };

export function createPool(capacity, columns) {
  const cols = [];
  const pool = {
    n: 0,
    capacity,
    add() { return pool.n < capacity ? pool.n++ : -1; },
    remove(i) {
      const last = --pool.n;
      if (i !== last) for (let c = 0; c < cols.length; c++) cols[c][i] = cols[c][last];
    },
    clear() { pool.n = 0; },
  };
  for (const [name, type] of Object.entries(columns)) {
    pool[name] = new TYPES[type](capacity);
    cols.push(pool[name]);
  }
  return pool;
}
