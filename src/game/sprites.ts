import { BiomeId, BiomePalette, BIOMES, GravityDir, TILE_PX, TileType } from '../types';

function hash2d(x: number, y: number): number {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) % 100;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function drawSolidTile(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  tx: number,
  ty: number,
  biome: BiomePalette,
  neighbors: { top: boolean; bot: boolean; left: boolean; right: boolean }
) {
  const s = TILE_PX;
  // Base brick fill
  px(ctx, dx, dy, s, s, biome.brickMain);

  // Staggered stone brick pattern
  const h = hash2d(tx, ty);
  const rowOffset = (ty % 2) * 4;
  // Mortar lines
  px(ctx, dx, dy + 7, s, 1, biome.brickDeep);
  px(ctx, dx, dy + 15, s, 1, biome.brickDeep);
  px(ctx, dx + ((rowOffset + 7) % s), dy, 1, 7, biome.brickDark);
  px(ctx, dx + ((rowOffset + 3) % s), dy + 8, 1, 7, biome.brickDark);
  px(ctx, dx + ((rowOffset + 11) % s), dy + 8, 1, 7, biome.brickDark);

  // Subtle brick face highlights & shade
  px(ctx, dx + 1, dy + 1, 5, 1, biome.brickLight);
  px(ctx, dx + 9, dy + 9, 4, 1, biome.brickLight);
  if (h % 3 === 0) {
    px(ctx, dx + 2, dy + 4, 2, 2, biome.brickDark);
  }
  if (h % 4 === 1) {
    px(ctx, dx + 10, dy + 12, 3, 2, biome.brickDark);
  }
  if (h % 5 === 2) {
    px(ctx, dx + 5, dy + 10, 2, 1, biome.brickLight);
  }

  // Exposed edge shading (auto-tile bevels)
  if (!neighbors.left) {
    px(ctx, dx, dy, 1, s, biome.brickDeep);
    px(ctx, dx + 1, dy, 1, s, biome.brickLight);
  }
  if (!neighbors.right) {
    px(ctx, dx + s - 1, dy, 1, s, biome.brickDeep);
    px(ctx, dx + s - 2, dy, 1, s, biome.brickDark);
  }
  if (!neighbors.bot) {
    px(ctx, dx, dy + s - 1, s, 1, biome.brickDeep);
    px(ctx, dx, dy + s - 2, s, 1, biome.brickDark);
    // Tiny hanging pixel vine / pebble
    if (h < 35) {
      const vx = dx + 3 + (h % 9);
      px(ctx, vx, dy + s, 2, 2, biome.topCapDark);
      if (h < 16) px(ctx, vx + 1, dy + s + 2, 1, 2, biome.topCap);
    }
  }
  if (!neighbors.top) {
    // Lush biome cap (grass / amber rim / crystal moss / frosting)
    px(ctx, dx, dy, s, 3, biome.topCap);
    px(ctx, dx, dy, s, 1, biome.topCapLight);
    px(ctx, dx, dy + 3, s, 1, biome.topCapDark);
    // Irregular overhanging pixel drips
    for (let i = 0; i < 4; i++) {
      const dropX = dx + i * 4 + ((h + i * 3) % 2);
      const dropH = 1 + ((h + i * 7) % 3);
      px(ctx, dropX, dy + 3, 2, dropH, i % 2 === 0 ? biome.topCap : biome.topCapDark);
    }
    // Tiny pixel flower or crystal tuft on occasional tiles
    if (h > 82) {
      px(ctx, dx + 4, dy - 1, 1, 1, biome.topCapLight);
      px(ctx, dx + 5, dy - 2, 2, 1, '#fff6b0');
      px(ctx, dx + 6, dy - 1, 1, 1, '#ff7b8a');
    } else if (h > 68 && h <= 76) {
      px(ctx, dx + 10, dy - 1, 1, 1, biome.topCapLight);
      px(ctx, dx + 11, dy - 2, 1, 2, biome.topCap);
    }
  }
}

