import { Grid3X3, Play, Upload, Volume2, VolumeX, Wrench } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

const GOAT_ICON_SRC = '/src/assets/images/goat_app_icon_1798153356361.jpg';

interface TitleOverlayProps {
  muted: boolean;
  onToggleMute: () => void;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenEditor: () => void;
  onOpenImport: () => void;
  sharedLevelName?: string | null;
  onPlayShared?: () => void;
}

export function TitleOverlay({
  muted,
  onToggleMute,
  onPlay,
  onOpenLevels,
  onOpenEditor,
  onOpenImport,
  sharedLevelName,
  onPlayShared,
}: TitleOverlayProps) {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between pt-safe pb-safe pl-safe pr-safe">
      <div className="flex items-center justify-end gap-2.5 pointer-events-auto">
        <PWAInstallButton compact />
        <button
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="app-btn app-btn-glass w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer shrink-0"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-4 -mt-4">
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] overflow-hidden border-[3px] border-amber-200/95 shadow-[0_12px_30px_rgba(4,16,34,0.55)] bg-[#0ea5c6]">
          <img
            src={GOAT_ICON_SRC}
            alt="Alpine mountain goat hero"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.28]"
          />
        </div>

        <div className="flex flex-col items-center text-center">
          <svg
            viewBox="0 0 420 82"
            className="w-[260px] sm:w-[370px] h-auto drop-shadow-[0_8px_16px_rgba(4,16,34,0.65)]"
            role="img"
            aria-label="Gravbit"
          >
            <defs>
              <linearGradient id="goatTitleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="52%" stopColor="#ffefb0" />
                <stop offset="100%" stopColor="#ff9b3d" />
              </linearGradient>
            </defs>
            <text
              x="210"
              y="62"
              textAnchor="middle"
              fontFamily="'Fredoka', sans-serif"
              fontWeight="700"
              fontSize="68"
              letterSpacing="2"
              fill="#0b223b"
              stroke="#0b223b"
              strokeWidth="14"
              strokeLinejoin="round"
            >
              GRAVBIT
            </text>
            <text
              x="210"
              y="58"
              textAnchor="middle"
              fontFamily="'Fredoka', sans-serif"
              fontWeight="700"
              fontSize="68"
              letterSpacing="2"
              fill="url(#goatTitleGrad)"
            >
              GRAVBIT
            </text>
          </svg>
          <p className="font-display text-sm sm:text-base font-semibold text-white drop-shadow-[0_2px_6px_rgba(4,16,34,0.85)] tracking-wide -mt-1">
            Goat Peaks · Flip Gravity · Build &amp; Share
          </p>
        </div>

        {sharedLevelName && onPlayShared && (
          <div className="pointer-events-auto app-sheet rounded-2xl px-4 py-3 flex items-center gap-3 max-w-sm w-full justify-between">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-teal-300">Shared Stage Ready</div>
              <div className="text-sm font-bold text-white truncate">{sharedLevelName}</div>
            </div>
            <button
              onClick={onPlayShared}
              className="app-btn app-btn-emerald min-h-[44px] px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Play
            </button>
          </div>
        )}

        <button
          onClick={onPlay}
          className="pointer-events-auto app-btn app-btn-primary min-h-[56px] px-12 rounded-3xl font-display text-xl sm:text-2xl font-bold tracking-wide flex items-center gap-3 cursor-pointer mt-1"
        >
          <Play className="w-6 h-6 fill-current" />
          Start Climbing
        </button>

        <p className="hidden md:block text-xs font-semibold text-sky-50/95 bg-[#091c30]/60 px-4 py-1.5 rounded-full border border-white/15">
          Arrows / WASD Move · Space Jump · Shift Flip · R Restart · Esc Pause
        </p>
      </div>

      <div className="pointer-events-auto flex justify-center w-full px-2">
        <nav className="app-sheet rounded-3xl p-2 grid grid-cols-3 gap-2 w-full max-w-md">
          <button
            onClick={onOpenLevels}
            className="app-btn min-h-[52px] rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-200/20 flex flex-col items-center justify-center gap-1 text-white cursor-pointer"
          >
            <Grid3X3 className="w-5 h-5 text-amber-300" />
            <span className="text-[11px] font-bold">Worlds</span>
          </button>
          <button
            onClick={onOpenEditor}
            className="app-btn min-h-[52px] rounded-2xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-200/20 flex flex-col items-center justify-center gap-1 text-white cursor-pointer"
          >
            <Wrench className="w-5 h-5 text-teal-300" />
            <span className="text-[11px] font-bold">Editor</span>
          </button>
          <button
            onClick={onOpenImport}
            className="app-btn min-h-[52px] rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-200/20 flex flex-col items-center justify-center gap-1 text-white cursor-pointer"
          >
            <Upload className="w-5 h-5 text-sky-300" />
            <span className="text-[11px] font-bold">Import</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
