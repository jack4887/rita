import { BiomeId, GRID_COLS, GRID_ROWS, LevelData, LevelSettings, TileType } from '../types';

const CHAR_MAP: Record<string, TileType> = {
  '.': TileType.Empty,
  '#': TileType.Solid,
  'X': TileType.AccentBlock,
  '-': TileType.Platform,
  'C': TileType.Crumble,
  '^': TileType.SpikeUp,
  'v': TileType.SpikeDown,
  '<': TileType.SpikeLeft,
  '>': TileType.SpikeRight,
  'S': TileType.Spawn,
  'P': TileType.Portal,
  '*': TileType.Star,
  'G': TileType.Crystal,
  'J': TileType.SpringUp,
  'j': TileType.SpringDown,
  '[': TileType.SpringLeft,
  ']': TileType.SpringRight,
  'U': TileType.PadUp,
  'D': TileType.PadDown,
  'L': TileType.PadLeft,
  'R': TileType.PadRight,
  'u': TileType.ZoneUp,
  'd': TileType.ZoneDown,
  'l': TileType.ZoneLeft,
  'r': TileType.ZoneRight,
  'B': TileType.Crate,
  'a': TileType.SwitchA,
  'A': TileType.GateA,
  'b': TileType.SwitchB,
  'E': TileType.GateB,
  '1': TileType.SwitchAUp,
  '2': TileType.SwitchALeft,
  '3': TileType.SwitchARight,
  '4': TileType.SwitchBUp,
  '5': TileType.SwitchBLeft,
  '6': TileType.SwitchBRight,
  'K': TileType.Checkpoint,
};

function buildLevel(
  id: string,
  name: string,
  biome: BiomeId,
  settings: LevelSettings,
  hint: string,
  ascii: string[]
): LevelData {
  if (ascii.length !== GRID_ROWS) {
    throw new Error(`Level ${id} has ${ascii.length} rows, expected ${GRID_ROWS}`);
  }
  const tiles: number[] = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    const row = ascii[y];
    if (row.length !== GRID_COLS) {
      throw new Error(`Level ${id} row ${y} has length ${row.length}, expected ${GRID_COLS}`);
    }
    for (let x = 0; x < GRID_COLS; x++) {
      tiles.push(CHAR_MAP[row[x]] ?? TileType.Empty);
    }
  }
  return {
    id,
    name,
    author: 'Campaign',
    biome,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tiles,
    settings,
    verified: true,
    isBuiltin: true,
    hint,
  };
}

