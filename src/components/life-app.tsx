import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import {
  Dice5,
  Eraser,
  Expand,
  Hand,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  SkipForward,
  Trash2,
} from "lucide-react";
import "@fontsource/newsreader/500.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/500.css";
import { PATTERNS } from "@/lib/life/patterns";
import {
  INITIAL_HUD,
  LifeStore,
  SPEEDS,
  attachLife,
  type Hud,
  type LifeApi,
  type Tool,
} from "@/lib/life/session";

function useHud<K extends keyof Hud>(store: LifeStore, key: K): Hud[K] {
  return useSyncExternalStore(
    store.subscribe,
    () => store.snap[key],
    () => INITIAL_HUD[key],
  );
}

function Generation({ store }: { store: LifeStore }) {
  const generation = useHud(store, "generation");
  return (
    <div className="life-stat">
      <span className="life-stat-label">Generation</span>
      <span className="life-stat-value" data-testid="generation">
        {generation.toLocaleString("en-US")}
      </span>
    </div>
  );
}

function Population({ store }: { store: LifeStore }) {
  const population = useHud(store, "population");
  return (
    <div className="life-stat">
      <span className="life-stat-label">Population</span>
      <span className="life-stat-value" data-testid="population">
        {population.toLocaleString("en-US")}
      </span>
    </div>
  );
}

