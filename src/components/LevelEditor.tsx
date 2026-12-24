import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Eraser,
  Play,
  Redo2,
  RotateCw,
  Save,
  Share2,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Layers,
} from 'lucide-react';
import {
  BiomeId,
  BIOMES,
  FlipMode,
  GravityDir,
  LevelData,
  TILE_PX,
  TileType,
} from '../types';
import { sound } from '../game/audio';
import { cloneLevel } from '../game/codec';
import { drawTileForEditor, getTilePreviewDataUrl } from '../game/sprites';

interface PaletteItem {
  tile: TileType;
  label: string;
  cat: 'terrain' | 'gravity' | 'puzzle' | 'flow';
}

const PALETTE: PaletteItem[] = [
  { tile: TileType.Solid, label: 'Stone', cat: 'terrain' },
  { tile: TileType.AccentBlock, label: 'Pillar', cat: 'terrain' },
  { tile: TileType.Platform, label: 'Ledge', cat: 'terrain' },
  { tile: TileType.Crumble, label: 'Crumble', cat: 'terrain' },
  { tile: TileType.SpikeUp, label: 'Spike', cat: 'terrain' },
  { tile: TileType.Crystal, label: 'Crystal', cat: 'gravity' },
  { tile: TileType.PadUp, label: 'Pad ↑', cat: 'gravity' },
  { tile: TileType.PadDown, label: 'Pad ↓', cat: 'gravity' },
  { tile: TileType.PadLeft, label: 'Pad ←', cat: 'gravity' },
  { tile: TileType.PadRight, label: 'Pad →', cat: 'gravity' },
  { tile: TileType.ZoneUp, label: 'Zone ↑', cat: 'gravity' },
  { tile: TileType.ZoneDown, label: 'Zone ↓', cat: 'gravity' },
  { tile: TileType.ZoneLeft, label: 'Zone ←', cat: 'gravity' },
  { tile: TileType.ZoneRight, label: 'Zone →', cat: 'gravity' },
  { tile: TileType.Crate, label: 'Crate', cat: 'puzzle' },
  { tile: TileType.SpringUp, label: 'Spring', cat: 'puzzle' },
  { tile: TileType.SwitchA, label: 'Switch A', cat: 'puzzle' },
  { tile: TileType.GateA, label: 'Gate A', cat: 'puzzle' },
  { tile: TileType.SwitchB, label: 'Switch B', cat: 'puzzle' },
  { tile: TileType.GateB, label: 'Gate B', cat: 'puzzle' },
  { tile: TileType.Spawn, label: 'Goat', cat: 'flow' },
  { tile: TileType.Portal, label: 'Portal', cat: 'flow' },
  { tile: TileType.Star, label: 'Star', cat: 'flow' },
  { tile: TileType.Checkpoint, label: 'Lantern', cat: 'flow' },
  { tile: TileType.Empty, label: 'Erase', cat: 'flow' },
];

const ROTATION_GROUPS: TileType[][] = [
  [TileType.SpikeUp, TileType.SpikeRight, TileType.SpikeDown, TileType.SpikeLeft],
  [TileType.SpringUp, TileType.SpringRight, TileType.SpringDown, TileType.SpringLeft],
  [TileType.PadUp, TileType.PadRight, TileType.PadDown, TileType.PadLeft],
  [TileType.ZoneUp, TileType.ZoneRight, TileType.ZoneDown, TileType.ZoneLeft],
  [TileType.SwitchA, TileType.SwitchARight, TileType.SwitchAUp, TileType.SwitchALeft],
  [TileType.SwitchB, TileType.SwitchBRight, TileType.SwitchBUp, TileType.SwitchBLeft],
];

function rotateTile(t: TileType): TileType {
  for (const grp of ROTATION_GROUPS) {
    const idx = grp.indexOf(t);
    if (idx >= 0) return grp[(idx + 1) % grp.length];
  }
  return t;
}

function isRotatable(t: TileType): boolean {
  return ROTATION_GROUPS.some((grp) => grp.includes(t));
}