export function drawAccentBlock(ctx: CanvasRenderingContext2D, dx: number, dy: number, biome: BiomePalette) {
  const s = TILE_PX;
  px(ctx, dx, dy, s, s, biome.accentDark);
  px(ctx, dx + 1, dy + 1, s - 2, s - 2, biome.accentMain);
  px(ctx, dx + 1, dy + 1, s - 2, 2, biome.accentLight);
  px(ctx, dx + 1, dy + 1, 2, s - 2, biome.accentLight);
  // Inner carved diamond motif
  px(ctx, dx + 7, dy + 4, 2, 8, biome.accentDark);
  px(ctx, dx + 4, dy + 7, 8, 2, biome.accentDark);
  px(ctx, dx + 6, dy + 6, 4, 4, biome.accentLight);
  px(ctx, dx + 7, dy + 7, 2, 2, biome.accentMain);
  // Corner bolts
  px(ctx, dx + 2, dy + 2, 1, 1, biome.accentDark);
  px(ctx, dx + s - 3, dy + 2, 1, 1, biome.accentDark);
  px(ctx, dx + 2, dy + s - 3, 1, 1, biome.accentDark);
  px(ctx, dx + s - 3, dy + s - 3, 1, 1, biome.accentDark);
}

export function drawOneWayPlatform(ctx: CanvasRenderingContext2D, dx: number, dy: number, biome: BiomePalette) {
  px(ctx, dx, dy, TILE_PX, 5, '#472d1c');
  px(ctx, dx, dy + 1, TILE_PX, 3, '#c78c52');
  px(ctx, dx, dy + 1, TILE_PX, 1, '#f2ca8f');
  px(ctx, dx + 1, dy + 4, TILE_PX - 2, 1, biome.brickDeep);
  // Brass rivets
  px(ctx, dx + 2, dy + 2, 2, 1, '#ffe082');
  px(ctx, dx + 12, dy + 2, 2, 1, '#ffe082');
  px(ctx, dx + 7, dy + 2, 2, 1, '#8c5828');
}

export function drawCrumbleTile(ctx: CanvasRenderingContext2D, dx: number, dy: number, shakeX = 0, shakeY = 0) {
  const x = dx + shakeX;
  const y = dy + shakeY;
  px(ctx, x, y, TILE_PX, TILE_PX, '#5c3c24');
  px(ctx, x + 1, y + 1, TILE_PX - 2, TILE_PX - 2, '#d4a36a');
  px(ctx, x + 1, y + 1, TILE_PX - 2, 2, '#f2d09b');
  px(ctx, x + 1, y + 13, TILE_PX - 2, 2, '#a3713e');
  // Dramatic crack lines
  px(ctx, x + 4, y + 2, 1, 4, '#4a2e19');
  px(ctx, x + 5, y + 5, 3, 1, '#4a2e19');
  px(ctx, x + 7, y + 6, 1, 5, '#4a2e19');
  px(ctx, x + 8, y + 9, 4, 1, '#4a2e19');
  px(ctx, x + 11, y + 3, 1, 3, '#4a2e19');
  px(ctx, x + 3, y + 10, 3, 1, '#4a2e19');
  // Highlight beside cracks
  px(ctx, x + 5, y + 2, 1, 3, '#fce4b8');
  px(ctx, x + 8, y + 6, 1, 3, '#fce4b8');
}

export function drawRotated(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  angleRad: number,
  drawFn: () => void
) {
  ctx.save();
  ctx.translate(dx + TILE_PX / 2, dy + TILE_PX / 2);
  ctx.rotate(angleRad);
  ctx.translate(-TILE_PX / 2, -TILE_PX / 2);
  drawFn();
  ctx.restore();
}

function spikeAngle(t: TileType): number {
  if (t === TileType.SpikeDown) return Math.PI;
  if (t === TileType.SpikeLeft) return -Math.PI / 2;
  if (t === TileType.SpikeRight) return Math.PI / 2;
  return 0;
}

export function drawSpike(ctx: CanvasRenderingContext2D, dx: number, dy: number, tile: TileType) {
  drawRotated(ctx, dx, dy, spikeAngle(tile), () => {
    // Pair of crimson spikes pointing up
    const drawOne = (ox: number) => {
      px(ctx, ox + 3, 5, 2, 2, '#401122');
      px(ctx, ox + 2, 7, 4, 3, '#401122');
      px(ctx, ox + 1, 10, 6, 6, '#401122');
      px(ctx, ox + 3, 6, 2, 2, '#ff6e7f');
      px(ctx, ox + 2, 8, 4, 3, '#e63956');
      px(ctx, ox + 1, 11, 6, 4, '#b82545');
      // White glint left edge
      px(ctx, ox + 3, 7, 1, 3, '#ffd6de');
      px(ctx, ox + 2, 10, 1, 4, '#ff9aa8');
      // Dark right facet
      px(ctx, ox + 5, 11, 1, 4, '#7d1730');
    };
    drawOne(0);
    drawOne(8);
    // Base lip
    px(ctx, 0, 14, 16, 2, '#4a1b2b');
    px(ctx, 1, 14, 14, 1, '#9c2d4b');
  });
}

