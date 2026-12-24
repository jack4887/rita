import {
  BIOMES,
  GravityDir,
  gravityVector,
  HudSnapshot,
  LevelData,
  oppositeGravity,
  rotateGravityCCW,
  rotateGravityCW,
  TILE_PX,
  TileType,
} from '../types';
import { sound } from './audio';
import {
  drawAccentBlock,
  drawCheckpoint,
  drawCrate,
  drawCrumbleTile,
  drawCrystal,
  drawGate,
  drawGravityPad,
  drawGravityZone,
  drawOneWayPlatform,
  drawGoat,
  drawPortal,
  drawSolidTile,
  drawSpike,
  drawSpring,
  drawStar,
  drawSwitch,
} from './sprites';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  grav: number;
}

interface Afterimage {
  x: number;
  y: number;
  gravity: GravityDir;
  facing: 1 | -1;
  alpha: number;
  color: string;
}

interface CrateEntity {
  x: number; // center in tile units
  y: number;
  vx: number;
  vy: number;
  half: number;
  wasGrounded: boolean;
}

interface CrumbleState {
  idx: number;
  phase: 'solid' | 'shaking' | 'gone';
  timer: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onWin: (data: { timeMs: number; stars: number; totalStars: number; deaths: number; flipsUsed: number }) => void;
  onPauseRequest: () => void;
}

const BASE_GRAVITY = 36; // tiles/s^2
const MOVE_SPEED = 7.8; // tiles/s
const JUMP_SPEED = 16.4; // tiles/s (~3.74 tiles at 1x G)
const SPRING_SPEED = 20.5; // tiles/s
const TERMINAL_SPEED = 21.0;
const PLAYER_HALF = 0.34; // symmetric so 4-way rotation doesn't snag
const CRATE_HALF = 0.43;

