import { COLS, ROWS, stepLife } from "@/lib/life/engine";
import { PATTERNS, patternBounds, patternCells, type Pattern } from "@/lib/life/patterns";

export const SPEEDS = [1, 2, 4, 8, 12, 20, 30, 45, 60] as const;
export const ZOOMS = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40] as const;

export type Tool = "draw" | "erase" | "move";

export type Hud = {
  generation: number;
  population: number;
  playing: boolean;
  speedIndex: number;
  cellSize: number;
  tool: Tool;
  wrap: boolean;
  patternId: string | null;
};

export const INITIAL_HUD: Hud = {
  generation: 0,
  population: 0,
  playing: false,
  speedIndex: 4,
  cellSize: 12,
  tool: "draw",
  wrap: false,
  patternId: "gosper",
};

const STORAGE_KEY = "vivarium.v1";
const LIFE = [244, 244, 245] as const;
const DEAD = [18, 18, 20] as const;
const PAGE = "#0a0a0b";

export class LifeStore {
  snap: Hud = { ...INITIAL_HUD };
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  patch(partial: Partial<Hud>) {
    let changed = false;
    for (const key of Object.keys(partial) as (keyof Hud)[]) {
      if (!Object.is(this.snap[key], partial[key])) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    this.snap = { ...this.snap, ...partial };
    for (const listener of this.listeners) listener();
  }
}

type Gesture =
  | { kind: "paint"; value: 0 | 1; last: { x: number; y: number } | null }
  | { kind: "pan"; lastX: number; lastY: number; viaSpace: boolean }
  | {
      kind: "pinch";
      startDist: number;
      startCell: number;
      startViewX: number;
      startViewY: number;
      startMx: number;
      startMy: number;
    };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isFormTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLButtonElement
  );
}

function line(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  plot: (x: number, y: number) => void,
) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    plot(x0, y0);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}