function dirTileAngle(t: TileType): number {
  if (t === TileType.SpringDown || t === TileType.PadDown || t === TileType.ZoneDown || t === TileType.SwitchAUp || t === TileType.SwitchBUp) {
    return Math.PI;
  }
  if (t === TileType.SpringLeft || t === TileType.PadLeft || t === TileType.ZoneLeft || t === TileType.SwitchARight || t === TileType.SwitchBRight) {
    return -Math.PI / 2;
  }
  if (t === TileType.SpringRight || t === TileType.PadRight || t === TileType.ZoneRight || t === TileType.SwitchALeft || t === TileType.SwitchBLeft) {
    return Math.PI / 2;
  }
  return 0;
}

export function drawSpring(ctx: CanvasRenderingContext2D, dx: number, dy: number, tile: TileType, bounceOffset = 0) {
  drawRotated(ctx, dx, dy, dirTileAngle(tile), () => {
    const lift = Math.round(bounceOffset * 4);
    // Metallic base
    px(ctx, 2, 13, 12, 3, '#2d3b4f');
    px(ctx, 3, 13, 10, 1, '#6f85a6');
    // Coil spring zig-zag
    px(ctx, 5, 11 - lift, 6, 2, '#d1d5db');
    px(ctx, 4, 10 - Math.floor(lift * 0.6), 8, 1, '#9ca3af');
    px(ctx, 5, 9 - Math.floor(lift * 0.3), 6, 1, '#e5e7eb');
    // Bright lime bounce cap
    px(ctx, 1, 6 - lift, 14, 4, '#115e43');
    px(ctx, 2, 7 - lift, 12, 2, '#2cd47e');
    px(ctx, 2, 6 - lift, 12, 1, '#a3ffb5');
    // Up chevron on cap
    px(ctx, 7, 7 - lift, 2, 1, '#ffffff');
    px(ctx, 6, 8 - lift, 1, 1, '#e6fff0');
    px(ctx, 9, 8 - lift, 1, 1, '#e6fff0');
  });
}

export function drawGravityPad(ctx: CanvasRenderingContext2D, dx: number, dy: number, tile: TileType, time: number) {
  const pulse = Math.sin(time * 6) > 0 ? 1 : 0;
  // Angle points UP by default; map PadUp=0, PadRight=PI/2, PadDown=PI, PadLeft=-PI/2
  let angle = 0;
  if (tile === TileType.PadDown) angle = Math.PI;
  if (tile === TileType.PadLeft) angle = -Math.PI / 2;
  if (tile === TileType.PadRight) angle = Math.PI / 2;

  const isDownOrUp = tile === TileType.PadUp || tile === TileType.PadDown;
  const accent = tile === TileType.PadUp ? '#2ee6d6' : tile === TileType.PadDown ? '#ffad42' : '#c084fc';
  const bright = tile === TileType.PadUp ? '#b8fff8' : tile === TileType.PadDown ? '#ffe599' : '#f0d9ff';
  const dark = isDownOrUp ? (tile === TileType.PadUp ? '#116e7a' : '#8a440d') : '#582e8a';

  drawRotated(ctx, dx, dy, angle, () => {
    // Glowing diamond badge tile
    px(ctx, 2, 2, 12, 12, dark);
    px(ctx, 3, 3, 10, 10, '#182438');
    px(ctx, 3, 3, 10, 1, accent);
    px(ctx, 3, 12, 10, 1, accent);
    px(ctx, 3, 3, 1, 10, accent);
    px(ctx, 12, 3, 1, 10, accent);

    // Animated upward chevron
    const cy = 6 - pulse;
    px(ctx, 7, cy, 2, 2, bright);
    px(ctx, 6, cy + 1, 1, 2, accent);
    px(ctx, 9, cy + 1, 1, 2, accent);
    px(ctx, 5, cy + 2, 1, 2, accent);
    px(ctx, 10, cy + 2, 1, 2, accent);
    // Shaft
    px(ctx, 7, cy + 2, 2, 5, accent);
  });
}

