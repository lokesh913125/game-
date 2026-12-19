export type Pattern = {
  id: string;
  name: string;
  hint: string;
  rows: readonly string[];
};

export const PATTERNS: readonly Pattern[] = [
  {
    id: "gosper",
    name: "Gosper gun",
    hint: "Emits a glider every 30 generations",
    rows: [
      "........................O",
      "......................O.O",
      "............OO......OO............OO",
      "...........O...O....OO............OO",
      "OO........O.....O...OO",
      "OO........O...O.OO....O.O",
      "..........O.....O.......O",
      "...........O...O",
      "............OO",
    ],
  },
  {
    id: "glider",
    name: "Glider",
    hint: "Smallest ship, moves southeast",
    rows: [".O.", "..O", "OOO"],
  },
  {
    id: "lwss",
    name: "Spaceship",
    hint: "Lightweight ship, moves east",
    rows: ["O..O.", "....O", "O...O", ".OOOO"],
  },
  {
    id: "pulsar",
    name: "Pulsar",
    hint: "Period 3 oscillator",
    rows: [
      "..OOO...OOO..",
      ".............",
      "O....O.O....O",
      "O....O.O....O",
      "O....O.O....O",
      "..OOO...OOO..",
      ".............",
      "..OOO...OOO..",
      "O....O.O....O",
      "O....O.O....O",
      "O....O.O....O",
      ".............",
      "..OOO...OOO..",
    ],
  },
  {
    id: "penta",
    name: "Pentadecathlon",
    hint: "Period 15 oscillator",
    rows: ["..O....O..", "OO.OOOO.OO", "..O....O.."],
  },
  {
    id: "acorn",
    name: "Acorn",
    hint: "Methuselah, settles at generation 5206",
    rows: [".O.....", "...O...", "OO..OOO"],
  },
  {
    id: "rpent",
    name: "R-pentomino",
    hint: "Five cells, settles at generation 1103",
    rows: [".OO", "OO.", ".O."],
  },
  {
    id: "diehard",
    name: "Diehard",
    hint: "Vanishes completely at generation 130",
    rows: ["......O.", "OO......", ".O...OOO"],
  },
];

export function patternCells(pattern: Pattern): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = [];
  pattern.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "O") cells.push({ x, y });
    }
  });
  return cells;
}

export function patternBounds(pattern: Pattern): { w: number; h: number } {
  let w = 0;
  for (const row of pattern.rows) {
    if (row.length > w) w = row.length;
  }
  return { w, h: pattern.rows.length };
}