export class GravbitEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private level: LevelData;
  private rafId: number | null = null;
  private lastTs = 0;
  private worldTime = 0;
  private paused = false;
  private isDiorama = false;
  private won = false;

  // Player state (in tile units, center)
  private px = 2;
  private py = 2;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private gravity: GravityDir = 'down';
  private zoneOverride: GravityDir | null = null;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private flipBuffer = 0;
  private padCooldown = 0;
  private flipsLeft = 1;
  private scaleX = 1;
  private scaleY = 1;
  private walkPhase = 0;
  private deadTimer = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private rippleTimer = 0;
  private rippleX = 0;
  private rippleY = 0;
  private rippleColor = '#52fff0';

  // Checkpoint / respawn
  private spawnX = 2;
  private spawnY = 2;
  private spawnGravity: GravityDir = 'down';
  private activeCheckpointIdx = -1;

  // Level dynamic state
  private crates: CrateEntity[] = [];
  private collectedStars = new Set<number>();
  private totalStars = 0;
  private crystalCooldowns = new Map<number, number>();
  private crumbles = new Map<number, CrumbleState>();
  private springBounces = new Map<number, number>();
  private gateAOpen = false;
  private gateBOpen = false;
  private runTimeMs = 0;
  private deaths = 0;
  private flipsUsed = 0;

  // Visuals
  private particles: Particle[] = [];
  private afterimages: Afterimage[] = [];
  private ambientDots: Array<{ x: number; y: number; r: number; s: number; p: number }> = [];
  private lastHudPush = 0;

  // Input state
  private keysHeld = new Set<string>();
  private touchMove: { left: boolean; right: boolean; up: boolean; down: boolean } = {
    left: false,
    right: false,
    up: false,
    down: false,
  };

  // Diorama AI timer
  private dioramaTimer = 0;
  private dioramaDir: 1 | -1 = 1;
  private bgImages = new Map<string, HTMLImageElement>();

  constructor(canvas: HTMLCanvasElement, initialLevel: LevelData, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.level = initialLevel;

    this.preloadBackgrounds();
    this.initBackdropProps();
    this.loadLevel(initialLevel, false);
    this.attachEvents();
  }

  private preloadBackgrounds() {
    Object.values(BIOMES).forEach((b) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = b.bgImage;
      this.bgImages.set(b.id, img);
    });
  }

  private initBackdropProps() {
    this.ambientDots = [];
    for (let i = 0; i < 28; i++) {
      this.ambientDots.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() > 0.65 ? 3 : 2,
        s: 0.015 + Math.random() * 0.035,
        p: Math.random() * Math.PI * 2,
      });
    }
  }

  public loadLevel(level: LevelData, dioramaMode = false) {
    this.level = level;
    this.isDiorama = dioramaMode;
    this.won = false;
    this.paused = false;
    this.deadTimer = 0;
    this.hitstopTimer = 0;
    this.runTimeMs = 0;
    this.deaths = 0;
    this.flipsUsed = 0;
    this.activeCheckpointIdx = -1;
    this.particles = [];
    this.afterimages = [];
    this.collectedStars.clear();
    this.crystalCooldowns.clear();
    this.crumbles.clear();
    this.springBounces.clear();
    this.crates = [];
    this.totalStars = 0;
    this.gateAOpen = false;
    this.gateBOpen = false;
    this.spawnGravity = level.settings.baseGravity;
    this.spawnX = 2.5;
    this.spawnY = 2.5;

    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const idx = y * level.cols + x;
        const t = level.tiles[idx];
        if (t === TileType.Spawn) {
          this.spawnX = x + 0.5;
          this.spawnY = y + 0.5;
        } else if (t === TileType.Star) {
          this.totalStars++;
        } else if (t === TileType.Crate) {
          this.crates.push({ x: x + 0.5, y: y + 0.5, vx: 0, vy: 0, half: CRATE_HALF, wasGrounded: true });
        } else if (t === TileType.Crumble) {
          this.crumbles.set(idx, { idx, phase: 'solid', timer: 0 });
        }
      }
    }

    this.respawnPlayer(false);
    this.pushHud(true);
  }

  private respawnPlayer(countDeath = true) {
    if (countDeath) {
      this.deaths++;
    }
    this.px = this.spawnX;
    this.py = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.gravity = this.spawnGravity;
    this.zoneOverride = null;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.flipBuffer = 0;
    this.padCooldown = 0;
    this.flipsLeft = this.maxFlips();
    this.scaleX = 0.7;
    this.scaleY = 1.3;
    this.deadTimer = 0;

    // Reset crystals and crumble blocks so player can never softlock
    this.crystalCooldowns.clear();
    this.crumbles.forEach((c) => {
      c.phase = 'solid';
      c.timer = 0;
    });

    // When restarting fully (not checkpoint death), reset crates
    if (!countDeath) {
      this.resetCrates();
    } else if (this.activeCheckpointIdx < 0) {
      this.resetCrates();
    }
  }

  private resetCrates() {
    this.crates = [];
    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        if (this.level.tiles[y * this.level.cols + x] === TileType.Crate) {
          this.crates.push({ x: x + 0.5, y: y + 0.5, vx: 0, vy: 0, half: CRATE_HALF, wasGrounded: true });
        }
      }
    }
  }

  public restartLevel() {
    this.activeCheckpointIdx = -1;
    // Restore original spawn
    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        if (this.level.tiles[y * this.level.cols + x] === TileType.Spawn) {
          this.spawnX = x + 0.5;
          this.spawnY = y + 0.5;
        }
      }
    }
    this.spawnGravity = this.level.settings.baseGravity;
    this.collectedStars.clear();
    this.runTimeMs = 0;
    this.won = false;
    this.paused = false;
    this.flipsUsed = 0;
    this.respawnPlayer(false);
    this.burst(this.px, this.py, '#ffcf5c', 12, 5);
    this.pushHud(true);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.keysHeld.clear();
      this.clearTouch();
    }
  }

  public start() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachEvents();
  }

  // Mobile touch helpers
  public setTouchDir(dir: 'left' | 'right' | 'up' | 'down', active: boolean) {
    this.touchMove[dir] = active;
  }

  public triggerJump() {
    sound.unlock();
    this.jumpBuffer = 0.13;
  }

  public triggerFlip(mode: 'invert' | 'cw' | 'ccw' = 'invert') {
    sound.unlock();
    if (this.paused || this.won || this.deadTimer > 0 || this.isDiorama) return;
    if (mode === 'invert') {
      this.tryFlipGravity('invert');
    } else if (mode === 'cw') {
      this.tryFlipGravity('cw');
    } else {
      this.tryFlipGravity('ccw');
    }
  }

  private clearTouch() {
    this.touchMove.left = false;
    this.touchMove.right = false;
    this.touchMove.up = false;
    this.touchMove.down = false;
  }

  private maxFlips(): number {
    if (this.level.settings.flipMode === 'none') return 0;
    return this.level.settings.flipCharges;
  }

  private effectiveGravity(): GravityDir {
    return this.zoneOverride ?? this.gravity;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    sound.unlock();

    if (this.isDiorama) return;

    if (code === 'Escape' || code === 'KeyP') {
      if (!this.won) this.callbacks.onPauseRequest();
      return;
    }
    if (this.paused || this.won) return;

    if (code === 'KeyR' && !e.repeat) {
      this.restartLevel();
      return;
    }

    const wasHeld = this.keysHeld.has(code);
    this.keysHeld.add(code);

    if (!wasHeld) {
      const g = this.effectiveGravity();
      const verticalGrav = g === 'down' || g === 'up';
      if (code === 'Space' || (verticalGrav && (code === 'KeyW' || code === 'ArrowUp'))) {
        this.jumpBuffer = 0.13;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyF') {
        this.flipBuffer = 0.11;
        this.tryFlipGravity('invert');
      }
      if (code === 'KeyE' || code === 'KeyX') {
        if (this.level.settings.flipMode === 'rotate4') {
          this.tryFlipGravity('cw');
        } else {
          this.flipBuffer = 0.11;
          this.tryFlipGravity('invert');
        }
      }
      if (code === 'KeyQ' || code === 'KeyZ') {
        if (this.level.settings.flipMode === 'rotate4') {
          this.tryFlipGravity('ccw');
        } else {
          this.flipBuffer = 0.11;
          this.tryFlipGravity('invert');
        }
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
    // Variable jump height cut
    if (
      e.code === 'Space' ||
      e.code === 'KeyW' ||
      e.code === 'ArrowUp'
    ) {
      const g = gravityVector(this.effectiveGravity());
      const vAlongG = this.vx * g.x + this.vy * g.y;
      if (vAlongG < -9) {
        if (g.x !== 0) this.vx *= 0.8;
        if (g.y !== 0) this.vy *= 0.8;
      }
    }
  };

  private onBlur = () => {
    this.keysHeld.clear();
    this.clearTouch();
  };

  private attachEvents() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private detachEvents() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  private tryFlipGravity(kind: 'invert' | 'cw' | 'ccw'): boolean {
    const mode = this.level.settings.flipMode;
    if (mode === 'none') return false;
    if (this.flipsLeft <= 0 && this.level.settings.flipCharges < 99) return false;

    const current = this.gravity;
    let next: GravityDir = oppositeGravity(current);
    if (mode === 'rotate4') {
      if (kind === 'cw') next = rotateGravityCW(current);
      if (kind === 'ccw') next = rotateGravityCCW(current);
    }
    if (next === current) return false;

    this.gravity = next;
    if (this.level.settings.flipCharges < 99) {
      this.flipsLeft = Math.max(0, this.flipsLeft - 1);
    }
    this.flipsUsed++;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.flipBuffer = 0;

    const gv = gravityVector(next);
    if (gv.x !== 0) this.vx = gv.x * 3.2;
    if (gv.y !== 0) this.vy = gv.y * 3.2;

    this.scaleX = 0.68;
    this.scaleY = 1.38;
    this.rippleTimer = 0.34;
    this.rippleX = this.px;
    this.rippleY = this.py;
    this.rippleColor = next === 'up' ? '#3ef2e3' : next === 'down' ? '#ffad42' : '#c084fc';
    this.addShake(0.09, 2.2);
    this.spawnAfterimage('#52fff0');
    this.burst(this.px, this.py, this.rippleColor, 10, 4.5);
    sound.playFlip(next === 'up' || next === 'left');
    this.pushHud(true);
    return true;
  }

  private addShake(duration: number, magnitude: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMag = Math.max(this.shakeMag, magnitude);
  }

  private spawnAfterimage(color: string) {
    this.afterimages.push({
      x: this.px,
      y: this.py,
      gravity: this.effectiveGravity(),
      facing: this.facing,
      alpha: 0.72,
      color,
    });
  }

  private burst(tx: number, ty: number, color: string, count: number, speed: number, grav = 0) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x: tx,
        y: ty,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: Math.random() > 0.45 ? 3 : 2,
        color,
        grav,
      });
    }
  }

  private tileAt(tx: number, ty: number): TileType {
    if (tx < 0 || ty < 0 || tx >= this.level.cols || ty >= this.level.rows) {
      return TileType.Solid;
    }
    return this.level.tiles[ty * this.level.cols + tx] as TileType;
  }

  private isSolidTile(tx: number, ty: number): boolean {
    const t = this.tileAt(tx, ty);
    if (t === TileType.Solid || t === TileType.AccentBlock) return true;
    if (t === TileType.GateA) return !this.gateAOpen;
    if (t === TileType.GateB) return !this.gateBOpen;
    if (t === TileType.Crumble) {
      const c = this.crumbles.get(ty * this.level.cols + tx);
      return !c || c.phase !== 'gone';
    }
    return false;
  }

  private isZoneTile(t: TileType): GravityDir | null {
    if (t === TileType.ZoneUp) return 'up';
    if (t === TileType.ZoneDown) return 'down';
    if (t === TileType.ZoneLeft) return 'left';
    if (t === TileType.ZoneRight) return 'right';
    return null;
  }

  private isPadTile(t: TileType): GravityDir | null {
    if (t === TileType.PadUp) return 'up';
    if (t === TileType.PadDown) return 'down';
    if (t === TileType.PadLeft) return 'left';
    if (t === TileType.PadRight) return 'right';
    return null;
  }

  private update(dt: number) {
    this.worldTime += dt;

    if (this.paused) return;

    // Update screen shake & ripple
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer > 0 ? this.shakeMag : 0;
      this.shakeX = (Math.random() * 2 - 1) * decay;
      this.shakeY = (Math.random() * 2 - 1) * decay;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
      this.shakeMag = 0;
    }
    if (this.rippleTimer > 0) {
      this.rippleTimer = Math.max(0, this.rippleTimer - dt);
    }

    // Update particles & afterimages
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.alpha -= dt * 3.8;
      if (a.alpha <= 0) this.afterimages.splice(i, 1);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.won) return;

    if (this.isDiorama) {
      this.updateDiorama(dt);
      return;
    }

    this.runTimeMs += dt * 1000;

    // Respawn delay after death
    if (this.deadTimer > 0) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) {
        this.respawnPlayer(true);
        this.burst(this.px, this.py, '#ff9f66', 10, 4);
      }
      this.pushHud(false);
      return;
    }

    // Timers
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.flipBuffer = Math.max(0, this.flipBuffer - dt);
    this.padCooldown = Math.max(0, this.padCooldown - dt);

    // Crystal cooldowns
    this.crystalCooldowns.forEach((t, idx) => {
      const next = t - dt;
      if (next <= 0) this.crystalCooldowns.delete(idx);
      else this.crystalCooldowns.set(idx, next);
    });

    // Spring bounce anim decay
    this.springBounces.forEach((v, idx) => {
      const next = v - dt * 5.5;
      if (next <= 0) this.springBounces.delete(idx);
      else this.springBounces.set(idx, next);
    });

    // Crumble tile updates
    this.crumbles.forEach((c) => {
      if (c.phase === 'shaking') {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.phase = 'gone';
          c.timer = 2.8;
          const cx = (c.idx % this.level.cols) + 0.5;
          const cy = Math.floor(c.idx / this.level.cols) + 0.5;
          this.burst(cx, cy, '#d4a36a', 8, 4.5, 10);
          sound.playCrumble();
        }
      } else if (c.phase === 'gone') {
        c.timer -= dt;
        if (c.timer <= 0) {
          // Don't respawn inside player or crate
          const cx = (c.idx % this.level.cols) + 0.5;
          const cy = Math.floor(c.idx / this.level.cols) + 0.5;
          const blocked =
            Math.abs(this.px - cx) < 0.8 && Math.abs(this.py - cy) < 0.8;
          if (!blocked) {
            c.phase = 'solid';
            this.burst(cx, cy, '#fce4b8', 5, 2.5);
          }
        }
      }
    });

    // Check gravity zone at player center
    const curZone = this.isZoneTile(this.tileAt(Math.floor(this.px), Math.floor(this.py)));
    this.zoneOverride = curZone;

    // Input direction relative to gravity
    const effG = this.effectiveGravity();
    const gv = gravityVector(effG);
    const verticalGrav = gv.y !== 0;

    let moveInput = 0;
    if (verticalGrav) {
      const left = this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA') || this.touchMove.left;
      const right = this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD') || this.touchMove.right;
      moveInput = (right ? 1 : 0) - (left ? 1 : 0);
      if (moveInput !== 0) this.facing = moveInput > 0 ? 1 : -1;
    } else {
      const up = this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW') || this.touchMove.up;
      const down = this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS') || this.touchMove.down;
      moveInput = (down ? 1 : 0) - (up ? 1 : 0);
      if (moveInput !== 0) {
        // Flip sprite visually relative to local rotated coordinate frame
        this.facing = gv.x > 0 ? (moveInput > 0 ? -1 : 1) : (moveInput > 0 ? 1 : -1);
      }
    }

    const accel = this.grounded ? 56 : 36;
    const decel = this.grounded ? 48 : 16;
    const gravStrength = BASE_GRAVITY * this.level.settings.gravityScale;

    if (verticalGrav) {
      const targetVx = moveInput * MOVE_SPEED;
      const rate = moveInput !== 0 ? accel : decel;
      this.vx = approach(this.vx, targetVx, rate * dt);
      this.vy = clamp(this.vy + gv.y * gravStrength * dt, -TERMINAL_SPEED, TERMINAL_SPEED);
    } else {
      const targetVy = moveInput * MOVE_SPEED;
      const rate = moveInput !== 0 ? accel : decel;
      this.vy = approach(this.vy, targetVy, rate * dt);
      this.vx = clamp(this.vx + gv.x * gravStrength * dt, -TERMINAL_SPEED, TERMINAL_SPEED);
    }

    // Jump buffering + coyote time
    if (this.jumpBuffer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      const jumpScale = Math.pow(Math.max(0.5, this.level.settings.gravityScale), 0.25);
      const jv = JUMP_SPEED * jumpScale;
      if (verticalGrav) {
        this.vy = -gv.y * jv;
      } else {
        this.vx = -gv.x * jv;
      }
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.scaleX = 0.76;
      this.scaleY = 1.28;
      this.burst(this.px + gv.x * PLAYER_HALF, this.py + gv.y * PLAYER_HALF, '#ffffff', 5, 2.5);
      sound.playJump();
    }

    // Move & collide player with small substeps
    const prevGrounded = this.grounded;
    const prevGravVel = this.vx * gv.x + this.vy * gv.y;
    this.grounded = false;
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vy) * dt) / 0.22));
    const subDt = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.movePlayerAxis('x', this.vx * subDt, effG, moveInput);
      this.movePlayerAxis('y', this.vy * subDt, effG, moveInput);
    }

    // Landing squash & sound
    if (this.grounded && !prevGrounded) {
      this.coyoteTimer = 0.11;
      this.flipsLeft = this.maxFlips();
      const impact = Math.min(1, Math.abs(prevGravVel) / 14);
      this.scaleX = 1 + impact * 0.28;
      this.scaleY = 1 - impact * 0.24;
      if (impact > 0.25) {
        this.burst(this.px + gv.x * PLAYER_HALF, this.py + gv.y * PLAYER_HALF, '#fff6df', 5, 2.8);
        sound.playLand(impact);
      }
      if (this.flipBuffer > 0) {
        this.tryFlipGravity('invert');
      }
    } else if (this.grounded) {
      this.coyoteTimer = 0.11;
      this.flipsLeft = this.maxFlips();
    }

    // Walk animation
    const tangentSpeed = verticalGrav ? Math.abs(this.vx) : Math.abs(this.vy);
    if (this.grounded && tangentSpeed > 0.6) {
      this.walkPhase += dt * (tangentSpeed * 2.2);
    } else {
      this.walkPhase += dt * 2;
    }

    // Squash-stretch spring recovery
    this.scaleX = approach(this.scaleX, 1, dt * 3.8);
    this.scaleY = approach(this.scaleY, 1, dt * 3.8);

    // Update crates
    this.updateCrates(dt, gravStrength);

    // Evaluate switches → gates
    this.updateSwitchesAndGates();

    // Check interactive tiles (stars, crystals, spikes, pads, springs, checkpoints, portal)
    this.checkTriggers();

    // Emit faint ambient motion afterimage when moving fast
    if (Math.hypot(this.vx, this.vy) > 14 && Math.random() < 0.35) {
      this.spawnAfterimage('#a5f3fc');
    }

    this.pushHud(false);
  }

  private updateDiorama(dt: number) {
    // Idle goat loop on the title screen
    this.dioramaTimer += dt;
    const gv = gravityVector(this.gravity);
    const gravStrength = BASE_GRAVITY * 0.85;

    this.vx = this.dioramaDir * 3.1;
    this.facing = this.dioramaDir;
    this.vy = clamp(this.vy + gv.y * gravStrength * dt, -TERMINAL_SPEED, TERMINAL_SPEED);

    const prevGrounded = this.grounded;
    this.grounded = false;
    this.movePlayerAxis('x', this.vx * dt, this.gravity, this.dioramaDir);
    this.movePlayerAxis('y', this.vy * dt, this.gravity, this.dioramaDir);

    if (this.px < 2.2) this.dioramaDir = 1;
    if (this.px > 18.5) this.dioramaDir = -1;

    if (this.grounded && Math.sin(this.worldTime * 1.4) > 0.96) {
      this.vy = -12.5 * gv.y;
      this.scaleX = 0.8;
      this.scaleY = 1.25;
      this.burst(this.px, this.py + PLAYER_HALF, '#ffffff', 4, 2);
    }
    if (this.grounded && !prevGrounded) {
      this.scaleX = 1.25;
      this.scaleY = 0.8;
    }
    if (this.dioramaTimer > 4.2 && this.grounded && this.px > 6 && this.px < 16) {
      this.dioramaTimer = 0;
      this.gravity = oppositeGravity(this.gravity);
      this.vy = gravityVector(this.gravity).y * 3;
      this.rippleTimer = 0.35;
      this.rippleX = this.px;
      this.rippleY = this.py;
      this.rippleColor = this.gravity === 'up' ? '#3ef2e3' : '#ffad42';
      this.burst(this.px, this.py, this.rippleColor, 9, 3.8);
    }
    if (this.py < 0.8) {
      this.gravity = 'down';
      this.py = 1;
      this.vy = 2;
    }
    if (this.py > this.level.rows - 1.5) {
      this.py = 6;
      this.vy = 0;
      this.gravity = 'down';
    }

    this.walkPhase += dt * 10;
    this.scaleX = approach(this.scaleX, 1, dt * 3.8);
    this.scaleY = approach(this.scaleY, 1, dt * 3.8);
  }

  private movePlayerAxis(axis: 'x' | 'y', delta: number, effG: GravityDir, _moveInput: number) {
    if (delta === 0) return;
    const gv = gravityVector(effG);
    const oldY = this.py;

    if (axis === 'x') this.px += delta;
    else this.py += delta;

    const minX = Math.floor(this.px - PLAYER_HALF + 0.001);
    const maxX = Math.floor(this.px + PLAYER_HALF - 0.001);
    const minY = Math.floor(this.py - PLAYER_HALF + 0.001);
    const maxY = Math.floor(this.py + PLAYER_HALF - 0.001);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const t = this.tileAt(tx, ty);
        const solid = this.isSolidTile(tx, ty);

        // One-way platform only blocks moving in direction of gravity
        let oneWayBlock = false;
        if (t === TileType.Platform && effG === 'down' && axis === 'y' && delta > 0) {
          const prevBottom = oldY + PLAYER_HALF;
          if (prevBottom <= ty + 0.18) oneWayBlock = true;
        } else if (t === TileType.Platform && effG === 'up' && axis === 'y' && delta < 0) {
          const prevTop = oldY - PLAYER_HALF;
          if (prevTop >= ty + 1 - 0.18) oneWayBlock = true;
        }

        if (solid || oneWayBlock) {
          if (axis === 'x') {
            if (delta > 0) this.px = tx - PLAYER_HALF;
            else this.px = tx + 1 + PLAYER_HALF;
            this.vx = 0;
            if ((gv.x > 0 && delta > 0) || (gv.x < 0 && delta < 0)) {
              this.grounded = true;
              this.checkCrumbleTrigger(tx, ty);
            }
          } else {
            if (delta > 0) this.py = ty - PLAYER_HALF;
            else this.py = ty + 1 + PLAYER_HALF;
            this.vy = 0;
            if ((gv.y > 0 && delta > 0) || (gv.y < 0 && delta < 0)) {
              this.grounded = true;
              this.checkCrumbleTrigger(tx, ty);
            }
          }
          break;
        }
      }
    }

    // Crate collision & pushing
    for (const c of this.crates) {
      const dx = this.px - c.x;
      const dy = this.py - c.y;
      const overlapX = PLAYER_HALF + c.half - Math.abs(dx);
      const overlapY = PLAYER_HALF + c.half - Math.abs(dy);
      if (overlapX > 0 && overlapY > 0) {
        if (axis === 'x') {
          const pushSign = Math.sign(delta) || Math.sign(-dx) || 1;
          const pushingWithGrav = gv.x !== 0 && Math.sign(delta) === gv.x;
          if (!pushingWithGrav && gv.y !== 0) {
            // Try pushing crate horizontally
            const moved = this.tryPushCrate(c, 'x', pushSign * overlapX);
            if (!moved) {
              this.px = c.x - pushSign * (PLAYER_HALF + c.half);
              this.vx = 0;
            }
          } else {
            this.px = delta > 0 ? c.x - PLAYER_HALF - c.half : c.x + PLAYER_HALF + c.half;
            this.vx = 0;
            if (pushingWithGrav) this.grounded = true;
          }
        } else {
          const pushSign = Math.sign(delta) || Math.sign(-dy) || 1;
          const pushingWithGrav = gv.y !== 0 && Math.sign(delta) === gv.y;
          if (!pushingWithGrav && gv.x !== 0) {
            const moved = this.tryPushCrate(c, 'y', pushSign * overlapY);
            if (!moved) {
              this.py = c.y - pushSign * (PLAYER_HALF + c.half);
              this.vy = 0;
            }
          } else {
            this.py = delta > 0 ? c.y - PLAYER_HALF - c.half : c.y + PLAYER_HALF + c.half;
            this.vy = 0;
            if (pushingWithGrav) this.grounded = true;
          }
        }
      }
    }
    // Clamp to room bounds
    if (this.px < PLAYER_HALF) this.px = PLAYER_HALF;
    if (this.px > this.level.cols - PLAYER_HALF) this.px = this.level.cols - PLAYER_HALF;
    if (this.py < PLAYER_HALF) this.py = PLAYER_HALF;
    if (this.py > this.level.rows - PLAYER_HALF) this.py = this.level.rows - PLAYER_HALF;
  }

  private tryPushCrate(crate: CrateEntity, axis: 'x' | 'y', amount: number): boolean {
    const nx = axis === 'x' ? crate.x + amount : crate.x;
    const ny = axis === 'y' ? crate.y + amount : crate.y;
    const minX = Math.floor(nx - crate.half + 0.01);
    const maxX = Math.floor(nx + crate.half - 0.01);
    const minY = Math.floor(ny - crate.half + 0.01);
    const maxY = Math.floor(ny + crate.half - 0.01);
    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (this.isSolidTile(tx, ty)) return false;
      }
    }
    for (const other of this.crates) {
      if (other === crate) continue;
      if (Math.abs(nx - other.x) < crate.half + other.half - 0.01 && Math.abs(ny - other.y) < crate.half + other.half - 0.01) {
        return false;
      }
    }
    crate.x = nx;
    crate.y = ny;
    return true;
  }

  private checkCrumbleTrigger(tx: number, ty: number) {
    if (this.tileAt(tx, ty) === TileType.Crumble) {
      const idx = ty * this.level.cols + tx;
      const c = this.crumbles.get(idx);
      if (c && c.phase === 'solid') {
        c.phase = 'shaking';
        c.timer = 0.44;
      }
    }
  }

  private updateCrates(dt: number, gravStrength: number) {
    for (const c of this.crates) {
      const zone = this.isZoneTile(this.tileAt(Math.floor(c.x), Math.floor(c.y)));
      const crateG: GravityDir =
        zone ?? (this.level.settings.cratesFollowFlip ? this.gravity : this.level.settings.baseGravity);
      const gv = gravityVector(crateG);

      // Gravity acceleration & damping on non-gravity axis
      if (gv.y !== 0) {
        c.vx *= 0.8;
        c.vy = clamp(c.vy + gv.y * gravStrength * dt, -TERMINAL_SPEED, TERMINAL_SPEED);
      } else {
        c.vy *= 0.8;
        c.vx = clamp(c.vx + gv.x * gravStrength * dt, -TERMINAL_SPEED, TERMINAL_SPEED);
      }

      const prevVelG = c.vx * gv.x + c.vy * gv.y;
      let hitGround = false;

      // X move
      c.x += c.vx * dt;
      let minX = Math.floor(c.x - c.half + 0.01);
      let maxX = Math.floor(c.x + c.half - 0.01);
      let minY = Math.floor(c.y - c.half + 0.01);
      let maxY = Math.floor(c.y + c.half - 0.01);
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          if (this.isSolidTile(tx, ty)) {
            if (c.vx > 0) c.x = tx - c.half;
            else if (c.vx < 0) c.x = tx + 1 + c.half;
            if ((gv.x > 0 && c.vx > 0) || (gv.x < 0 && c.vx < 0)) hitGround = true;
            c.vx = 0;
          }
        }
      }

      // Y move
      c.y += c.vy * dt;
      minX = Math.floor(c.x - c.half + 0.01);
      maxX = Math.floor(c.x + c.half - 0.01);
      minY = Math.floor(c.y - c.half + 0.01);
      maxY = Math.floor(c.y + c.half - 0.01);
      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          const t = this.tileAt(tx, ty);
          const oneWay = t === TileType.Platform && crateG === 'down' && c.vy > 0 && c.y - c.vy * dt + c.half <= ty + 0.25;
          if (this.isSolidTile(tx, ty) || oneWay) {
            if (c.vy > 0) c.y = ty - c.half;
            else if (c.vy < 0) c.y = ty + 1 + c.half;
            if ((gv.y > 0 && c.vy > 0) || (gv.y < 0 && c.vy < 0)) hitGround = true;
            c.vy = 0;
          }
        }
      }

      // Crate ↔ Crate stacking
      for (const other of this.crates) {
        if (other === c) continue;
        const dx = c.x - other.x;
        const dy = c.y - other.y;
        const ox = c.half + other.half - Math.abs(dx);
        const oy = c.half + other.half - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            c.x += Math.sign(dx || 1) * ox * 0.5;
            c.vx = 0;
          } else {
            c.y += Math.sign(dy || 1) * oy * 0.5;
            c.vy = 0;
            hitGround = true;
          }
        }
      }

      // Landing thud
      if (hitGround && !c.wasGrounded && prevVelG > 5) {
        sound.playCrateThud();
        this.addShake(0.08, 2.0);
        this.burst(c.x + gv.x * c.half, c.y + gv.y * c.half, '#e8ae72', 6, 3);
      }
      c.wasGrounded = hitGround;
    }
  }

  private isPressedByAny(tx: number, ty: number): boolean {
    const cx = tx + 0.5;
    const cy = ty + 0.5;
    if (Math.abs(this.px - cx) < 0.72 && Math.abs(this.py - cy) < 0.72) return true;
    for (const c of this.crates) {
      if (Math.abs(c.x - cx) < 0.78 && Math.abs(c.y - cy) < 0.78) return true;
    }
    return false;
  }

  private updateSwitchesAndGates() {
    let aDown = false;
    let bDown = false;
    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        const t = this.level.tiles[y * this.level.cols + x];
        if (
          t === TileType.SwitchA ||
          t === TileType.SwitchAUp ||
          t === TileType.SwitchALeft ||
          t === TileType.SwitchARight
        ) {
          if (this.isPressedByAny(x, y)) aDown = true;
        } else if (
          t === TileType.SwitchB ||
          t === TileType.SwitchBUp ||
          t === TileType.SwitchBLeft ||
          t === TileType.SwitchBRight
        ) {
          if (this.isPressedByAny(x, y)) bDown = true;
        }
      }
    }
    if (aDown !== this.gateAOpen) {
      this.gateAOpen = aDown;
      sound.playSwitch(aDown);
      this.addShake(0.07, 1.5);
    }
    if (bDown !== this.gateBOpen) {
      this.gateBOpen = bDown;
      sound.playSwitch(bDown);
      this.addShake(0.07, 1.5);
    }
  }

  private checkTriggers() {
    const minX = Math.max(0, Math.floor(this.px - PLAYER_HALF));
    const maxX = Math.min(this.level.cols - 1, Math.floor(this.px + PLAYER_HALF));
    const minY = Math.max(0, Math.floor(this.py - PLAYER_HALF));
    const maxY = Math.min(this.level.rows - 1, Math.floor(this.py + PLAYER_HALF));

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const idx = ty * this.level.cols + tx;
        const t = this.level.tiles[idx] as TileType;

        // Spikes (inset hitbox)
        if (
          t === TileType.SpikeUp ||
          t === TileType.SpikeDown ||
          t === TileType.SpikeLeft ||
          t === TileType.SpikeRight
        ) {
          const sx0 = tx + (t === TileType.SpikeLeft ? 0.34 : 0.14);
          const sx1 = tx + (t === TileType.SpikeRight ? 0.66 : 0.86);
          const sy0 = ty + (t === TileType.SpikeUp ? 0.34 : 0.14);
          const sy1 = ty + (t === TileType.SpikeDown ? 0.66 : 0.86);
          if (
            this.px + PLAYER_HALF > sx0 &&
            this.px - PLAYER_HALF < sx1 &&
            this.py + PLAYER_HALF > sy0 &&
            this.py - PLAYER_HALF < sy1
          ) {
            this.killPlayer();
            return;
          }
        }

        // Stars
        if (t === TileType.Star && !this.collectedStars.has(idx)) {
          if (Math.hypot(this.px - (tx + 0.5), this.py - (ty + 0.5)) < 0.72) {
            this.collectedStars.add(idx);
            this.burst(tx + 0.5, ty + 0.5, '#ffe066', 14, 5.5);
            sound.playStar();
            this.pushHud(true);
          }
        }

        // Gravity Crystal
        if (t === TileType.Crystal && !this.crystalCooldowns.has(idx)) {
          if (Math.hypot(this.px - (tx + 0.5), this.py - (ty + 0.5)) < 0.72) {
            this.crystalCooldowns.set(idx, 2.4);
            this.flipsLeft = Math.max(1, this.maxFlips());
            this.burst(tx + 0.5, ty + 0.5, '#52fff0', 12, 5);
            sound.playCrystal();
            this.pushHud(true);
          }
        }

        // Spring Pads
        if (
          t === TileType.SpringUp ||
          t === TileType.SpringDown ||
          t === TileType.SpringLeft ||
          t === TileType.SpringRight
        ) {
          const bx = tx + 0.5;
          const by = ty + 0.5;
          if (Math.abs(this.px - bx) < 0.68 && Math.abs(this.py - by) < 0.68) {
            if (!this.springBounces.has(idx) || (this.springBounces.get(idx) ?? 0) < 0.35) {
              if (t === TileType.SpringUp) this.vy = -SPRING_SPEED;
              if (t === TileType.SpringDown) this.vy = SPRING_SPEED;
              if (t === TileType.SpringLeft) this.vx = -SPRING_SPEED;
              if (t === TileType.SpringRight) this.vx = SPRING_SPEED;
              this.springBounces.set(idx, 1.0);
              this.grounded = false;
              this.flipsLeft = this.maxFlips();
              this.scaleX = 0.7;
              this.scaleY = 1.4;
              this.burst(bx, by, '#a3ffb5', 10, 4.5);
              sound.playSpring();
              this.addShake(0.08, 1.8);
            }
          }
        }

        // Directional Gravity Pads
        const padDir = this.isPadTile(t);
        if (padDir && this.padCooldown <= 0) {
          if (Math.hypot(this.px - (tx + 0.5), this.py - (ty + 0.5)) < 0.66) {
            if (this.gravity !== padDir) {
              this.gravity = padDir;
              this.padCooldown = 0.25;
              const gv = gravityVector(padDir);
              this.vx = gv.x !== 0 ? gv.x * 4 : this.vx * 0.5;
              this.vy = gv.y !== 0 ? gv.y * 4 : this.vy * 0.5;
              this.flipsLeft = this.maxFlips();
              this.rippleTimer = 0.3;
              this.rippleX = tx + 0.5;
              this.rippleY = ty + 0.5;
              this.rippleColor = '#52fff0';
              this.burst(tx + 0.5, ty + 0.5, '#ffe899', 10, 4.5);
              sound.playPad();
              this.pushHud(true);
            }
          }
        }

        // Checkpoint
        if (t === TileType.Checkpoint && this.activeCheckpointIdx !== idx) {
          if (Math.hypot(this.px - (tx + 0.5), this.py - (ty + 0.5)) < 0.72) {
            this.activeCheckpointIdx = idx;
            this.spawnX = tx + 0.5;
            this.spawnY = ty + 0.5;
            this.spawnGravity = this.effectiveGravity();
            this.burst(tx + 0.5, ty + 0.4, '#ffd05c', 14, 4.5);
            sound.playCheckpoint();
          }
        }

        // Exit Portal
        if (t === TileType.Portal) {
          if (Math.hypot(this.px - (tx + 0.5), this.py - (ty + 0.5)) < 0.68) {
            this.won = true;
            this.burst(tx + 0.5, ty + 0.5, '#52fff0', 22, 6.5);
            this.burst(tx + 0.5, ty + 0.5, '#ffe066', 16, 5.2);
            sound.playVictory();
            this.callbacks.onWin({
              timeMs: Math.round(this.runTimeMs),
              stars: this.collectedStars.size,
              totalStars: this.totalStars,
              deaths: this.deaths,
              flipsUsed: this.flipsUsed,
            });
            return;
          }
        }
      }
    }
  }

  private killPlayer() {
    this.deadTimer = 0.42;
    this.hitstopTimer = 0.055;
    this.addShake(0.22, 5.0);
    this.burst(this.px, this.py, '#ff6e7f', 16, 6.5, 8);
    this.burst(this.px, this.py, '#ffd6de', 8, 4.5, 4);
    sound.playDeath();
  }

  private pushHud(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 80) return;
    this.lastHudPush = now;
    this.callbacks.onHudUpdate({
      gravity: this.effectiveGravity(),
      zoneOverride: this.zoneOverride,
      flipsLeft: this.flipsLeft,
      maxFlips: this.maxFlips(),
      flipMode: this.level.settings.flipMode,
      starsCollected: this.collectedStars.size,
      starsTotal: this.totalStars,
      timeMs: Math.round(this.runTimeMs),
      deaths: this.deaths,
      gateAOpen: this.gateAOpen,
      gateBOpen: this.gateBOpen,
    });
  }

  private render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }

    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const biome = BIOMES[this.level.biome];

    // World backdrop with slow drift
    const bgImg = this.bgImages.get(biome.id);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = true;
      const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
      const vpAspect = w / h;
      const zoom = 1.05; // slight bleed for gentle drift
      let drawBgW: number;
      let drawBgH: number;
      if (vpAspect > imgAspect) {
        drawBgW = w * zoom;
        drawBgH = drawBgW / imgAspect;
      } else {
        drawBgH = h * zoom;
        drawBgW = drawBgH * imgAspect;
      }
      const driftX = Math.sin(this.worldTime * 0.16) * (drawBgW - w) * 0.35;
      const driftY = Math.cos(this.worldTime * 0.11) * (drawBgH - h) * 0.25;
      const bx = (w - drawBgW) / 2 + driftX;
      const by = (h - drawBgH) / 2 + driftY;
      ctx.drawImage(bgImg, bx, by, drawBgW, drawBgH);

      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      if (this.isDiorama) {
        scrim.addColorStop(0, 'rgba(8, 22, 42, 0.22)');
        scrim.addColorStop(0.55, 'rgba(8, 22, 42, 0.08)');
        scrim.addColorStop(1, 'rgba(8, 22, 42, 0.32)');
      } else {
        scrim.addColorStop(0, 'rgba(7, 19, 36, 0.36)');
        scrim.addColorStop(0.5, 'rgba(7, 19, 36, 0.24)');
        scrim.addColorStop(1, 'rgba(7, 19, 36, 0.42)');
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
    } else {
      // Fallback gradient while image loads
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, biome.skyTop);
      skyGrad.addColorStop(0.58, biome.skyMid);
      skyGrad.addColorStop(1, biome.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);
      this.drawMountainLayer(ctx, w, h, h * 0.72, 64, 0.009, 0.3, biome.hillFar);
      this.drawMountainLayer(ctx, w, h, h * 0.82, 46, 0.013, 2.1, biome.hillMid);
    }

    // Ambient weather particles
    ctx.fillStyle = biome.ambientParticle;
    for (const dot of this.ambientDots) {
      const style = biome.ambientStyle;
      const falling = style === 'snow' || style === 'petals';
      const dx =
        ((dot.x + this.worldTime * dot.s * (style === 'petals' ? 0.9 : 0.45) + Math.sin(this.worldTime * 1.4 + dot.p) * 0.03 + 10) % 1) *
        w;
      const dy =
        ((dot.y + (falling ? 1 : -1) * this.worldTime * dot.s * (style === 'snow' ? 1.5 : 1.0) + 10) % 1) * h;
      ctx.globalAlpha = 0.42 + 0.38 * Math.sin(this.worldTime * 2.5 + dot.p);
      if (style === 'petals') {
        ctx.fillRect(Math.floor(dx), Math.floor(dy), dot.r + 2, dot.r);
      } else {
        ctx.fillRect(Math.floor(dx), Math.floor(dy), dot.r, dot.r);
      }
    }
    ctx.globalAlpha = 1;

    // Fit level grid inside HUD / touch-control safe bounds
    const worldW = this.level.cols * TILE_PX;
    const worldH = this.level.rows * TILE_PX;
    const isNarrowMobile = w < 768;
    const topMargin = this.isDiorama ? 0 : isNarrowMobile ? 68 : 70;
    const botMargin = this.isDiorama ? 0 : isNarrowMobile ? 176 : 44;
    const sideMargin = this.isDiorama ? 0 : isNarrowMobile ? 10 : 24;

    let scale: number;
    if (this.isDiorama) {
      scale = Math.max(w / worldW, (h * 0.72) / worldH);
    } else {
      scale = Math.max(0.85, Math.min((w - sideMargin * 2) / worldW, (h - topMargin - botMargin) / worldH));
    }

    const drawW = worldW * scale;
    const drawH = worldH * scale;
    const offsetX = Math.floor((w - drawW) / 2 + this.shakeX * scale * 0.7);
    const offsetY = this.isDiorama
      ? Math.floor(h - drawH + scale * 10)
      : Math.floor(topMargin + (h - topMargin - botMargin - drawH) / 2 + this.shakeY * scale * 0.7);

    // Room border frame
    if (!this.isDiorama) {
      ctx.fillStyle = 'rgba(7, 19, 36, 0.42)';
      ctx.fillRect(offsetX - 6, offsetY - 6, drawW + 12, drawH + 12);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(offsetX - 3, offsetY - 3, drawW + 6, drawH + 6);
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = false;

    // Gravity zones (under tiles)
    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        const t = this.level.tiles[y * this.level.cols + x] as TileType;
        if (t >= TileType.ZoneUp && t <= TileType.ZoneRight) {
          drawGravityZone(ctx, x * TILE_PX, y * TILE_PX, t, this.worldTime);
        }
      }
    }

    // Tiles & entities
    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        const idx = y * this.level.cols + x;
        const t = this.level.tiles[idx] as TileType;
        const dx = x * TILE_PX;
        const dy = y * TILE_PX;

        if (t === TileType.Solid) {
          drawSolidTile(ctx, dx, dy, x, y, biome, {
            top: y > 0 && this.level.tiles[(y - 1) * this.level.cols + x] === TileType.Solid,
            bot: y < this.level.rows - 1 && this.level.tiles[(y + 1) * this.level.cols + x] === TileType.Solid,
            left: x > 0 && this.level.tiles[y * this.level.cols + (x - 1)] === TileType.Solid,
            right: x < this.level.cols - 1 && this.level.tiles[y * this.level.cols + (x + 1)] === TileType.Solid,
          });
        } else if (t === TileType.AccentBlock) {
          drawAccentBlock(ctx, dx, dy, biome);
        } else if (t === TileType.Platform) {
          drawOneWayPlatform(ctx, dx, dy, biome);
        } else if (t === TileType.Crumble) {
          const c = this.crumbles.get(idx);
          if (!c || c.phase !== 'gone') {
            const sx = c?.phase === 'shaking' ? Math.round(Math.sin(this.worldTime * 60) * 1.2) : 0;
            const sy = c?.phase === 'shaking' ? Math.round(Math.cos(this.worldTime * 55) * 1) : 0;
            drawCrumbleTile(ctx, dx, dy, sx, sy);
          } else {
            // Subtle ghost outline while regenerating
            ctx.fillStyle = 'rgba(212, 163, 106, 0.18)';
            ctx.fillRect(dx + 2, dy + 2, TILE_PX - 4, TILE_PX - 4);
          }
        } else if (t >= TileType.SpikeUp && t <= TileType.SpikeRight) {
          drawSpike(ctx, dx, dy, t);
        } else if (t >= TileType.SpringUp && t <= TileType.SpringRight) {
          drawSpring(ctx, dx, dy, t, this.springBounces.get(idx) ?? 0);
        } else if (t >= TileType.PadUp && t <= TileType.PadRight) {
          drawGravityPad(ctx, dx, dy, t, this.worldTime);
        } else if (t === TileType.Star && !this.collectedStars.has(idx)) {
          drawStar(ctx, dx, dy, this.worldTime);
        } else if (t === TileType.Crystal) {
          drawCrystal(ctx, dx, dy, this.worldTime, this.crystalCooldowns.has(idx));
        } else if (t === TileType.GateA) {
          drawGate(ctx, dx, dy, 'A', this.gateAOpen);
        } else if (t === TileType.GateB) {
          drawGate(ctx, dx, dy, 'B', this.gateBOpen);
        } else if (t === TileType.SwitchA) {
          drawSwitch(ctx, dx, dy, 'A', 'up', this.gateAOpen);
        } else if (t === TileType.SwitchAUp) {
          drawSwitch(ctx, dx, dy, 'A', 'down', this.gateAOpen);
        } else if (t === TileType.SwitchALeft) {
          drawSwitch(ctx, dx, dy, 'A', 'right', this.gateAOpen);
        } else if (t === TileType.SwitchARight) {
          drawSwitch(ctx, dx, dy, 'A', 'left', this.gateAOpen);
        } else if (t === TileType.SwitchB) {
          drawSwitch(ctx, dx, dy, 'B', 'up', this.gateBOpen);
        } else if (t === TileType.SwitchBUp) {
          drawSwitch(ctx, dx, dy, 'B', 'down', this.gateBOpen);
        } else if (t === TileType.SwitchBLeft) {
          drawSwitch(ctx, dx, dy, 'B', 'right', this.gateBOpen);
        } else if (t === TileType.SwitchBRight) {
          drawSwitch(ctx, dx, dy, 'B', 'left', this.gateBOpen);
        } else if (t === TileType.Checkpoint) {
          drawCheckpoint(ctx, dx, dy, this.activeCheckpointIdx === idx, this.worldTime);
        } else if (t === TileType.Portal) {
          drawPortal(ctx, dx, dy, this.worldTime);
        }
      }
    }

    // Crates
    for (const c of this.crates) {
      drawCrate(
        ctx,
        (c.x - c.half) * TILE_PX,
        (c.y - c.half) * TILE_PX,
        Math.round(c.half * 2 * TILE_PX),
        this.level.settings.cratesFollowFlip
      );
    }

    // Flip ripple
    if (this.rippleTimer > 0) {
      const p = 1 - this.rippleTimer / 0.34;
      const rad = (0.3 + p * 1.4) * TILE_PX;
      ctx.strokeStyle = this.rippleColor;
      ctx.globalAlpha = 1 - p;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.round(this.rippleX * TILE_PX - rad),
        Math.round(this.rippleY * TILE_PX - rad),
        Math.round(rad * 2),
        Math.round(rad * 2)
      );
      ctx.globalAlpha = 1;
    }

    // Afterimages
    for (const a of this.afterimages) {
      ctx.globalAlpha = a.alpha * 0.45;
      ctx.fillStyle = a.color;
      ctx.fillRect(
        Math.round(a.x * TILE_PX - 5),
        Math.round(a.y * TILE_PX - 6),
        10,
        12
      );
    }
    ctx.globalAlpha = 1;

    // Player goat
    if (this.deadTimer <= 0) {
      drawGoat(
        ctx,
        this.px * TILE_PX,
        this.py * TILE_PX,
        this.effectiveGravity(),
        this.facing,
        this.scaleX,
        this.scaleY,
        this.flipsLeft > 0 || this.level.settings.flipCharges >= 99,
        this.walkPhase,
        this.grounded
      );
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x * TILE_PX - p.size / 2), Math.round(p.y * TILE_PX - p.size / 2), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawMountainLayer(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseY: number,
    amp: number,
    freq: number,
    phase: number,
    color: string
  ) {
    const step = 20;
    ctx.fillStyle = color;
    for (let x = 0; x < w + step; x += step) {
      const n = Math.sin(x * freq + phase) * 0.65 + Math.sin(x * freq * 2.1 + phase * 1.7) * 0.35;
      const top = Math.floor((baseY - Math.abs(n) * amp) / 8) * 8;
      ctx.fillRect(x, top, step + 1, h - top + 8);
    }
  }
}

function approach(cur: number, target: number, maxDelta: number): number {
  if (cur < target) return Math.min(cur + maxDelta, target);
  if (cur > target) return Math.max(cur - maxDelta, target);
  return target;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