export function drawGravityZone(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  tile: TileType,
  time: number
) {
  let angle = 0;
  let tint = 'rgba(46, 230, 214, 0.22)';
  let border = 'rgba(130, 255, 244, 0.45)';
  let arrow = 'rgba(195, 255, 250, 0.72)';

  if (tile === TileType.ZoneDown) {
    angle = Math.PI;
    tint = 'rgba(255, 173, 66, 0.22)';
    border = 'rgba(255, 214, 138, 0.45)';
    arrow = 'rgba(255, 239, 196, 0.72)';
  } else if (tile === TileType.ZoneLeft) {
    angle = -Math.PI / 2;
    tint = 'rgba(192, 132, 252, 0.22)';
    border = 'rgba(224, 189, 255, 0.45)';
    arrow = 'rgba(242, 224, 255, 0.72)';
  } else if (tile === TileType.ZoneRight) {
    angle = Math.PI / 2;
    tint = 'rgba(96, 186, 255, 0.22)';
    border = 'rgba(163, 217, 255, 0.45)';
    arrow = 'rgba(219, 240, 255, 0.72)';
  }

  px(ctx, dx, dy, TILE_PX, TILE_PX, tint);
  // Subtle pixel corner ticks
  px(ctx, dx, dy, 2, 1, border);
  px(ctx, dx, dy, 1, 2, border);
  px(ctx, dx + TILE_PX - 2, dy, 2, 1, border);
  px(ctx, dx + TILE_PX - 1, dy, 1, 2, border);
  px(ctx, dx, dy + TILE_PX - 1, 2, 1, border);
  px(ctx, dx, dy + TILE_PX - 2, 1, 2, border);
  px(ctx, dx + TILE_PX - 2, dy + TILE_PX - 1, 2, 1, border);
  px(ctx, dx + TILE_PX - 1, dy + TILE_PX - 2, 1, 2, border);

  // Drifting pixel chevron
  drawRotated(ctx, dx, dy, angle, () => {
    const shift = Math.floor((time * 18) % 10);
    const y = (12 - shift + 16) % 12 + 2;
    px(ctx, 7, y, 2, 1, arrow);
    if (y + 1 < 15) {
      px(ctx, 6, y + 1, 1, 1, arrow);
      px(ctx, 9, y + 1, 1, 1, arrow);
    }
    if (y + 2 < 15) {
      px(ctx, 5, y + 2, 1, 1, arrow);
      px(ctx, 10, y + 2, 1, 1, arrow);
    }
  });
}

export function drawStar(ctx: CanvasRenderingContext2D, dx: number, dy: number, time: number) {
  const bob = Math.round(Math.sin(time * 4.5 + dx * 0.2) * 1.4);
  const y = dy + bob;
  // Soft warm pixel glow
  px(ctx, dx + 5, y + 4, 6, 8, 'rgba(255, 224, 102, 0.25)');
  px(ctx, dx + 3, y + 6, 10, 4, 'rgba(255, 224, 102, 0.25)');
  // Outline
  px(ctx, dx + 7, y + 1, 2, 3, '#6b3e08');
  px(ctx, dx + 3, y + 5, 10, 3, '#6b3e08');
  px(ctx, dx + 4, y + 8, 8, 3, '#6b3e08');
  px(ctx, dx + 4, y + 11, 3, 2, '#6b3e08');
  px(ctx, dx + 9, y + 11, 3, 2, '#6b3e08');
  // Gold fill
  px(ctx, dx + 7, y + 2, 2, 3, '#ffd94a');
  px(ctx, dx + 4, y + 6, 8, 2, '#ffbf2e');
  px(ctx, dx + 5, y + 8, 6, 2, '#ffaa1d');
  px(ctx, dx + 5, y + 10, 2, 2, '#e68617');
  px(ctx, dx + 9, y + 10, 2, 2, '#e68617');
  // White specular sparkle
  px(ctx, dx + 7, y + 3, 1, 2, '#ffffff');
  px(ctx, dx + 6, y + 5, 2, 2, '#fff7cc');
}

