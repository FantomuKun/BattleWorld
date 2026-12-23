// Toroidal uniform grid, rebuilt every step by counting sort. No allocation after construction.
// Far away objects can share a cell; every user must test the real distance.
export class SpatialGrid {
  constructor(maxItems, cellSize, bits = 6) {
    this.inv = 1 / cellSize;
    this.bits = bits;
    this.mask = (1 << bits) - 1;
    this.start = new Int32Array((1 << (bits * 2)) + 1);
    this.items = new Int32Array(maxItems);
    this.cell = new Int32Array(maxItems);
  }

  key(cx, cz) { return (cx & this.mask) | ((cz & this.mask) << this.bits); }

  build(x, z, n) {
    const { start, items, cell, inv } = this;
    start.fill(0);
    for (let i = 0; i < n; i++) {
      const k = this.key(Math.floor(x[i] * inv), Math.floor(z[i] * inv));
      cell[i] = k;
      start[k]++;
    }
    for (let k = 1; k < start.length; k++) start[k] += start[k - 1];
    for (let i = n - 1; i >= 0; i--) items[--start[cell[i]]] = i;
  }
}