export const CAMPAIGN_LEVELS: LevelData[] = [
  // Stage 1: basic ceiling flips
  buildLevel(
    'builtin_01',
    '01 · First Flip',
    'meadow',
    { baseGravity: 'down', gravityScale: 1.0, flipMode: 'invert', flipCharges: 1, cratesFollowFlip: true },
    'Press Shift or E to flip gravity onto the ceiling.',
    [
      '########################',
      '#....vv...*......vv....#',
      '#.........##...........#',
      '#......................#',
      '#......................#',
      '#......##....##........#',
      '#......................#',
      '#..*...............*...#',
      '#..........##..........#',
      '#...####........####...#',
      '#......................#',
      '#S....................P#',
      '#####..^^^^^^..^^^^#####',
      '########################',
    ]
  ),

  // Stage 2: mid-air crystal recharge
  buildLevel(
    'builtin_02',
    '02 · Crystal Chain',
    'meadow',
    { baseGravity: 'down', gravityScale: 1.0, flipMode: 'invert', flipCharges: 1, cratesFollowFlip: true },
    'Turquoise crystals refill your gravity flip mid-air.',
    [
      '########################',
      '#..vv...####...vv...*..#',
      '#.......#..#........####',
      '#......................#',
      '#..*....#..#..G.....P..#',
      '#..##...#..#........####',
      '#......................#',
      '#....G..#..#..G..##....#',
      '#......................#',
      '#...##..#..#...*.......#',
      '#..............##..J...#',
      '#S..G...#..#.....####..#',
      '#####^^^^^^^^^^^^^^#####',
      '########################',
    ]
  ),

  // Stage 3: crates + updraft switch lock
  buildLevel(
    'builtin_03',
    '03 · Heavy Thinking',
    'canyon',
    { baseGravity: 'down', gravityScale: 1.0, flipMode: 'invert', flipCharges: 1, cratesFollowFlip: true },
    'Push the crate right and flip it up into the beam to lock the gate!',
    [
      '########################',
      '#........u1u.......#...#',
      '#........uuu.......#.*.#',
      '#........uuu.###...#...#',
      '#........uuu.......#...#',
      '#...*....uuu.......A...#',
      '#.#####............#...#',
      '#..................#...#',
      '#...........----...#...#',
      '#..B...............#...#',
      '#S.....K...........A..P#',
      '############...#####.###',
      '#^^^^^^^^^^^...^^^^^...#',
      '########################',
    ]
  ),

  // Stage 4: directional gravity pads
  buildLevel(
    'builtin_04',
    '04 · Sideways Ruin',
    'canyon',
    { baseGravity: 'down', gravityScale: 1.0, flipMode: 'invert', flipCharges: 1, cratesFollowFlip: true },
    'Arrow pads snap your gravity onto any wall.',
    [
      '########################',
      '#..v...*...L........v..#',
      '#.....###..............#',
      '#......................#',
      '#..D..X.........X..*...#',
      '#.....X..####...X..##..#',
      '#.....X.........X......#',
      '#.....X...*.....X......#',
      '#.....X..####...X......#',
      '#S..R.X.........X..U..P#',
      '#######.........X..#####',
      '#.....#...K.....#......#',
      '#.....###^^^^####......#',
      '########################',
    ]
  ),

  // Stage 5: low gravity and crumble bridges
  buildLevel(
    'builtin_05',
    '05 · Moon Drift',
    'cavern',
    { baseGravity: 'down', gravityScale: 0.58, flipMode: 'invert', flipCharges: 1, cratesFollowFlip: true },
    'Low gravity makes every jump soar high and floaty.',
    [
      '########################',
      '#...*...vv....*...vv...#',
      '#..###.......###.......#',
      '#......................#',
      '#.........G............#',
      '#......CCCCCC..........#',
      '#..................G...#',
      '#...CC........CC.......#',
      '#..........*...........#',
      '#........#####......P..#',
      '#S....G............#####',
      '####..J....K..CC...#####',
      '####^^^^^^###^^^^^^^^###',
      '########################',
    ]
  ),

  // Stage 6: gravity zones only
  buildLevel(
    'builtin_06',
    '06 · Current Maze',
    'cavern',
    { baseGravity: 'down', gravityScale: 0.95, flipMode: 'none', flipCharges: 0, cratesFollowFlip: true },
    'Drop the crate down the downdraft onto the amber switch, then ride right!',
    [
      '########################',
      '#uuuu.rrrrrrrrr*r#.....#',
      '#uuuu.rrrrrr###rr#..P..#',
      '#uuuu.rrrrr#ddd#rA.###.#',
      '#uuuu######.ddd#r#.....#',
      '#uuuu#......ddd#r#.....#',
      '#uuuu#...B..ddd#r#..*..#',
      '#uuuu#..###.ddd#r#..#..#',
      '#uuuu#......dad.r#.....#',
      '#uuuu#..K...###..#.....#',
      '#S...######......#.....#',
      '#####^^^^^^######A######',
      '#^^^^^^^^^^######A######',
      '########################',
    ]
  ),

  // Stage 7: 4-way rotation
  buildLevel(
    'builtin_07',
    '07 · Four Axes',
    'candy',
    { baseGravity: 'down', gravityScale: 0.95, flipMode: 'rotate4', flipCharges: 2, cratesFollowFlip: true },
    'Q and E rotate gravity 90°. Shift flips 180°.',
    [
      '########################',
      '#...*...#.....*...#....#',
      '#..###..#..#####..#..P.#',
      '#.......#..#...#..#..###',
      '#..B....#..#...#..#....#',
      '#..##...#..#...#..E....#',
      '#.......A..#...#..#....#',
      '#..^^^..#..#...#..#..*.#',
      '#..###..#..#.b.#..#.####',
      '#..a.#..#..#####..#....#',
      '#S..K...#.........#....#',
      '#####...####...####..J.#',
      '#^^^^^^^####^^^####^####',
      '########################',
    ]
  ),

  // Stage 8: combined mechanics finale
  buildLevel(
    'builtin_08',
    '08 · Sky Sanctuary',
    'candy',
    { baseGravity: 'down', gravityScale: 0.9, flipMode: 'rotate4', flipCharges: 2, cratesFollowFlip: true },
    'Slide the crate into the updraft to unlock Gate A, then hit Gate B!',
    [
      '########################',
      '#.*...#..u1u..#...*...P#',
      '#.###.#..uuu..#.####.###',
      '#.....#..uuu..#..b.#...#',
      '#..B.....uuu..A..###...#',
      '#..CC....uuu..#....E...#',
      '#........uuu..#....E...#',
      '#..G..#..uuu..#..G.#...#',
      '#.....#..###..#....#...#',
      '#...^.#...*...#..J.#...#',
      '#S..K.#..CCC..#..###...#',
      '#####.###...###...###..#',
      '#^^^^^###^^^###^^^###^^#',
      '########################',
    ]
  ),
];

export const TITLE_DIORAMA_LEVEL: LevelData = buildLevel(
  'title_diorama',
  'Title Diorama',
  'meadow',
  { baseGravity: 'down', gravityScale: 0.9, flipMode: 'invert', flipCharges: 2, cratesFollowFlip: true },
  '',
  [
    '........................',
    '........................',
    '........................',
    '........................',
    '.......##...*...##......',
    '........................',
    '........................',
    '...###......G......###..',
    '........................',
    '........####............',
    '..###..........####...P.',
    '..#S#..^^..J..^^..#..###',
    '..###..##.....##..#..###',
    '########################',
  ]
);