export function drawCrystal(ctx: CanvasRenderingContext2D, dx: number, dy: number, time: number, ghost = false) {
  const bob = Math.round(Math.sin(time * 5 + dy * 0.25) * 1.5);
  const y = dy + bob;
  if (ghost) {
    // Respawning outline diamond
    px(ctx, dx + 7, y + 3, 2, 1, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 5, y + 5, 1, 1, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 10, y + 5, 1, 1, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 4, y + 7, 1, 2, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 11, y + 7, 1, 2, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 5, y + 10, 1, 1, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 10, y + 10, 1, 1, 'rgba(94, 234, 212, 0.5)');
    px(ctx, dx + 7, y + 12, 2, 1, 'rgba(94, 234, 212, 0.5)');
    return;
  }
  px(ctx, dx + 4, y + 4, 8, 8, 'rgba(56, 242, 224, 0.25)');
  // Diamond silhouette
  px(ctx, dx + 7, y + 2, 2, 12, '#0c4f57');
  px(ctx, dx + 5, y + 4, 6, 8, '#0c4f57');
  px(ctx, dx + 4, y + 6, 8, 4, '#0c4f57');
  // Fill
  px(ctx, dx + 7, y + 3, 2, 10, '#22d9cc');
  px(ctx, dx + 6, y + 5, 4, 6, '#22d9cc');
  px(ctx, dx + 5, y + 7, 6, 2, '#52f5e6');
  // Highlights & facets
  px(ctx, dx + 6, y + 4, 2, 3, '#c7fff9');
  px(ctx, dx + 5, y + 7, 2, 1, '#ffffff');
  px(ctx, dx + 8, y + 8, 2, 3, '#109c9b');
}

export function drawCrate(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  size = 14,
  glowAccent = false
) {
  const x = Math.round(dx);
  const y = Math.round(dy);
  // Dark outer frame
  px(ctx, x, y, size, size, '#3b2416');
  // Main wood/copper body
  px(ctx, x + 1, y + 1, size - 2, size - 2, '#b8763e');
  px(ctx, x + 1, y + 1, size - 2, 2, '#e8ae72');
  px(ctx, x + 1, y + size - 2, size - 2, 1, '#7a4720');
  // Recessed inner panel
  px(ctx, x + 3, y + 3, size - 6, size - 6, '#6e4324');
  px(ctx, x + 4, y + 4, size - 8, size - 8, '#9c6234');
  // Diagonal cross brace
  for (let i = 0; i < size - 8; i++) {
    px(ctx, x + 4 + i, y + 4 + i, 1, 1, '#d99e62');
    px(ctx, x + size - 5 - i, y + 4 + i, 1, 1, '#c48349');
  }
  // Center gravity gem emblem
  const gemColor = glowAccent ? '#52fff0' : '#ffcf5c';
  px(ctx, x + Math.floor(size / 2) - 1, y + Math.floor(size / 2) - 1, 2, 2, gemColor);
  // Corner iron rivets
  px(ctx, x + 2, y + 2, 1, 1, '#dce3ed');
  px(ctx, x + size - 3, y + 2, 1, 1, '#dce3ed');
  px(ctx, x + 2, y + size - 3, 1, 1, '#98a6ba');
  px(ctx, x + size - 3, y + size - 3, 1, 1, '#98a6ba');
}

export function drawSwitch(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  channel: 'A' | 'B',
  facing: GravityDir,
  pressed: boolean
) {
  let angle = 0;
  // facing = direction the button sticks OUT toward (default up = floor switch)
  if (facing === 'down') angle = Math.PI;
  if (facing === 'left') angle = -Math.PI / 2;
  if (facing === 'right') angle = Math.PI / 2;

  const main = channel === 'A' ? '#ffae2b' : '#c06bff';
  const bright = channel === 'A' ? '#ffe899' : '#f0cfff';
  const dark = channel === 'A' ? '#8c4b00' : '#511c82';

  drawRotated(ctx, dx, dy, angle, () => {
    // Metal base
    px(ctx, 1, 13, 14, 3, '#283345');
    px(ctx, 2, 13, 12, 1, '#687891');
    // Plunger button
    const topY = pressed ? 11 : 8;
    const h = pressed ? 2 : 5;
    px(ctx, 3, topY, 10, h, dark);
    px(ctx, 4, topY + 1, 8, Math.max(1, h - 1), main);
    px(ctx, 4, topY, 8, 1, bright);
  });
}