export function attachLife(canvas: HTMLCanvasElement, store: LifeStore) {
  const off = document.createElement("canvas");
  off.width = COLS;
  off.height = ROWS;
  const offCtxMaybe = off.getContext("2d", { willReadFrequently: true });
  const ctxMaybe = canvas.getContext("2d", { alpha: false });
  if (!offCtxMaybe || !ctxMaybe) {
    throw new Error("Canvas is unavailable");
  }
  const offCtx: CanvasRenderingContext2D = offCtxMaybe;
  const ctx: CanvasRenderingContext2D = ctxMaybe;
  const image = offCtx.createImageData(COLS, ROWS);

  let current = new Uint8Array(COLS * ROWS);
  let spare = new Uint8Array(COLS * ROWS);
  let generation = 0;
  let population = 0;
  let playing = false;
  let speedIndex: number = INITIAL_HUD.speedIndex;
  let tool: Tool = "draw";
  let wrap = false;
  let patternId: string | null = "gosper";
  const view = { x: 0, y: 0, cell: INITIAL_HUD.cellSize };
  let width = 0;
  let height = 0;
  let acc = 0;
  let booted = false;
  let spaceDown = false;
  let spaceDragged = false;
  let hover: { x: number; y: number } | null = null;
  let gesture: Gesture | null = null;
  let wheelAcc = 0;
  const pointers = new Map<number, { x: number; y: number }>();

  function paintPixel(index: number, alive: number) {
    const o = index * 4;
    const rgb = alive ? LIFE : DEAD;
    image.data[o] = rgb[0];
    image.data[o + 1] = rgb[1];
    image.data[o + 2] = rgb[2];
    image.data[o + 3] = 255;
  }

  for (let i = 0; i < current.length; i++) paintPixel(i, 0);
  offCtx.putImageData(image, 0, 0);

  function publish() {
    store.patch({
      generation,
      population,
      playing,
      speedIndex,
      cellSize: view.cell,
      tool,
      wrap,
      patternId,
    });
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ speedIndex, wrap, tool }),
      );
    } catch {
      /* private mode */
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<{
        speedIndex: number;
        wrap: boolean;
        tool: Tool;
      }>;
      if (
        typeof data.speedIndex === "number" &&
        data.speedIndex >= 0 &&
        data.speedIndex < SPEEDS.length
      ) {
        speedIndex = data.speedIndex;
      }
      if (typeof data.wrap === "boolean") wrap = data.wrap;
      if (data.tool === "draw" || data.tool === "erase" || data.tool === "move") {
        tool = data.tool;
      }
    } catch {
      /* ignore */
    }
  }

  function syncImage() {
    for (let i = 0; i < current.length; i++) paintPixel(i, current[i]!);
    offCtx.putImageData(image, 0, 0);
  }

  function recount() {
    let n = 0;
    for (let i = 0; i < current.length; i++) n += current[i]!;
    population = n;
  }

  function zoomToFit(w: number, h: number, context: number) {
    const margin = 16;
    for (let i = ZOOMS.length - 1; i >= 0; i--) {
      const z = ZOOMS[i]!;
      if (
        (w + context * 2) * z <= width - margin &&
        (h + context * 2) * z <= height - margin
      ) {
        return z;
      }
    }
    for (let i = ZOOMS.length - 1; i >= 0; i--) {
      const z = ZOOMS[i]!;
      if (w * z <= width - margin && h * z <= height - margin) return z;
    }
    return ZOOMS[0];
  }

  function loadPattern(id: string, frame: boolean) {
    const pattern: Pattern | undefined = PATTERNS.find((p) => p.id === id);
    if (!pattern) return;
    const cells = patternCells(pattern);
    const { w, h } = patternBounds(pattern);
    let ox = clamp(Math.floor((COLS - w) / 2), 0, Math.max(0, COLS - w));
    let oy = clamp(Math.floor((ROWS - h) / 2), 0, Math.max(0, ROWS - h));

    if (!frame && width > 0) {
      ox = clamp(
        Math.round((width / 2 - view.x) / view.cell - w / 2),
        0,
        Math.max(0, COLS - w),
      );
      oy = clamp(
        Math.round((height / 2 - view.y) / view.cell - h / 2),
        0,
        Math.max(0, ROWS - h),
      );
      const fits = w * view.cell <= width - 24 && h * view.cell <= height - 24;
      if (!fits) view.cell = zoomToFit(w, h, 3);
      else if (view.cell < 10) view.cell = Math.min(20, zoomToFit(w, h, 4));
    } else {
      view.cell = Math.min(24, zoomToFit(w, h, 6));
    }

    if (width > 0) {
      view.x = width / 2 - (ox + w / 2) * view.cell;
      view.y = height / 2 - (oy + h / 2) * view.cell;
    }

    current.fill(0);
    for (const cell of cells) {
      const x = ox + cell.x;
      const y = oy + cell.y;
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) current[y * COLS + x] = 1;
    }
    recount();
    generation = 0;
    playing = false;
    acc = 0;
    patternId = id;
    syncImage();
    publish();
  }

  function clearBoard() {
    current.fill(0);
    population = 0;
    generation = 0;
    playing = false;
    acc = 0;
    patternId = null;
    syncImage();
    publish();
  }

  function visibleBounds() {
    const x0 = clamp(Math.floor(-view.x / view.cell), 0, COLS);
    const y0 = clamp(Math.floor(-view.y / view.cell), 0, ROWS);
    const x1 = clamp(Math.ceil((width - view.x) / view.cell), 0, COLS);
    const y1 = clamp(Math.ceil((height - view.y) / view.cell), 0, ROWS);
    if (x1 - x0 < 2 || y1 - y0 < 2) return { x0: 0, y0: 0, x1: COLS, y1: ROWS };
    return { x0, y0, x1, y1 };
  }

  function randomize() {
    const box = visibleBounds();
    current.fill(0);
    for (let y = box.y0; y < box.y1; y++) {
      const row = y * COLS;
      for (let x = box.x0; x < box.x1; x++) {
        if (Math.random() < 0.22) current[row + x] = 1;
      }
    }
    recount();
    generation = 0;
    acc = 0;
    patternId = null;
    syncImage();
    publish();
  }

  function runStep() {
    const pop = stepLife(current, spare, COLS, ROWS, wrap);
    for (let i = 0; i < current.length; i++) {
      if (spare[i] !== current[i]) paintPixel(i, spare[i]!);
    }
    const swap = current;
    current = spare;
    spare = swap;
    population = pop;
    generation += 1;
    offCtx.putImageData(image, 0, 0);
  }

  function stepOnce() {
    playing = false;
    acc = 0;
    runStep();
    publish();
  }

  function togglePlay() {
    playing = !playing;
    acc = 0;
    publish();
  }

  function setPlaying(next: boolean) {
    playing = next;
    acc = 0;
    publish();
  }

  function setSpeedIndex(index: number) {
    speedIndex = clamp(Math.round(index), 0, SPEEDS.length - 1);
    acc = 0;
    savePrefs();
    publish();
  }

  function setTool(next: Tool) {
    tool = next;
    syncCursor();
    savePrefs();
    publish();
  }

  function setWrap(next: boolean) {
    wrap = next;
    savePrefs();
    publish();
  }

  function fitWorld() {
    const margin = 16;
    let chosen: number = ZOOMS[0];
    for (const z of ZOOMS) {
      if (COLS * z <= width - margin && ROWS * z <= height - margin) chosen = z;
    }
    view.cell = chosen;
    view.x = (width - COLS * chosen) / 2;
    view.y = (height - ROWS * chosen) / 2;
    publish();
  }

  function zoomIndex(cell: number) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < ZOOMS.length; i++) {
      const d = Math.abs(ZOOMS[i]! - cell);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function nearestZoom(value: number) {
    let best: number = ZOOMS[0];
    let bestD = Infinity;
    for (const z of ZOOMS) {
      const d = Math.abs(Math.log(z) - Math.log(Math.max(0.01, value)));
      if (d < bestD) {
        best = z;
        bestD = d;
      }
    }
    return best;
  }

  function applyZoom(px: number, py: number, next: number) {
    if (next === view.cell) return;
    const wx = (px - view.x) / view.cell;
    const wy = (py - view.y) / view.cell;
    view.cell = next;
    view.x = px - wx * next;
    view.y = py - wy * next;
    publish();
  }

  function zoomBy(dir: number, clientX?: number, clientY?: number) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX ?? rect.left + rect.width / 2) - rect.left;
    const py = (clientY ?? rect.top + rect.height / 2) - rect.top;
    const next = ZOOMS[clamp(zoomIndex(view.cell) + dir, 0, ZOOMS.length - 1)]!;
    applyZoom(px, py, next);
  }

  function metrics() {
    const dpr = window.devicePixelRatio || 1;
    return {
      dpr,
      cellDev: Math.max(1, Math.round(view.cell * dpr)),
      oxDev: Math.round(view.x * dpr),
      oyDev: Math.round(view.y * dpr),
    };
  }

  function cellAtClient(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    const { dpr, cellDev, oxDev, oyDev } = metrics();
    const x = Math.floor(((clientX - rect.left) * dpr - oxDev) / cellDev);
    const y = Math.floor(((clientY - rect.top) * dpr - oyDev) / cellDev);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
    return { x, y };
  }

  function writeCell(x: number, y: number, value: 0 | 1) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    const i = y * COLS + x;
    if (current[i] === value) return false;
    current[i] = value;
    population += value ? 1 : -1;
    if (population < 0) population = 0;
    paintPixel(i, value);
    patternId = null;
    return true;
  }

  function commitDirty(minX: number, minY: number, maxX: number, maxY: number) {
    offCtx.putImageData(
      image,
      0,
      0,
      minX,
      minY,
      maxX - minX + 1,
      maxY - minY + 1,
    );
  }

  function paintAt(x: number, y: number, value: 0 | 1) {
    if (!writeCell(x, y, value)) return;
    commitDirty(x, y, x, y);
  }

  function stroke(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    value: 0 | 1,
  ) {
    let minX = COLS;
    let minY = ROWS;
    let maxX = 0;
    let maxY = 0;
    let dirty = false;
    line(x0, y0, x1, y1, (x, y) => {
      if (!writeCell(x, y, value)) return;
      dirty = true;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    });
    if (dirty) commitDirty(minX, minY, maxX, maxY);
  }

  function syncCursor() {
    if (gesture?.kind === "pan") canvas.style.cursor = "grabbing";
    else if (tool === "move" || spaceDown) canvas.style.cursor = "grab";
    else if (tool === "erase") canvas.style.cursor = "cell";
    else canvas.style.cursor = "crosshair";
  }

  function measure() {
    const rect = canvas.getBoundingClientRect();
    const prevW = width;
    const prevH = height;
    width = rect.width;
    height = rect.height;
    const dpr = window.devicePixelRatio || 1;
    const bw = Math.max(1, Math.round(width * dpr));
    const bh = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    if (!booted && width >= 32 && height >= 32) {
      booted = true;
      loadPattern("gosper", true);
      return;
    }
    if (booted && prevW > 0 && (width !== prevW || height !== prevH)) {
      const cx = (prevW / 2 - view.x) / view.cell;
      const cy = (prevH / 2 - view.y) / view.cell;
      view.x = width / 2 - cx * view.cell;
      view.y = height / 2 - cy * view.cell;
    }
  }

  function draw() {
    if (width < 2 || height < 2) return;
    const { cellDev, oxDev, oyDev } = metrics();
    const bw = canvas.width;
    const bh = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PAGE;
    ctx.fillRect(0, 0, bw, bh);
    ctx.drawImage(off, 0, 0, COLS, ROWS, oxDev, oyDev, COLS * cellDev, ROWS * cellDev);

    ctx.lineWidth = 1;
    if (view.cell >= 6 && cellDev >= 5) {
      const x0 = clamp(Math.floor(-oxDev / cellDev), 0, COLS);
      const y0 = clamp(Math.floor(-oyDev / cellDev), 0, ROWS);
      const x1 = clamp(Math.ceil((bw - oxDev) / cellDev), 0, COLS);
      const y1 = clamp(Math.ceil((bh - oyDev) / cellDev), 0, ROWS);
      ctx.beginPath();
      ctx.strokeStyle = "rgba(244,244,245,0.08)";
      const top = oyDev + y0 * cellDev;
      const bot = oyDev + y1 * cellDev;
      const left = oxDev + x0 * cellDev;
      const right = oxDev + x1 * cellDev;
      for (let x = x0; x <= x1; x++) {
        const px = oxDev + x * cellDev + 0.5;
        ctx.moveTo(px, top);
        ctx.lineTo(px, bot);
      }
      for (let y = y0; y <= y1; y++) {
        const py = oyDev + y * cellDev + 0.5;
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
      }
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(244,244,245,0.14)";
      ctx.strokeRect(oxDev + 0.5, oyDev + 0.5, COLS * cellDev - 1, ROWS * cellDev - 1);
    }

    if (hover && cellDev >= 4 && gesture?.kind !== "pan" && gesture?.kind !== "pinch") {
      ctx.strokeStyle = "rgba(244,244,245,0.72)";
      ctx.strokeRect(
        oxDev + hover.x * cellDev + 0.5,
        oyDev + hover.y * cellDev + 0.5,
        Math.max(1, cellDev - 1),
        Math.max(1, cellDev - 1),
      );
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.button === 1) e.preventDefault();

    if (pointers.size >= 2) {
      const pts = [...pointers.values()];
      const a = pts[0]!;
      const b = pts[1]!;
      const rect = canvas.getBoundingClientRect();
      gesture = {
        kind: "pinch",
        startDist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        startCell: view.cell,
        startViewX: view.x,
        startViewY: view.y,
        startMx: (a.x + b.x) / 2 - rect.left,
        startMy: (a.y + b.y) / 2 - rect.top,
      };
      syncCursor();
      return;
    }

    if (e.button === 1 || tool === "move" || spaceDown) {
      gesture = {
        kind: "pan",
        lastX: e.clientX,
        lastY: e.clientY,
        viaSpace: spaceDown,
      };
      if (spaceDown) spaceDragged = true;
      syncCursor();
      return;
    }

    const value: 0 | 1 = e.button === 2 || e.ctrlKey || tool === "erase" ? 0 : 1;
    const cell = cellAtClient(e.clientX, e.clientY);
    gesture = { kind: "paint", value, last: cell };
    if (cell) {
      paintAt(cell.x, cell.y, value);
      hover = cell;
      publish();
    }
  }

  function updatePinch() {
    if (gesture?.kind !== "pinch") return;
    const pts = [...pointers.values()];
    if (pts.length < 2) return;
    const a = pts[0]!;
    const b = pts[1]!;
    const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const rect = canvas.getBoundingClientRect();
    const mx = (a.x + b.x) / 2 - rect.left;
    const my = (a.y + b.y) / 2 - rect.top;
    const next = nearestZoom(gesture.startCell * (dist / gesture.startDist));
    const wx = (gesture.startMx - gesture.startViewX) / gesture.startCell;
    const wy = (gesture.startMy - gesture.startViewY) / gesture.startCell;
    view.cell = next;
    view.x = mx - wx * next;
    view.y = my - wy * next;
    if (view.cell !== store.snap.cellSize) publish();
  }

  function onPointerMove(e: PointerEvent) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      if (gesture?.kind !== "pinch") {
        const pts = [...pointers.values()];
        if (pts.length >= 2) {
          const a = pts[0]!;
          const b = pts[1]!;
          const rect = canvas.getBoundingClientRect();
          gesture = {
            kind: "pinch",
            startDist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
            startCell: view.cell,
            startViewX: view.x,
            startViewY: view.y,
            startMx: (a.x + b.x) / 2 - rect.left,
            startMy: (a.y + b.y) / 2 - rect.top,
          };
        }
      }
      updatePinch();
      return;
    }
    if (gesture?.kind === "pan") {
      view.x += e.clientX - gesture.lastX;
      view.y += e.clientY - gesture.lastY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      if (gesture.viaSpace) spaceDragged = true;
      return;
    }
    if (gesture?.kind === "paint") {
      const coalesced =
        typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
      const events = coalesced.length > 0 ? coalesced : [e];
      for (const ev of events) {
        const cell = cellAtClient(ev.clientX, ev.clientY);
        if (!cell) continue;
        if (gesture.last) stroke(gesture.last.x, gesture.last.y, cell.x, cell.y, gesture.value);
        else paintAt(cell.x, cell.y, gesture.value);
        gesture.last = cell;
        hover = cell;
      }
      publish();
      return;
    }
    hover = cellAtClient(e.clientX, e.clientY);
  }

  function endPointer(e: PointerEvent) {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      gesture = null;
      syncCursor();
    } else if (gesture?.kind === "pinch" && pointers.size < 2) {
      gesture = null;
      syncCursor();
    }
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey) {
      view.x -= e.deltaX;
      view.y -= e.deltaY;
      return;
    }
    const dy =
      e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * height : e.deltaY;
    wheelAcc += dy;
    const threshold = e.ctrlKey ? 12 : 48;
    if (Math.abs(wheelAcc) < threshold) return;
    const steps = clamp(Math.trunc(wheelAcc / threshold), -2, 2);
    wheelAcc = 0;
    const dir = steps > 0 ? -1 : 1;
    for (let i = 0; i < Math.abs(steps); i++) zoomBy(dir, e.clientX, e.clientY);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (isFormTarget(e.target)) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) {
        spaceDown = true;
        spaceDragged = false;
        syncCursor();
      }
      return;
    }
    if (e.code === "ArrowLeft") {
      view.x += 56;
      e.preventDefault();
    } else if (e.code === "ArrowRight") {
      view.x -= 56;
      e.preventDefault();
    } else if (e.code === "ArrowUp") {
      view.y += 56;
      e.preventDefault();
    } else if (e.code === "ArrowDown") {
      view.y -= 56;
      e.preventDefault();
    } else if (e.key === "+" || e.key === "=") {
      zoomBy(1);
      e.preventDefault();
    } else if (e.key === "-" || e.key === "_") {
      zoomBy(-1);
      e.preventDefault();
    } else if (e.key === "." || e.code === "Period") {
      stepOnce();
      e.preventDefault();
    } else if (e.key === "[") {
      setSpeedIndex(speedIndex - 1);
    } else if (e.key === "]") {
      setSpeedIndex(speedIndex + 1);
    } else if (e.key === "f" || e.key === "F") {
      fitWorld();
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    if (e.code !== "Space") return;
    if (!isFormTarget(e.target) && spaceDown && !spaceDragged) togglePlay();
    spaceDown = false;
    syncCursor();
  }

  function onContextMenu(e: Event) {
    e.preventDefault();
  }

  loadPrefs();
  syncCursor();
  publish();

  const ro = new ResizeObserver(() => {
    measure();
    draw();
  });
  ro.observe(canvas.parentElement ?? canvas);
  measure();

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * dpr) && width > 0) measure();
    if (playing) {
      acc += dt;
      const interval = 1 / SPEEDS[speedIndex]!;
      let steps = 0;
      while (acc >= interval && steps < 4) {
        runStep();
        acc -= interval;
        steps += 1;
      }
      if (steps === 4) acc = 0;
      if (steps > 0) publish();
    } else if (acc !== 0) {
      acc = 0;
    }
    draw();
  };
  raf = requestAnimationFrame(frame);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("lostpointercapture", endPointer);
  canvas.addEventListener("contextmenu", onContextMenu);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const debug = {
    get generation() {
      return generation;
    },
    get population() {
      return population;
    },
    get cellSize() {
      return view.cell;
    },
    get playing() {
      return playing;
    },
    get wrap() {
      return wrap;
    },
    cols: COLS,
    rows: ROWS,
    cell(x: number, y: number) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return 0;
      return current[y * COLS + x] ?? 0;
    },
    step: stepOnce,
    play() {
      setPlaying(true);
    },
    pause() {
      setPlaying(false);
    },
    load(id: string) {
      loadPattern(id, false);
    },
    paint(x: number, y: number, value: 0 | 1 = 1) {
      paintAt(x, y, value);
      publish();
    },
  };
  window.__life = debug;

  return {
    togglePlay,
    step: stepOnce,
    setSpeedIndex,
    setTool,
    setWrap,
    clear: clearBoard,
    randomize,
    loadPattern: (id: string) => loadPattern(id, false),
    zoomBy,
    fitWorld,
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endPointer);
      canvas.removeEventListener("pointercancel", endPointer);
      canvas.removeEventListener("lostpointercapture", endPointer);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (window.__life === debug) delete window.__life;
    },
  };
}

export type LifeApi = ReturnType<typeof attachLife>;

declare global {
  interface Window {
    __life?: {
      generation: number;
      population: number;
      cellSize: number;
      playing: boolean;
      wrap: boolean;
      cols: number;
      rows: number;
      cell: (x: number, y: number) => number;
      step: () => void;
      play: () => void;
      pause: () => void;
      load: (id: string) => void;
      paint: (x: number, y: number, value?: 0 | 1) => void;
    };
  }
}