function PatternList({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const patternId = useHud(store, "patternId");
  return (
    <div className="life-patterns">
      {PATTERNS.map((pattern) => (
        <button
          key={pattern.id}
          type="button"
          className="life-pattern"
          data-active={patternId === pattern.id ? "true" : "false"}
          data-pattern={pattern.id}
          onClick={() => apiRef.current?.loadPattern(pattern.id)}
        >
          <span className="life-pattern-name">{pattern.name}</span>
          <span className="life-pattern-hint">{pattern.hint}</span>
        </button>
      ))}
    </div>
  );
}

function PatternChips({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const patternId = useHud(store, "patternId");
  return (
    <div className="life-chips" aria-label="Patterns">
      {PATTERNS.map((pattern) => (
        <button
          key={pattern.id}
          type="button"
          className="life-chip"
          data-active={patternId === pattern.id ? "true" : "false"}
          data-pattern={pattern.id}
          onClick={() => apiRef.current?.loadPattern(pattern.id)}
        >
          {pattern.name}
        </button>
      ))}
    </div>
  );
}

function PlayButton({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const playing = useHud(store, "playing");
  const label = playing ? "Pause" : "Play";
  return (
    <button
      type="button"
      className="life-btn life-btn-primary"
      data-testid="play"
      aria-pressed={playing}
      aria-label={label}
      onClick={() => apiRef.current?.togglePlay()}
    >
      {playing ? (
        <Pause size={18} strokeWidth={1.75} aria-hidden />
      ) : (
        <Play size={18} strokeWidth={1.75} aria-hidden />
      )}
      <span className="life-label-optional">{label}</span>
    </button>
  );
}

function ToolCluster({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const tool = useHud(store, "tool");
  const tools: { id: Tool; label: string; icon: ReactNode }[] = [
    { id: "draw", label: "Draw", icon: <Pencil size={18} strokeWidth={1.75} aria-hidden /> },
    { id: "erase", label: "Erase", icon: <Eraser size={18} strokeWidth={1.75} aria-hidden /> },
    { id: "move", label: "Move", icon: <Hand size={18} strokeWidth={1.75} aria-hidden /> },
  ];
  return (
    <div className="life-cluster" role="group" aria-label="Pointer tool">
      {tools.map((item) => (
        <button
          key={item.id}
          type="button"
          className="life-btn life-btn-icon"
          aria-pressed={tool === item.id}
          aria-label={item.label}
          title={item.label}
          data-testid={`tool-${item.id}`}
          onClick={() => apiRef.current?.setTool(item.id)}
        >
          {item.icon}
        </button>
      ))}
    </div>
  );
}

function SpeedControl({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const speedIndex = useHud(store, "speedIndex");
  const speed = SPEEDS[speedIndex] ?? SPEEDS[4];
  return (
    <label className="life-speed">
      <span className="life-stat-label">Speed</span>
      <input
        className="life-range"
        type="range"
        min={0}
        max={SPEEDS.length - 1}
        step={1}
        value={speedIndex}
        aria-label="Speed"
        aria-valuetext={`${speed} generations per second`}
        data-testid="speed"
        onChange={(event) => apiRef.current?.setSpeedIndex(Number(event.target.value))}
      />
      <span className="life-speed-readout">{speed}/s</span>
    </label>
  );
}

function ZoomCluster({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const cellSize = useHud(store, "cellSize");
  return (
    <div className="life-cluster" role="group" aria-label="Zoom">
      <button
        type="button"
        className="life-btn life-btn-icon"
        aria-label="Zoom out"
        onClick={() => apiRef.current?.zoomBy(-1)}
      >
        <Minus size={18} strokeWidth={1.75} aria-hidden />
      </button>
      <span className="life-zoom-readout" data-testid="zoom">
        {cellSize}px
      </span>
      <button
        type="button"
        className="life-btn life-btn-icon"
        aria-label="Zoom in"
        data-testid="zoom-in"
        onClick={() => apiRef.current?.zoomBy(1)}
      >
        <Plus size={18} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}

function WrapButton({
  store,
  apiRef,
}: {
  store: LifeStore;
  apiRef: RefObject<LifeApi | null>;
}) {
  const wrap = useHud(store, "wrap");
  return (
    <button
      type="button"
      className="life-btn"
      aria-pressed={wrap}
      data-testid="wrap"
      onClick={() => apiRef.current?.setWrap(!wrap)}
    >
      Wrap
    </button>
  );
}

export function LifeApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const storeRef = useRef<LifeStore | null>(null);
  if (storeRef.current === null) storeRef.current = new LifeStore();
  const store = storeRef.current;
  const apiRef = useRef<LifeApi | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const api = attachLife(canvas, store);
    apiRef.current = api;
    return () => {
      api.destroy();
      apiRef.current = null;
    };
  }, [store]);

  return (
    <div className="life-shell">
      <header className="life-header">
        <div>
          <h1 className="life-title">Vivarium</h1>
          <p className="life-sub">
            Conway's Game of Life
            <span className="life-rule">B3/S23</span>
          </p>
        </div>
        <div className="life-stats">
          <Generation store={store} />
          <Population store={store} />
        </div>
      </header>

      <div className="life-body">
        <aside className="life-side">
          <div className="life-side-head">
            <span className="life-kicker">Patterns</span>
          </div>
          <PatternList store={store} apiRef={apiRef} />
          <p className="life-help">
            Drag draws. Right-drag erases. Scroll zooms. Space plays. Arrows pan. Period steps.
          </p>
        </aside>

        <div className="life-main">
          <PatternChips store={store} apiRef={apiRef} />
          <div className="life-plate">
            <canvas
              ref={canvasRef}
              data-testid="canvas"
              aria-label="Life grid. Drag to paint living cells."
            />
          </div>
        </div>
      </div>

      <footer className="life-dock">
        <div className="life-dock-row">
          <PlayButton store={store} apiRef={apiRef} />
          <button
            type="button"
            className="life-btn"
            data-testid="step"
            aria-label="Step one generation"
            onClick={() => apiRef.current?.step()}
          >
            <SkipForward size={18} strokeWidth={1.75} aria-hidden />
            <span className="life-label-optional">Step</span>
          </button>
          <ToolCluster store={store} apiRef={apiRef} />
          <SpeedControl store={store} apiRef={apiRef} />
          <ZoomCluster store={store} apiRef={apiRef} />
          <button
            type="button"
            className="life-btn"
            aria-label="Fit the whole grid"
            data-testid="fit"
            onClick={() => apiRef.current?.fitWorld()}
          >
            <Expand size={18} strokeWidth={1.75} aria-hidden />
            <span className="life-label-optional">Fit</span>
          </button>
          <WrapButton store={store} apiRef={apiRef} />
          <button
            type="button"
            className="life-btn"
            data-testid="random"
            aria-label="Randomize the visible grid"
            onClick={() => apiRef.current?.randomize()}
          >
            <Dice5 size={18} strokeWidth={1.75} aria-hidden />
            <span className="life-label-optional">Random</span>
          </button>
          <button
            type="button"
            className="life-btn"
            data-testid="clear"
            aria-label="Clear the grid"
            onClick={() => apiRef.current?.clear()}
          >
            <Trash2 size={18} strokeWidth={1.75} aria-hidden />
            <span className="life-label-optional">Clear</span>
          </button>
          <p className="life-mobile-help">Drag draws. Pinch zooms. Wrap joins the edges.</p>
        </div>
      </footer>
    </div>
  );
}