export function drawGate(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  channel: 'A' | 'B',
  open: boolean
) {
  const main = channel === 'A' ? '#ffae2b' : '#c06bff';
  const bright = channel === 'A' ? '#fff0b8' : '#f5d9ff';
  const dark = channel === 'A' ? '#703d00' : '#401869';

  if (open) {
    // Dotted recessed frame so player clearly sees where the gate was
    px(ctx, dx + 1, dy + 1, 3, 2, 'rgba(255,255,255,0.22)');
    px(ctx, dx + 12, dy + 1, 3, 2, 'rgba(255,255,255,0.22)');
    px(ctx, dx + 1, dy + 13, 3, 2, 'rgba(255,255,255,0.22)');
    px(ctx, dx + 12, dy + 13, 3, 2, 'rgba(255,255,255,0.22)');
    px(ctx, dx + 6, dy + 6, 4, 4, channel === 'A' ? 'rgba(255,174,43,0.18)' : 'rgba(192,107,255,0.18)');
    return;
  }

  px(ctx, dx, dy, TILE_PX, TILE_PX, dark);
  px(ctx, dx + 1, dy + 1, TILE_PX - 2, TILE_PX - 2, '#1f283b');
  // Thick glowing bars
  px(ctx, dx + 2, dy + 2, 12, 3, main);
  px(ctx, dx + 2, dy + 2, 12, 1, bright);
  px(ctx, dx + 2, dy + 11, 12, 3, main);
  px(ctx, dx + 2, dy + 11, 12, 1, bright);
  // Vertical struts
  px(ctx, dx + 3, dy + 5, 2, 6, main);
  px(ctx, dx + 11, dy + 5, 2, 6, main);
  // Lock glyph (A = diamond, B = twin bars)
  if (channel === 'A') {
    px(ctx, dx + 7, dy + 6, 2, 4, bright);
    px(ctx, dx + 6, dy + 7, 4, 2, bright);
  } else {
    px(ctx, dx + 6, dy + 6, 1, 4, bright);
    px(ctx, dx + 9, dy + 6, 1, 4, bright);
  }
}

export function drawCheckpoint(ctx: CanvasRenderingContext2D, dx: number, dy: number, active: boolean, time: number) {
  // Post
  px(ctx, dx + 7, dy + 7, 2, 9, '#394559');
  px(ctx, dx + 6, dy + 14, 4, 2, '#242c3d');
  // Lantern frame
  px(ctx, dx + 4, dy + 2, 8, 7, '#222b3b');
  px(ctx, dx + 5, dy + 1, 6, 1, '#586985');
  if (active) {
    const flicker = Math.sin(time * 12) > 0 ? 1 : 0;
    px(ctx, dx + 3 - flicker, dy + 1 - flicker, 10 + flicker * 2, 9 + flicker * 2, 'rgba(255, 208, 92, 0.25)');
    px(ctx, dx + 5, dy + 3, 6, 5, '#ffae2b');
    px(ctx, dx + 6, dy + 4, 4, 3, '#fff09c');
    px(ctx, dx + 7, dy + 3, 2, 2, '#ffffff');
  } else {
    px(ctx, dx + 5, dy + 3, 6, 5, '#4b5a73');
    px(ctx, dx + 6, dy + 4, 2, 2, '#7888a3');
  }
}

export function drawPortal(ctx: CanvasRenderingContext2D, dx: number, dy: number, time: number) {
  // Soft prismatic aura
  const pulse = Math.sin(time * 5) * 1.5;
  ctx.fillStyle = 'rgba(82, 255, 224, 0.2)';
  ctx.fillRect(Math.floor(dx - 2 - pulse * 0.5), Math.floor(dy - 2 - pulse * 0.5), Math.floor(TILE_PX + 4 + pulse), Math.floor(TILE_PX + 4 + pulse));

  // Stone archway
  px(ctx, dx + 1, dy, 14, 16, '#222b3d');
  px(ctx, dx + 2, dy + 1, 12, 15, '#596a85');
  px(ctx, dx + 2, dy + 1, 12, 2, '#9eb0cc');
  // Swirling inner portal
  const frame = Math.floor(time * 8) % 4;
  px(ctx, dx + 3, dy + 3, 10, 12, '#1a2f6e');
  px(ctx, dx + 4, dy + 4, 8, 10, '#2bb3ff');
  px(ctx, dx + 5, dy + 5, 6, 8, frame % 2 === 0 ? '#57ffe4' : '#c084fc');
  px(ctx, dx + 6, dy + 6 + (frame === 1 || frame === 2 ? 1 : 0), 4, 4, '#ffffff');
  // Arch keystone gem
  px(ctx, dx + 7, dy + 1, 2, 2, '#ffe066');
}

