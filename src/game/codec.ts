import { BiomeId, FlipMode, GravityDir, GRID_COLS, GRID_ROWS, LevelData, SaveState, TileType } from '../types';

const STORAGE_KEY = 'gravbit_save_v1';
const CODE_PREFIX = 'GV1-';

const BIOME_LIST: BiomeId[] = ['meadow', 'canyon', 'cavern', 'candy'];
const GRAV_LIST: GravityDir[] = ['down', 'up', 'left', 'right'];
const FLIP_LIST: FlipMode[] = ['invert', 'rotate4', 'none'];

const MAX_TILE_ID = 36;

export function createEmptyLevel(name = 'Untitled Stage', author = 'Player'): LevelData {
  const tiles = new Array<number>(GRID_COLS * GRID_ROWS).fill(TileType.Empty);
  // Friendly stone border so new creators can immediately jump in and sculpt
  for (let x = 0; x < GRID_COLS; x++) {
    tiles[x] = TileType.Solid;
    tiles[(GRID_ROWS - 1) * GRID_COLS + x] = TileType.Solid;
  }
  for (let y = 0; y < GRID_ROWS; y++) {
    tiles[y * GRID_COLS] = TileType.Solid;
    tiles[y * GRID_COLS + (GRID_COLS - 1)] = TileType.Solid;
  }
  // Place starter spawn & exit portal
  tiles[(GRID_ROWS - 2) * GRID_COLS + 2] = TileType.Spawn;
  tiles[(GRID_ROWS - 2) * GRID_COLS + (GRID_COLS - 3)] = TileType.Portal;

  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    author,
    biome: 'meadow',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tiles,
    settings: {
      baseGravity: 'down',
      gravityScale: 1.0,
      flipMode: 'invert',
      flipCharges: 1,
      cratesFollowFlip: true,
    },
    verified: false,
    isBuiltin: false,
    updatedAt: Date.now(),
  };
}

export function cloneLevel(level: LevelData, asCustom = false): LevelData {
  return {
    ...level,
    id: asCustom ? `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` : level.id,
    tiles: [...level.tiles],
    settings: { ...level.settings },
    isBuiltin: asCustom ? false : level.isBuiltin,
    updatedAt: Date.now(),
  };
}

export function rleEncode(tiles: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < tiles.length) {
    const val = tiles[i];
    let count = 1;
    while (i + count < tiles.length && tiles[i + count] === val) {
      count++;
    }
    const vStr = val.toString(36);
    if (count === 1) {
      parts.push(vStr);
    } else {
      parts.push(`${vStr}*${count.toString(36)}`);
    }
    i += count;
  }
  return parts.join(',');
}

