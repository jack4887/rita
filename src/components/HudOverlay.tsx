import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Pencil,
  RotateCcw,
  RotateCw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../game/codec';
import { GravityDir, HudSnapshot } from '../types';

interface HudOverlayProps {
  levelName: string;
  hint?: string;
  hud: HudSnapshot;
  muted: boolean;
  isPlaytest: boolean;
  onToggleMute: () => void;
  onRestart: () => void;
  onPause: () => void;
  onBackToEditor: () => void;
  onTouchDir: (dir: 'left' | 'right' | 'up' | 'down', active: boolean) => void;
  onTouchJump: () => void;
  onTouchFlip: (mode: 'invert' | 'cw' | 'ccw') => void;
}

function GravityArrowIcon({ dir }: { dir: GravityDir }) {
  if (dir === 'up') return <ArrowUp className="w-4 h-4 text-teal-300" />;
  if (dir === 'left') return <ArrowLeft className="w-4 h-4 text-purple-300" />;
  if (dir === 'right') return <ArrowRight className="w-4 h-4 text-sky-300" />;
  return <ArrowDown className="w-4 h-4 text-amber-300" />;
}

export function HudOverlay({
  levelName,
  hint,
  hud,
  muted,
  isPlaytest,
  onToggleMute,
  onRestart,
  onPause,
  onBackToEditor,
  onTouchDir,
  onTouchJump,
  onTouchFlip,
}: HudOverlayProps) {
  const showInf = hud.maxFlips >= 99;
  const chargeCount = showInf ? 1 : hud.maxFlips;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pt-safe pb-safe pl-safe pr-safe">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 bg-[#0a1b30]/88 border-2 border-sky-200/30 rounded-2xl px-3 py-1.5 shadow-[0_4px_0_rgba(4,12,24,0.45)] min-w-0">
          <span className="font-display text-xs sm:text-sm font-bold text-amber-200 whitespace-nowrap truncate max-w-[115px] sm:max-w-[200px]">
            {levelName}
          </span>
          <span className="text-white/25">|</span>
          <div className="flex items-center gap-1 text-xs font-bold text-white" title="Current gravity">
            <GravityArrowIcon dir={hud.gravity} />
          </div>
          {hud.flipMode !== 'none' && (
            <>
              <span className="text-white/25">|</span>
              <div className="flex items-center gap-1" title="Flip charges">
                {showInf ? (
                  <span className="font-display text-sm text-teal-300 font-bold leading-none">∞</span>
                ) : (
                  Array.from({ length: Math.min(chargeCount, 4) }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block w-2.5 h-2.5 rotate-45 rounded-[2px] border ${
                        i < hud.flipsLeft
                          ? 'bg-teal-300 border-white shadow-[0_0_6px_rgba(45,212,191,0.75)]'
                          : 'bg-slate-700/80 border-slate-500/60'
                      }`}
                    />
                  ))
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-2 bg-[#0a1b30]/88 border-2 border-sky-200/30 rounded-2xl px-2.5 py-1.5 shadow-[0_4px_0_rgba(4,12,24,0.45)] text-xs font-bold tabular-nums">
            <span className="flex items-center gap-1 text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-300" />
              {hud.starsCollected}/{hud.starsTotal}
            </span>
            <span className="hidden sm:inline text-white/25">·</span>
            <span className="hidden sm:inline text-sky-50 font-mono-code min-w-[44px] text-right">
              {formatTime(hud.timeMs)}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {isPlaytest && (
              <button
                onClick={onBackToEditor}
                className="app-btn app-btn-primary h-10 px-3 rounded-2xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Editor</span>
              </button>
            )}
            <button
              onClick={onRestart}
              aria-label="Restart level"
              className="app-btn app-btn-glass w-10 h-10 rounded-2xl flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="hidden sm:flex app-btn app-btn-glass w-10 h-10 rounded-2xl items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onPause}
              aria-label="Pause"
              className="app-btn app-btn-glass w-10 h-10 rounded-2xl flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        {hint && (
          <div className="text-[11px] sm:text-xs font-semibold text-white bg-[#0a1b30]/82 px-3.5 py-1 rounded-full border border-sky-200/20 text-center max-w-md">
            {hint}
          </div>
        )}

        <div className="pointer-events-auto flex md:hidden w-full items-end justify-between gap-3 pt-1">
          <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-[144px] h-[144px]">
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchDir('up', true);
              }}
              onPointerUp={() => onTouchDir('up', false)}
              onPointerCancel={() => onTouchDir('up', false)}
              onPointerLeave={() => onTouchDir('up', false)}
              className="touch-pad-btn rounded-2xl flex items-center justify-center"
              aria-label="Move Up"
            >
              <ArrowUp className="w-6 h-6" />
            </button>
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchDir('left', true);
              }}
              onPointerUp={() => onTouchDir('left', false)}
              onPointerCancel={() => onTouchDir('left', false)}
              onPointerLeave={() => onTouchDir('left', false)}
              className="touch-pad-btn rounded-2xl flex items-center justify-center"
              aria-label="Move Left"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="rounded-xl bg-white/10" />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchDir('right', true);
              }}
              onPointerUp={() => onTouchDir('right', false)}
              onPointerCancel={() => onTouchDir('right', false)}
              onPointerLeave={() => onTouchDir('right', false)}
              className="touch-pad-btn rounded-2xl flex items-center justify-center"
              aria-label="Move Right"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onTouchDir('down', true);
              }}
              onPointerUp={() => onTouchDir('down', false)}
              onPointerCancel={() => onTouchDir('down', false)}
              onPointerLeave={() => onTouchDir('down', false)}
              className="touch-pad-btn rounded-2xl flex items-center justify-center"
              aria-label="Move Down"
            >
              <ArrowDown className="w-6 h-6" />
            </button>
            <div />
          </div>

          <div className="flex flex-col items-end gap-2.5">
            {hud.flipMode === 'rotate4' && (
              <div className="flex items-center gap-2">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onTouchFlip('ccw');
                  }}
                  className="app-btn w-12 h-12 rounded-2xl bg-purple-500/90 border-2 border-purple-200 text-white shadow-[0_4px_0_#4c1d95] flex items-center justify-center"
                  aria-label="Rotate gravity left"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onTouchFlip('cw');
                  }}
                  className="app-btn w-12 h-12 rounded-2xl bg-indigo-500/90 border-2 border-indigo-200 text-white shadow-[0_4px_0_#312e81] flex items-center justify-center"
                  aria-label="Rotate gravity right"
                >
                  <RotateCw className="w-5 h-5" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              {hud.flipMode !== 'none' && (
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onTouchFlip('invert');
                  }}
                  className="app-btn app-btn-teal w-[68px] h-[68px] rounded-full font-display text-sm font-bold flex items-center justify-center"
                >
                  FLIP
                </button>
              )}
              <button
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTouchJump();
                }}
                className="app-btn app-btn-primary w-[74px] h-[74px] rounded-full font-display text-sm font-bold flex items-center justify-center"
              >
                JUMP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