export function drawSpawnMarker(ctx: CanvasRenderingContext2D, dx: number, dy: number, time: number) {
  px(ctx, dx + 2, dy + 14, 12, 2, 'rgba(52, 232, 210, 0.75)');
  drawGoat(ctx, dx + 8, dy + 8 + Math.round(Math.sin(time * 4) * 0.5), 'down', 1, 1, 1, true, 0, true);
}

// Alpine goat sprite; rotates around center so hooves align with gravity
export function drawGoat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  gravity: GravityDir,
  facing: 1 | -1,
  scaleX: number,
  scaleY: number,
  hasFlipCharge: boolean,
  walkPhase: number,
  isGrounded: boolean
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  let rot = 0;
  if (gravity === 'up') rot = Math.PI;
  if (gravity === 'left') rot = Math.PI / 2;
  if (gravity === 'right') rot = -Math.PI / 2;
  ctx.rotate(rot);

  ctx.scale(facing * scaleX, scaleY);

  const trot = isGrounded ? Math.round(Math.sin(walkPhase) * 1.6) : 1;
  const scarfMain = hasFlipCharge ? '#18e0cf' : '#64748b';
  const scarfBright = hasFlipCharge ? '#b8fff9' : '#94a3b8';
  const scarfDark = hasFlipCharge ? '#0a7a80' : '#334155';
  const wave = Math.round(Math.sin(walkPhase * 0.9 + (isGrounded ? 0 : 1.8)) * 1.2);
  const outline = '#1b2233';

  // Scarf tail
  px(ctx, -11, -3 + wave, 5, 3, outline);
  px(ctx, -10, -2 + wave, 4, 2, scarfMain);
  px(ctx, -12, -1 + wave, 3, 2, scarfMain);
  px(ctx, -10, -2 + wave, 3, 1, scarfBright);

  // Tail
  px(ctx, -8, -1, 3, 3, outline);
  px(ctx, -7, 0, 2, 2, '#f8fafc');
  px(ctx, -7, 0, 1, 1, '#dbeafe');

  // Back legs
  px(ctx, -5 - trot, 2, 3, 5, outline);
  px(ctx, -4 - trot, 2, 2, 4, '#d9e3f0');
  px(ctx, -4 - trot, 5, 2, 2, '#5c3c24');

  // Front legs
  px(ctx, 2 + trot, 2, 3, 5, outline);
  px(ctx, 3 + trot, 2, 2, 4, '#ffffff');
  px(ctx, 3 + trot, 5, 2, 2, '#5c3c24');

  // Body
  px(ctx, -6, -3, 11, 6, outline);
  px(ctx, -5, -2, 9, 4, '#f1f5f9');
  px(ctx, -5, -2, 9, 2, '#ffffff');
  px(ctx, -4, 1, 7, 1, '#cbd5e1');

  // Collar and bell
  px(ctx, 1, -3, 5, 4, outline);
  px(ctx, 2, -2, 4, 2, scarfMain);
  px(ctx, 2, -2, 4, 1, scarfBright);
  px(ctx, 3, 0, 2, 1, scarfDark);
  px(ctx, 4, 1, 3, 3, outline);
  px(ctx, 5, 1, 2, 2, '#ffd447');
  px(ctx, 5, 1, 1, 1, '#fff8c2');

  // Horns
  px(ctx, 0, -10, 3, 4, outline);
  px(ctx, -2, -10, 3, 2, outline);
  px(ctx, 0, -9, 2, 2, '#c98826');
  px(ctx, -1, -9, 2, 1, '#f5c451');
  px(ctx, 2, -11, 4, 4, outline);
  px(ctx, -1, -11, 4, 3, outline);
  px(ctx, -3, -9, 3, 2, outline);
  px(ctx, 2, -10, 3, 2, '#ffd254');
  px(ctx, 0, -10, 3, 1, '#ffea94');
  px(ctx, 1, -9, 1, 1, '#9c6216');
  px(ctx, -2, -8, 2, 1, '#c98826');

  // Head and snout
  px(ctx, 1, -7, 8, 6, outline);
  px(ctx, 2, -6, 6, 4, '#ffffff');
  px(ctx, 2, -3, 6, 1, '#e2e8f0');
  px(ctx, 7, -4, 2, 2, '#f29eb0');
  px(ctx, 8, -4, 1, 1, '#ffc4d1');
  px(ctx, 6, -2, 2, 2, outline);
  px(ctx, 6, -2, 1, 2, '#ffffff');

  // Ear
  px(ctx, -1, -6, 3, 3, outline);
  px(ctx, 0, -5, 2, 1, '#f8fafc');
  px(ctx, 0, -4, 1, 1, '#f29eb0');

  // Eye
  px(ctx, 4, -5, 2, 2, '#111827');
  px(ctx, 4, -5, 1, 1, hasFlipCharge ? '#9efcff' : '#f8fafc');

  // Flip charge spark
  if (hasFlipCharge && Math.sin(walkPhase * 1.4) > 0.2) {
    px(ctx, 5, -12, 2, 2, '#72fff2');
    px(ctx, 5, -12, 1, 1, '#ffffff');
  }

  ctx.restore();
}