export function rleDecode(encoded: string, expectedLen: number): number[] {
  const out: number[] = [];
  if (!encoded) return new Array<number>(expectedLen).fill(0);
  const parts = encoded.split(',');
  for (const part of parts) {
    if (!part) continue;
    const starIdx = part.indexOf('*');
    if (starIdx >= 0) {
      const val = parseInt(part.slice(0, starIdx), 36);
      const count = parseInt(part.slice(starIdx + 1), 36);
      if (Number.isNaN(val) || Number.isNaN(count) || count < 0 || count > 2000) continue;
      const safeVal = val >= 0 && val <= MAX_TILE_ID ? val : 0;
      for (let k = 0; k < count && out.length < expectedLen; k++) {
        out.push(safeVal);
      }
    } else {
      const val = parseInt(part, 36);
      const safeVal = !Number.isNaN(val) && val >= 0 && val <= MAX_TILE_ID ? val : 0;
      if (out.length < expectedLen) out.push(safeVal);
    }
  }
  while (out.length < expectedLen) out.push(0);
  return out;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  let b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLevelCode(level: LevelData): string {
  const payload = {
    v: 1,
    n: level.name.slice(0, 32),
    a: level.author.slice(0, 20),
    b: BIOME_LIST.indexOf(level.biome),
    c: level.cols,
    r: level.rows,
    g: GRAV_LIST.indexOf(level.settings.baseGravity),
    s: Math.round(level.settings.gravityScale * 100),
    f: FLIP_LIST.indexOf(level.settings.flipMode),
    ch: level.settings.flipCharges,
    cf: level.settings.cratesFollowFlip ? 1 : 0,
    t: rleEncode(level.tiles),
  };
  return CODE_PREFIX + toBase64Url(JSON.stringify(payload));
}

export function decodeLevelCode(rawCode: string): LevelData | null {
  try {
    const trimmed = rawCode.trim();
    if (!trimmed) return null;
    // Also support full URL pasted into the import box
    let code = trimmed;
    const urlMatch = trimmed.match(/[?&#]level=([^&#\s]+)/);
    if (urlMatch) {
      code = decodeURIComponent(urlMatch[1]);
    }
    if (code.startsWith(CODE_PREFIX)) {
      code = code.slice(CODE_PREFIX.length);
    }
    // Try GV1 base64url JSON
    let parsed: Record<string, unknown>;
    if (trimmed.startsWith('{')) {
      parsed = JSON.parse(trimmed);
      return sanitizeRawLevel(parsed);
    } else {
      parsed = JSON.parse(fromBase64Url(code));
    }

    if (typeof parsed !== 'object' || parsed === null) return null;

    if (typeof parsed.t === 'string') {
      const cols = Math.min(32, Math.max(12, Number(parsed.c) || GRID_COLS));
      const rows = Math.min(20, Math.max(8, Number(parsed.r) || GRID_ROWS));
      const tiles = rleDecode(parsed.t, cols * rows);
      const biome = BIOME_LIST[Number(parsed.b)] ?? 'meadow';
      const baseGravity = GRAV_LIST[Number(parsed.g)] ?? 'down';
      const flipMode = FLIP_LIST[Number(parsed.f)] ?? 'invert';
      const scaleRaw = Number(parsed.s) || 100;
      const gravityScale = Math.min(1.8, Math.max(0.5, scaleRaw / 100));
      const flipCharges = Number.isFinite(Number(parsed.ch))
        ? Math.min(99, Math.max(0, Number(parsed.ch)))
        : 1;

      const level: LevelData = {
        id: `shared_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: String(parsed.n || 'Shared Stage').slice(0, 32),
        author: String(parsed.a || 'Creator').slice(0, 20),
        biome,
        cols,
        rows,
        tiles,
        settings: {
          baseGravity,
          gravityScale,
          flipMode,
          flipCharges,
          cratesFollowFlip: parsed.cf !== 0,
        },
        isBuiltin: false,
        updatedAt: Date.now(),
      };
      return ensurePlayableLevel(level);
    }

    return sanitizeRawLevel(parsed);
  } catch {
    return null;
  }
}

function sanitizeRawLevel(raw: Record<string, unknown>): LevelData | null {
  try {
    const cols = Math.min(32, Math.max(12, Number(raw.cols) || GRID_COLS));
    const rows = Math.min(20, Math.max(8, Number(raw.rows) || GRID_ROWS));
    const rawTiles = Array.isArray(raw.tiles) ? raw.tiles : [];
    const tiles = new Array<number>(cols * rows).fill(0);
    for (let i = 0; i < tiles.length && i < rawTiles.length; i++) {
      const v = Number(rawTiles[i]);
      tiles[i] = Number.isInteger(v) && v >= 0 && v <= MAX_TILE_ID ? v : 0;
    }
    const settingsObj = (typeof raw.settings === 'object' && raw.settings !== null
      ? raw.settings
      : {}) as Record<string, unknown>;
    const biome = BIOME_LIST.includes(raw.biome as BiomeId) ? (raw.biome as BiomeId) : 'meadow';
    const baseGravity = GRAV_LIST.includes(settingsObj.baseGravity as GravityDir)
      ? (settingsObj.baseGravity as GravityDir)
      : 'down';
    const flipMode = FLIP_LIST.includes(settingsObj.flipMode as FlipMode)
      ? (settingsObj.flipMode as FlipMode)
      : 'invert';
    const gravityScale = Math.min(1.8, Math.max(0.5, Number(settingsObj.gravityScale) || 1.0));
    const flipCharges = Number.isFinite(Number(settingsObj.flipCharges))
      ? Math.min(99, Math.max(0, Number(settingsObj.flipCharges)))
      : 1;

    return ensurePlayableLevel({
      id: `shared_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(raw.name || 'Imported Stage').slice(0, 32),
      author: String(raw.author || 'Creator').slice(0, 20),
      biome,
      cols,
      rows,
      tiles,
      settings: {
        baseGravity,
        gravityScale,
        flipMode,
        flipCharges,
        cratesFollowFlip: settingsObj.cratesFollowFlip !== false,
      },
      isBuiltin: false,
      updatedAt: Date.now(),
    });
  } catch {
    return null;
  }
}

export function ensurePlayableLevel(level: LevelData): LevelData {
  const tiles = [...level.tiles];
  if (!tiles.includes(TileType.Spawn)) {
    const fallback = (level.rows - 2) * level.cols + 2;
    tiles[fallback] = TileType.Spawn;
  }
  if (!tiles.includes(TileType.Portal)) {
    const fallback = (level.rows - 2) * level.cols + (level.cols - 3);
    tiles[fallback] = TileType.Portal;
  }
  return { ...level, tiles };
}

export function buildShareUrl(level: LevelData): string {
  const code = encodeLevelCode(level);
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('level', code);
  return url.toString();
}

export function readSharedLevelFromUrl(): LevelData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramCode = params.get('level');
    if (paramCode) {
      return decodeLevelCode(paramCode);
    }
    if (window.location.hash.includes('level=')) {
      const hashCode = window.location.hash.split('level=')[1]?.split('&')[0];
      if (hashCode) return decodeLevelCode(decodeURIComponent(hashCode));
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSaveState(): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { muted: false, progress: {}, customLevels: [] };
    }
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    return {
      muted: Boolean(parsed.muted),
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      customLevels: Array.isArray(parsed.customLevels)
        ? parsed.customLevels.filter((l) => l && Array.isArray(l.tiles))
        : [],
    };
  } catch {
    return { muted: false, progress: {}, customLevels: [] };
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((totalSec * 10) % 10);
  if (mins > 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
  }
  return `${secs}.${tenths}s`;
}
