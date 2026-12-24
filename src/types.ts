export type GravityDir = 'down' | 'up' | 'left' | 'right';

export type FlipMode = 'invert' | 'rotate4' | 'none';

export type BiomeId = 'meadow' | 'canyon' | 'cavern' | 'candy';

export const GRID_COLS = 24;
export const GRID_ROWS = 14;
export const TILE_PX = 16;

export enum TileType {
  Empty = 0,
  Solid = 1,
  Platform = 2,
  Crumble = 3,
  SpikeUp = 4,
  SpikeDown = 5,
  SpikeLeft = 6,
  SpikeRight = 7,
  Spawn = 8,
  Portal = 9,
  Star = 10,
  Crystal = 11,
  SpringUp = 12,
  SpringDown = 13,
  SpringLeft = 14,
  SpringRight = 15,
  PadUp = 16,
  PadDown = 17,
  PadLeft = 18,
  PadRight = 19,
  ZoneUp = 20,
  ZoneDown = 21,
  ZoneLeft = 22,
  ZoneRight = 23,
  Crate = 24,
  SwitchA = 25,
  GateA = 26,
  SwitchB = 27,
  GateB = 28,
  Checkpoint = 29,
  AccentBlock = 30,
  SwitchAUp = 31,
  SwitchALeft = 32,
  SwitchARight = 33,
  SwitchBUp = 34,
  SwitchBLeft = 35,
  SwitchBRight = 36,
}

export interface LevelSettings {
  baseGravity: GravityDir;
  gravityScale: number; // 0.5 to 1.8
  flipMode: FlipMode;
  flipCharges: number; // 0, 1, 2, or 99 (infinite)
  cratesFollowFlip: boolean;
}

export interface LevelData {
  id: string;
  name: string;
  author: string;
  biome: BiomeId;
  cols: number;
  rows: number;
  tiles: number[]; // length cols * rows
  settings: LevelSettings;
  verified?: boolean;
  isBuiltin?: boolean;
  hint?: string;
  updatedAt?: number;
}

export interface LevelProgress {
  completed: boolean;
  bestStars: number;
  bestTimeMs: number;
  deaths: number;
}

export interface SaveState {
  muted: boolean;
  progress: Record<string, LevelProgress>;
  customLevels: LevelData[];
}

export interface PlayResult {
  levelId: string;
  levelName: string;
  timeMs: number;
  stars: number;
  totalStars: number;
  deaths: number;
  flipsUsed: number;
  isNewBest: boolean;
  isPlaytest: boolean;
}

export interface HudSnapshot {
  gravity: GravityDir;
  zoneOverride: GravityDir | null;
  flipsLeft: number;
  maxFlips: number;
  flipMode: FlipMode;
  starsCollected: number;
  starsTotal: number;
  timeMs: number;
  deaths: number;
  gateAOpen: boolean;
  gateBOpen: boolean;
}

export type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'LEVELS'
  | 'EDITOR';