export function drawTileForEditor(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  dx: number,
  dy: number,
  tx: number,
  ty: number,
  biomeId: BiomeId,
  time = 0,
  neighbors = { top: false, bot: false, left: false, right: false }
) {
  const biome = BIOMES[biomeId];
  switch (tile) {
    case TileType.Empty:
      return;
    case TileType.Solid:
      drawSolidTile(ctx, dx, dy, tx, ty, biome, neighbors);
      return;
    case TileType.AccentBlock:
      drawAccentBlock(ctx, dx, dy, biome);
      return;
    case TileType.Platform:
      drawOneWayPlatform(ctx, dx, dy, biome);
      return;
    case TileType.Crumble:
      drawCrumbleTile(ctx, dx, dy);
      return;
    case TileType.SpikeUp:
    case TileType.SpikeDown:
    case TileType.SpikeLeft:
    case TileType.SpikeRight:
      drawSpike(ctx, dx, dy, tile);
      return;
    case TileType.Spawn:
      drawSpawnMarker(ctx, dx, dy, time);
      return;
    case TileType.Portal:
      drawPortal(ctx, dx, dy, time);
      return;
    case TileType.Star:
      drawStar(ctx, dx, dy, time);
      return;
    case TileType.Crystal:
      drawCrystal(ctx, dx, dy, time, false);
      return;
    case TileType.SpringUp:
    case TileType.SpringDown:
    case TileType.SpringLeft:
    case TileType.SpringRight:
      drawSpring(ctx, dx, dy, tile, 0);
      return;
    case TileType.PadUp:
    case TileType.PadDown:
    case TileType.PadLeft:
    case TileType.PadRight:
      drawGravityPad(ctx, dx, dy, tile, time);
      return;
    case TileType.ZoneUp:
    case TileType.ZoneDown:
    case TileType.ZoneLeft:
    case TileType.ZoneRight:
      drawGravityZone(ctx, dx, dy, tile, time);
      return;
    case TileType.Crate:
      drawCrate(ctx, dx + 1, dy + 1, 14, true);
      return;
    case TileType.SwitchA:
      drawSwitch(ctx, dx, dy, 'A', 'up', false);
      return;
    case TileType.SwitchAUp:
      drawSwitch(ctx, dx, dy, 'A', 'down', false);
      return;
    case TileType.SwitchALeft:
      drawSwitch(ctx, dx, dy, 'A', 'right', false);
      return;
    case TileType.SwitchARight:
      drawSwitch(ctx, dx, dy, 'A', 'left', false);
      return;
    case TileType.SwitchB:
      drawSwitch(ctx, dx, dy, 'B', 'up', false);
      return;
    case TileType.SwitchBUp:
      drawSwitch(ctx, dx, dy, 'B', 'down', false);
      return;
    case TileType.SwitchBLeft:
      drawSwitch(ctx, dx, dy, 'B', 'right', false);
      return;
    case TileType.SwitchBRight:
      drawSwitch(ctx, dx, dy, 'B', 'left', false);
      return;
    case TileType.GateA:
      drawGate(ctx, dx, dy, 'A', false);
      return;
    case TileType.GateB:
      drawGate(ctx, dx, dy, 'B', false);
      return;
    case TileType.Checkpoint:
      drawCheckpoint(ctx, dx, dy, true, time);
      return;
  }
}

const previewCache = new Map<string, string>();

export function getTilePreviewDataUrl(tile: TileType, biomeId: BiomeId): string {
  const key = `${tile}_${biomeId}`;
  const cached = previewCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = TILE_PX;
  canvas.height = TILE_PX;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawTileForEditor(ctx, tile, 0, 0, 1, 1, biomeId, 0, {
      top: false,
      bot: false,
      left: false,
      right: false,
    });
  }
  const url = canvas.toDataURL();
  previewCache.set(key, url);
  return url;
}