function gravityFeelLabel(scale: number): string {
  if (scale <= 0.65) return 'Moon Float';
  if (scale <= 0.85) return 'Light';
  if (scale <= 1.15) return 'Standard';
  if (scale <= 1.45) return 'Brisk';
  return 'Heavy';
}

interface LevelEditorProps {
  initialLevel: LevelData;
  onExit: () => void;
  onSave: (level: LevelData) => void;
  onPlaytest: (level: LevelData) => void;
  onShare: (level: LevelData) => void;
}

export function LevelEditor({
  initialLevel,
  onExit,
  onSave,
  onPlaytest,
  onShare,
}: LevelEditorProps) {
  const [level, setLevel] = useState<LevelData>(() => cloneLevel(initialLevel, false));
  const [selectedTile, setSelectedTile] = useState<TileType>(TileType.Solid);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [undoStack, setUndoStack] = useState<number[][]>([]);
  const [redoStack, setRedoStack] = useState<number[][]>([]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'tiles' | 'rules'>('tiles');

  const paintingRef = useRef<{ active: boolean; erase: boolean }>({ active: false, erase: false });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const biome = BIOMES[level.biome];

  const previews = useMemo(() => {
    const map: Record<number, string> = {};
    for (const item of PALETTE) {
      if (item.tile !== TileType.Empty) {
        map[item.tile] = getTilePreviewDataUrl(item.tile, level.biome);
      }
    }
    return map;
  }, [level.biome]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = level.cols * TILE_PX;
    const h = level.rows * TILE_PX;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const bg = bgImgRef.current;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bg, 0, 0, w, h);
      ctx.fillStyle = 'rgba(8, 22, 42, 0.34)';
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, biome.skyTop);
      grad.addColorStop(0.6, biome.skyMid);
      grad.addColorStop(1, biome.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.imageSmoothingEnabled = false;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= level.cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * TILE_PX, 0);
      ctx.lineTo(x * TILE_PX, h);
      ctx.stroke();
    }
    for (let y = 0; y <= level.rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * TILE_PX);
      ctx.lineTo(w, y * TILE_PX);
      ctx.stroke();
    }

    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const t = level.tiles[y * level.cols + x] as TileType;
        if (t === TileType.Empty) continue;
        drawTileForEditor(ctx, t, x * TILE_PX, y * TILE_PX, x, y, level.biome, 0, {
          top: y > 0 && level.tiles[(y - 1) * level.cols + x] === TileType.Solid,
          bot: y < level.rows - 1 && level.tiles[(y + 1) * level.cols + x] === TileType.Solid,
          left: x > 0 && level.tiles[y * level.cols + (x - 1)] === TileType.Solid,
          right: x < level.cols - 1 && level.tiles[y * level.cols + (x + 1)] === TileType.Solid,
        });
      }
    }

    if (hoverCell) {
      const dx = hoverCell.x * TILE_PX;
      const dy = hoverCell.y * TILE_PX;
      ctx.globalAlpha = 0.65;
      if (selectedTile !== TileType.Empty) {
        drawTileForEditor(ctx, selectedTile, dx, dy, hoverCell.x, hoverCell.y, level.biome, 0);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = selectedTile === TileType.Empty ? '#ff6e7f' : '#ffffff';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(dx + 0.5, dy + 0.5, TILE_PX - 1, TILE_PX - 1);
    }
  }, [level, hoverCell, selectedTile, biome]);

  useEffect(() => {
    const img = new Image();
    img.src = biome.bgImage;
    img.onload = () => {
      bgImgRef.current = img;
      drawCanvas();
    };
    bgImgRef.current = img;
    drawCanvas();
  }, [biome.bgImage, drawCanvas]);

  const applyPaint = useCallback(
    (x: number, y: number, tileToPlace: TileType) => {
      if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return;
      const idx = y * level.cols + x;
      setLevel((prev) => {
        if (prev.tiles[idx] === tileToPlace) return prev;
        const nextTiles = [...prev.tiles];
        if (tileToPlace === TileType.Spawn || tileToPlace === TileType.Portal) {
          for (let i = 0; i < nextTiles.length; i++) {
            if (nextTiles[i] === tileToPlace) nextTiles[i] = TileType.Empty;
          }
        }
        nextTiles[idx] = tileToPlace;
        return { ...prev, tiles: nextTiles, verified: false, updatedAt: Date.now() };
      });
    },
    [level.cols, level.rows]
  );

  const cellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * level.cols);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * level.rows);
    if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return null;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cell = cellFromEvent(e);
    if (!cell) return;
    const erase = e.button === 2;
    paintingRef.current = { active: true, erase };
    setUndoStack((s) => [...s.slice(-29), [...level.tiles]]);
    setRedoStack([]);
    const tile = erase ? TileType.Empty : selectedTile;
    applyPaint(cell.x, cell.y, tile);
    if (tile === TileType.Empty) sound.playErase();
    else sound.playPlace();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = cellFromEvent(e);
    setHoverCell(cell);
    if (!paintingRef.current.active || !cell) return;
    applyPaint(cell.x, cell.y, paintingRef.current.erase ? TileType.Empty : selectedTile);
  };

  const handlePointerUp = () => {
    paintingRef.current.active = false;
  };

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const last = stack[stack.length - 1];
      setRedoStack((r) => [...r, [...level.tiles]]);
      setLevel((prev) => ({ ...prev, tiles: last, verified: false }));
      sound.playClick();
      return stack.slice(0, -1);
    });
  }, [level.tiles]);

  const handleRedo = useCallback(() => {
    setRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const next = stack[stack.length - 1];
      setUndoStack((u) => [...u, [...level.tiles]]);
      setLevel((prev) => ({ ...prev, tiles: next, verified: false }));
      sound.playClick();
      return stack.slice(0, -1);
    });
  }, [level.tiles]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key.toLowerCase() === 'r') {
        setSelectedTile((t) => rotateTile(t));
        sound.playClick();
      } else if (e.key.toLowerCase() === 'e') {
        setSelectedTile(TileType.Empty);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  const handleClear = () => {
    setUndoStack((s) => [...s.slice(-29), [...level.tiles]]);
    setRedoStack([]);
    const tiles = new Array<number>(level.cols * level.rows).fill(TileType.Empty);
    for (let x = 0; x < level.cols; x++) {
      tiles[x] = TileType.Solid;
      tiles[(level.rows - 1) * level.cols + x] = TileType.Solid;
    }
    for (let y = 0; y < level.rows; y++) {
      tiles[y * level.cols] = TileType.Solid;
      tiles[y * level.cols + (level.cols - 1)] = TileType.Solid;
    }
    tiles[(level.rows - 2) * level.cols + 2] = TileType.Spawn;
    tiles[(level.rows - 2) * level.cols + (level.cols - 3)] = TileType.Portal;
    setLevel((prev) => ({ ...prev, tiles, verified: false }));
    sound.playErase();
  };

  const handleSave = () => {
    onSave(level);
    setSavedNotice(true);
    sound.playCheckpoint();
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const hasSpawn = level.tiles.includes(TileType.Spawn);
  const hasPortal = level.tiles.includes(TileType.Portal);
  const canPlaytest = hasSpawn && hasPortal;

  const updateSettings = <K extends keyof LevelData['settings']>(
    key: K,
    value: LevelData['settings'][K]
  ) => {
    setLevel((prev) => ({
      ...prev,
      verified: false,
      settings: { ...prev.settings, [key]: value },
    }));
  };

  const categories: Array<{ id: PaletteItem['cat']; title: string }> = [
    { id: 'terrain', title: 'Terrain' },
    { id: 'gravity', title: 'Gravity' },
    { id: 'puzzle', title: 'Puzzle' },
    { id: 'flow', title: 'Flow' },
  ];

  const paletteContent = (
    <div className="flex lg:flex-col gap-3">
      {categories.map((cat) => (
        <div key={cat.id} className="shrink-0">
          <div className="text-[11px] font-bold text-sky-200/75 mb-1.5 px-0.5">{cat.title}</div>
          <div className="flex lg:grid lg:grid-cols-3 gap-1.5">
            {PALETTE.filter((p) => p.cat === cat.id).map((item) => {
              const active = selectedTile === item.tile;
              return (
                <button
                  key={item.tile}
                  onClick={() => setSelectedTile(item.tile)}
                  title={item.label}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl border-2 transition-colors cursor-pointer min-w-[54px] min-h-[54px] ${
                    active
                      ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                      : 'bg-[#081729]/80 border-white/10 text-sky-100/80 hover:border-white/30'
                  }`}
                >
                  {item.tile === TileType.Empty ? (
                    <Eraser className="w-5 h-5 my-0.5 text-rose-300" />
                  ) : (
                    <img
                      src={previews[item.tile]}
                      alt={item.label}
                      className="w-6 h-6 pixelated pointer-events-none"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                  <span className="text-[9px] font-bold leading-tight mt-0.5 truncate max-w-full">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const rulesContent = (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-bold text-sky-200/75">Creator Name</label>
        <input
          type="text"
          maxLength={20}
          value={level.author}
          onChange={(e) => setLevel((p) => ({ ...p, author: e.target.value }))}
          className="bg-[#081729] border border-sky-200/20 focus:border-amber-300 rounded-xl px-3 py-2 text-xs text-white outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] font-bold text-sky-200/75">World Theme</label>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(BIOMES) as BiomeId[]).map((bId) => {
            const b = BIOMES[bId];
            const active = level.biome === bId;
            return (
              <button
                key={bId}
                onClick={() => setLevel((p) => ({ ...p, biome: bId }))}
                className={`rounded-xl border-2 overflow-hidden text-left transition-colors cursor-pointer ${
                  active ? 'border-amber-300' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <img src={b.bgImage} alt={b.label} className="w-full h-10 object-cover" />
                <div className="bg-[#081729]/90 px-2 py-1 text-[10px] font-bold text-sky-50 truncate">
                  {b.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] font-bold text-sky-200/75">Base Gravity</label>
        <div className="grid grid-cols-4 gap-1.5">
          {(['down', 'up', 'left', 'right'] as GravityDir[]).map((dir) => {
            const active = level.settings.baseGravity === dir;
            const Icon =
              dir === 'down' ? ArrowDown : dir === 'up' ? ArrowUp : dir === 'left' ? ArrowLeft : ArrowRight;
            return (
              <button
                key={dir}
                onClick={() => updateSettings('baseGravity', dir)}
                className={`h-10 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-colors ${
                  active
                    ? 'bg-teal-400/25 border-teal-300 text-teal-200'
                    : 'bg-[#081729]/80 border-white/10 text-sky-100/80'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold text-sky-200/75">Gravity Strength</span>
          <span className="font-mono-code text-teal-300 tabular-nums">
            {level.settings.gravityScale.toFixed(2)}× · {gravityFeelLabel(level.settings.gravityScale)}
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={1.8}
          step={0.05}
          value={level.settings.gravityScale}
          onChange={(e) => updateSettings('gravityScale', parseFloat(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer h-6"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[11px] font-bold text-sky-200/75">Goat Flip Ability</label>
        <div className="flex flex-col gap-1">
          {([
            { id: 'invert', label: 'Invert 180° (Flip)' },
            { id: 'rotate4', label: '4-Way Rotate (Q / E)' },
            { id: 'none', label: 'Pads & Zones Only' },
          ] as Array<{ id: FlipMode; label: string }>).map((opt) => (
            <button
              key={opt.id}
              onClick={() => updateSettings('flipMode', opt.id)}
              className={`min-h-[38px] px-3 rounded-xl border text-left text-xs font-bold cursor-pointer transition-colors ${
                level.settings.flipMode === opt.id
                  ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                  : 'bg-[#081729]/80 border-white/10 text-sky-100/80'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {level.settings.flipMode !== 'none' && (
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-sky-200/75">Flips Per Landing</label>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 99].map((ch) => (
              <button
                key={ch}
                onClick={() => updateSettings('flipCharges', ch)}
                className={`h-9 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  level.settings.flipCharges === ch
                    ? 'bg-teal-400/25 border-teal-300 text-teal-200'
                    : 'bg-[#081729]/80 border-white/10 text-sky-100/80'
                }`}
              >
                {ch === 99 ? '∞' : ch}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer min-h-[36px]">
        <span className="text-xs font-bold text-sky-50">Crates follow flip</span>
        <input
          type="checkbox"
          checked={level.settings.cratesFollowFlip}
          onChange={(e) => updateSettings('cratesFollowFlip', e.target.checked)}
          className="w-5 h-5 accent-teal-400 cursor-pointer"
        />
      </label>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-[#0b1f36] text-slate-100 flex flex-col overflow-hidden pt-safe pb-safe">
      <header className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#081729]/95 border-b border-sky-200/15 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onExit}
            className="app-btn app-btn-glass h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <input
            type="text"
            maxLength={32}
            value={level.name}
            onChange={(e) => setLevel((p) => ({ ...p, name: e.target.value }))}
            aria-label="Level name"
            className="bg-[#0b2036] border border-sky-200/20 focus:border-amber-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-amber-100 outline-none w-32 sm:w-48"
          />
          {level.verified && (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="hidden sm:flex app-btn app-btn-glass w-10 h-10 rounded-xl items-center justify-center disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSelectedTile((t) => rotateTile(t))}
            disabled={!isRotatable(selectedTile)}
            title="Rotate tile"
            className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-35 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleClear}
            title="Clear"
            className="hidden sm:flex app-btn app-btn-glass w-10 h-10 rounded-xl items-center justify-center text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleSave}
            className="app-btn app-btn-glass h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span className="hidden md:inline">{savedNotice ? 'Saved!' : 'Save'}</span>
          </button>
          <button
            onClick={() => onShare(level)}
            className="app-btn app-btn-glass h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden md:inline">Share</span>
          </button>
          <button
            onClick={() => onPlaytest(level)}
            disabled={!canPlaytest}
            className="app-btn app-btn-emerald h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Test
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <aside className="hidden lg:block w-[224px] shrink-0 bg-[#091a2e] border-r border-sky-200/12 p-3 overflow-y-auto editor-scroll">
          {paletteContent}
        </aside>

        <main className="flex-1 flex flex-col items-center justify-center p-2.5 sm:p-4 min-w-0 min-h-0 overflow-hidden bg-[#0e2640]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setHoverCell(null);
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="pixelated rounded-2xl border-2 border-sky-200/35 shadow-[0_14px_38px_rgba(3,10,22,0.55)] cursor-crosshair max-w-full max-h-full touch-none"
            style={{ aspectRatio: `${level.cols} / ${level.rows}`, width: 'min(100%, calc((100vh - 200px) * 1.71))' }}
          />
          {(!hasSpawn || !hasPortal) && (
            <p className="text-[11px] font-bold text-rose-300 mt-1.5">
              Place {!hasSpawn ? 'Goat Spawn' : ''}{!hasSpawn && !hasPortal ? ' & ' : ''}{!hasPortal ? 'Portal' : ''} to playtest
            </p>
          )}
        </main>

        <aside className="hidden lg:block w-[252px] shrink-0 bg-[#091a2e] border-l border-sky-200/12 p-4 overflow-y-auto editor-scroll">
          {rulesContent}
        </aside>

        <div className="lg:hidden bg-[#091a2e] border-t border-sky-200/20 flex flex-col max-h-[40vh] shrink-0">
          <div className="flex items-center gap-1.5 p-2 border-b border-white/10">
            <button
              onClick={() => setMobilePanel('tiles')}
              className={`flex-1 min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mobilePanel === 'tiles' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-sky-100'
              }`}
            >
              <Layers className="w-4 h-4" />
              Tiles
            </button>
            <button
              onClick={() => setMobilePanel('rules')}
              className={`flex-1 min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mobilePanel === 'rules' ? 'bg-teal-400 text-slate-950' : 'bg-white/10 text-sky-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Gravity &amp; Theme
            </button>
          </div>
          <div className="p-3 overflow-y-auto overflow-x-auto editor-scroll">
            {mobilePanel === 'tiles' ? paletteContent : rulesContent}
          </div>
        </div>
      </div>
    </div>
  );
}
