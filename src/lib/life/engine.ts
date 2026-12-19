export const COLS = 192;
export const ROWS = 108;

/** One generation of Conway's Life. Returns the population of `dst`. */
export function stepLife(
  src: Uint8Array,
  dst: Uint8Array,
  cols: number,
  rows: number,
  wrap: boolean,
): number {
  let pop = 0;
  for (let y = 0; y < rows; y++) {
    const yBase = y * cols;
    for (let x = 0; x < cols; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        let yy = y + dy;
        if (yy < 0 || yy >= rows) {
          if (!wrap) continue;
          yy = (yy + rows) % rows;
        }
        const row = yy * cols;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          let xx = x + dx;
          if (xx < 0 || xx >= cols) {
            if (!wrap) continue;
            xx = (xx + cols) % cols;
          }
          n += src[row + xx]!;
        }
      }
      const alive = src[yBase + x]!;
      const next = alive ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
      dst[yBase + x] = next;
      pop += next;
    }
  }
  return pop;
}