export interface BiomePalette {
  id: BiomeId;
  label: string;
  bgImage: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunColor: string;
  sunGlow: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  brickMain: string;
  brickDark: string;
  brickLight: string;
  brickDeep: string;
  topCap: string;
  topCapLight: string;
  topCapDark: string;
  accentMain: string;
  accentLight: string;
  accentDark: string;
  ambientParticle: string;
  ambientStyle: 'pollen' | 'embers' | 'snow' | 'petals';
  frameBg: string;
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  meadow: {
    id: 'meadow',
    label: 'Alpine Peaks',
    bgImage: '/src/assets/images/bg_alpine_peaks_1798153354895.jpg',
    skyTop: '#1f87d6',
    skyMid: '#7bcbf7',
    skyBot: '#f8f2d8',
    sunColor: '#fffbe0',
    sunGlow: 'rgba(255, 245, 190, 0.35)',
    hillFar: '#4c8ca8',
    hillMid: '#376f80',
    hillNear: '#274f5c',
    brickMain: '#5b6b82',
    brickDark: '#414f66',
    brickLight: '#8295b0',
    brickDeep: '#263142',
    topCap: '#eef6fc',
    topCapLight: '#ffffff',
    topCapDark: '#9ec0d9',
    accentMain: '#2a9d8f',
    accentLight: '#6ee7d8',
    accentDark: '#19665e',
    ambientParticle: '#fffdf2',
    ambientStyle: 'pollen',
    frameBg: '#0c273d',
  },
  canyon: {
    id: 'canyon',
    label: 'Amber Mesa',
    bgImage: '/src/assets/images/bg_amber_mesa_1798153355751.jpg',
    skyTop: '#c45b47',
    skyMid: '#f09a59',
    skyBot: '#ffe29c',
    sunColor: '#fff4bd',
    sunGlow: 'rgba(255, 210, 120, 0.42)',
    hillFar: '#a84f3d',
    hillMid: '#82382c',
    hillNear: '#59231d',
    brickMain: '#b85d3b',
    brickDark: '#873d24',
    brickLight: '#e0895e',
    brickDeep: '#4d2013',
    topCap: '#f5c767',
    topCapLight: '#fff0ad',
    topCapDark: '#bd852f',
    accentMain: '#475569',
    accentLight: '#94a3b8',
    accentDark: '#1e293b',
    ambientParticle: '#ffe099',
    ambientStyle: 'embers',
    frameBg: '#2e1612',
  },
  cavern: {
    id: 'cavern',
    label: 'Aurora Glacier',
    bgImage: '/src/assets/images/bg_aurora_glacier_1798153356326.jpg',
    skyTop: '#0d3b80',
    skyMid: '#187599',
    skyBot: '#6ef2d6',
    sunColor: '#d9fffa',
    sunGlow: 'rgba(94, 245, 220, 0.35)',
    hillFar: '#1f4e78',
    hillMid: '#163f63',
    hillNear: '#0f2d4a',
    brickMain: '#385882',
    brickDark: '#243c5e',
    brickLight: '#6993c4',
    brickDeep: '#132238',
    topCap: '#6af5e2',
    topCapLight: '#d4fff9',
    topCapDark: '#23ab9d',
    accentMain: '#6366f1',
    accentLight: '#a5b4fc',
    accentDark: '#3730a3',
    ambientParticle: '#e0fffc',
    ambientStyle: 'snow',
    frameBg: '#0b1d36',
  },
  candy: {
    id: 'candy',
    label: 'Sakura Terrace',
    bgImage: '/src/assets/images/bg_sakura_terrace_1798153356145.jpg',
    skyTop: '#7c84d9',
    skyMid: '#cfa0e8',
    skyBot: '#ffd6e0',
    sunColor: '#fff5f9',
    sunGlow: 'rgba(255, 224, 238, 0.42)',
    hillFar: '#8e7cc2',
    hillMid: '#6f5c9e',
    hillNear: '#51417a',
    brickMain: '#6d5d7a',
    brickDark: '#4d3e59',
    brickLight: '#9c8aad',
    brickDeep: '#2e2438',
    topCap: '#ff9ebc',
    topCapLight: '#ffd6e5',
    topCapDark: '#c96184',
    accentMain: '#e8b85a',
    accentLight: '#ffe59c',
    accentDark: '#a37724',
    ambientParticle: '#ffc7dc',
    ambientStyle: 'petals',
    frameBg: '#271e3d',
  },
};

export function gravityVector(dir: GravityDir): { x: number; y: number } {
  switch (dir) {
    case 'down':
      return { x: 0, y: 1 };
    case 'up':
      return { x: 0, y: -1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}

export function oppositeGravity(dir: GravityDir): GravityDir {
  switch (dir) {
    case 'down':
      return 'up';
    case 'up':
      return 'down';
    case 'left':
      return 'right';
    case 'right':
      return 'left';
  }
}

export function rotateGravityCW(dir: GravityDir): GravityDir {
  switch (dir) {
    case 'down':
      return 'left';
    case 'left':
      return 'up';
    case 'up':
      return 'right';
    case 'right':
      return 'down';
  }
}

export function rotateGravityCCW(dir: GravityDir): GravityDir {
  switch (dir) {
    case 'down':
      return 'right';
    case 'right':
      return 'up';
    case 'up':
      return 'left';
    case 'left':
      return 'down';
  }
}

export function gravityLabel(dir: GravityDir): string {
  return dir.charAt(0).toUpperCase() + dir.slice(1);
}
