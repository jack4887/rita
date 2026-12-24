import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Home,
  Link as LinkIcon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { buildShareUrl, decodeLevelCode, encodeLevelCode, formatTime } from '../game/codec';
import { BIOMES, LevelData, LevelProgress, PlayResult } from '../types';

interface PauseModalProps {
  levelName: string;
  isPlaytest: boolean;
  onResume: () => void;
  onRestart: () => void;
  onEdit: () => void;
  onOpenLevels: () => void;
  onHome: () => void;
}

export function PauseModal({
  levelName,
  isPlaytest,
  onResume,
  onRestart,
  onEdit,
  onOpenLevels,
  onHome,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/65 flex items-center justify-center p-4">
      <div className="app-sheet rounded-3xl w-full max-w-sm p-6 flex flex-col gap-5">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold text-amber-200">Paused</h2>
          <p className="text-xs text-sky-200/80 mt-0.5 truncate">{levelName}</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="app-btn app-btn-primary w-full min-h-[48px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
          <button
            onClick={onRestart}
            className="app-btn app-btn-glass w-full min-h-[46px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Stage
          </button>
          <button
            onClick={onEdit}
            className="app-btn app-btn-glass w-full min-h-[46px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            {isPlaytest ? 'Back to Editor' : 'Remix in Editor'}
          </button>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={onOpenLevels}
              className="app-btn app-btn-glass min-h-[44px] rounded-2xl font-semibold text-xs cursor-pointer"
            >
              Worlds
            </button>
            <button
              onClick={onHome}
              className="app-btn app-btn-glass min-h-[44px] rounded-2xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  result: PlayResult;
  hasNext: boolean;
  onNext: () => void;
  onRetry: () => void;
  onShare: () => void;
  onBackToEditor: () => void;
  onLevels: () => void;
}

export function VictoryModal({
  result,
  hasNext,
  onNext,
  onRetry,
  onShare,
  onBackToEditor,
  onLevels,
}: VictoryModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/65 flex items-center justify-center p-4">
      <div className="app-sheet rounded-3xl w-full max-w-sm p-6 flex flex-col gap-5 text-center">
        <div>
          <h2 className="font-display text-3xl font-bold text-emerald-300">
            {result.isPlaytest ? 'Verified!' : 'Peak Cleared!'}
          </h2>
          <p className="text-xs text-sky-200/80 mt-0.5 truncate">{result.levelName}</p>
        </div>

        <div className="flex items-center justify-center gap-3 py-1">
          {Array.from({ length: Math.max(result.totalStars, 1) }).map((_, i) => {
            const got = i < result.stars;
            return (
              <Star
                key={i}
                className={`w-10 h-10 transition-transform ${
                  got
                    ? 'text-amber-300 fill-amber-300 drop-shadow-[0_4px_0_rgba(120,60,0,0.65)] scale-105'
                    : 'text-slate-600 fill-slate-800/70'
                }`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/10 bg-[#071628]/75 border border-sky-200/15 rounded-2xl py-3">
          <div>
            <div className="text-[11px] text-sky-200/70">Time</div>
            <div className="font-mono-code font-bold text-sm text-white tabular-nums mt-0.5">
              {formatTime(result.timeMs)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-sky-200/70">Flips</div>
            <div className="font-mono-code font-bold text-sm text-teal-300 tabular-nums mt-0.5">
              {result.flipsUsed}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-sky-200/70">Retries</div>
            <div className="font-mono-code font-bold text-sm text-rose-300 tabular-nums mt-0.5">
              {result.deaths}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {result.isPlaytest ? (
            <>
              <button
                onClick={onShare}
                className="app-btn app-btn-emerald w-full min-h-[48px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share Your Level
              </button>
              <button
                onClick={onBackToEditor}
                className="app-btn app-btn-glass w-full min-h-[46px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                Back to Editor
              </button>
            </>
          ) : (
            <>
              {hasNext && (
                <button
                  onClick={onNext}
                  className="app-btn app-btn-primary w-full min-h-[50px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Next Peak
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={onRetry}
                  className="app-btn app-btn-glass min-h-[44px] rounded-2xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>
                <button
                  onClick={onLevels}
                  className="app-btn app-btn-glass min-h-[44px] rounded-2xl font-semibold text-xs cursor-pointer"
                >
                  All Worlds
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface ShareModalProps {
  level: LevelData;
  onClose: () => void;
  onImportPlay: (level: LevelData) => void;
  onImportEdit: (level: LevelData) => void;
}

export function ShareModal({ level, onClose, onImportPlay, onImportEdit }: ShareModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const shareCode = encodeLevelCode(level);
  const shareUrl = buildShareUrl(level);

  const copyText = async (text: string, which: 'code' | 'url') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    if (which === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(level, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${level.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'gravbit-level'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (mode: 'play' | 'edit') => {
    const decoded = decodeLevelCode(importText);
    if (!decoded) {
      setImportError('That code or link could not be decoded. Check that the entire GV1- code was copied.');
      return;
    }
    setImportError('');
    if (mode === 'play') onImportPlay(decoded);
    else onImportEdit(decoded);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="app-sheet rounded-3xl w-full max-w-lg p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto editor-scroll">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-200">Share Creation</h2>
            <p className="text-xs text-sky-200/80 truncate max-w-[290px]">
              {level.name} · {BIOMES[level.biome].label}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-sky-200">Direct Playable Link</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 min-w-0 bg-[#071628] border border-sky-200/20 rounded-xl px-3 py-2.5 text-xs font-mono-code text-teal-200 outline-none"
            />
            <button
              onClick={() => copyText(shareUrl, 'url')}
              className="app-btn app-btn-teal min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <LinkIcon className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-sky-200">Level Code</label>
          <textarea
            readOnly
            rows={3}
            value={shareCode}
            className="w-full bg-[#071628] border border-sky-200/20 rounded-xl px-3 py-2 text-[11px] font-mono-code text-amber-100 break-all resize-none outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => copyText(shareCode, 'code')}
              className="app-btn app-btn-primary min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Copied Code' : 'Copy Code'}
            </button>
            <button
              onClick={downloadJson}
              className="app-btn app-btn-glass min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </div>
        </div>

        <hr className="border-white/10" />

        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-sky-200">Import a Friend's Code or Link</label>
          <textarea
            rows={2}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportError('');
            }}
            placeholder="Paste GV1-... code, share link, or level JSON"
            className="w-full bg-[#071628] border border-sky-200/20 focus:border-teal-400 rounded-xl px-3 py-2 text-xs font-mono-code text-slate-100 resize-none outline-none"
          />
          {importError && <p className="text-xs text-rose-300">{importError}</p>}
          <div className="flex gap-2">
            <button
              onClick={() => handleImport('play')}
              className="app-btn app-btn-emerald min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play
            </button>
            <button
              onClick={() => handleImport('edit')}
              className="app-btn app-btn-glass min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Open in Editor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LevelsModalProps {
  campaignLevels: LevelData[];
  customLevels: LevelData[];
  progress: Record<string, LevelProgress>;
  initialTab?: 'campaign' | 'custom' | 'import';
  onClose: () => void;
  onPlayLevel: (level: LevelData) => void;
  onEditLevel: (level: LevelData) => void;
  onNewLevel: () => void;
  onShareLevel: (level: LevelData) => void;
  onDeleteCustom: (id: string) => void;
}

export function LevelsModal({
  campaignLevels,
  customLevels,
  progress,
  initialTab = 'campaign',
  onClose,
  onPlayLevel,
  onEditLevel,
  onNewLevel,
  onShareLevel,
  onDeleteCustom,
}: LevelsModalProps) {
  const [tab, setTab] = useState<'campaign' | 'custom' | 'import'>(initialTab);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const handleImport = (mode: 'play' | 'edit') => {
    const decoded = decodeLevelCode(importText);
    if (!decoded) {
      setImportError('Invalid code or link. Make sure you copied the full GV1- string.');
      return;
    }
    setImportError('');
    if (mode === 'play') onPlayLevel(decoded);
    else onEditLevel(decoded);
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/70 flex items-end sm:items-center justify-center sm:p-4">
      <div className="app-sheet rounded-t-3xl sm:rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden pb-safe">
        <div className="flex sm:hidden justify-center pt-2.5">
          <div className="w-10 h-1.5 rounded-full bg-white/25" />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-xl font-bold text-amber-200 whitespace-nowrap">Worlds</h2>
            <div className="flex items-center gap-1 bg-[#071628]/85 p-1 rounded-2xl">
              {(['campaign', 'custom', 'import'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    tab === t
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-sky-200/80 hover:text-white'
                  }`}
                >
                  {t === 'campaign' ? 'Campaign' : t === 'custom' ? `Mine (${customLevels.length})` : 'Import'}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto editor-scroll p-4 sm:p-5">
          {tab === 'campaign' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {campaignLevels.map((lvl) => {
                const prog = progress[lvl.id];
                const biome = BIOMES[lvl.biome];
                const starTotal = lvl.tiles.filter((v) => v === 10).length;
                return (
                  <div
                    key={lvl.id}
                    className="app-card rounded-2xl overflow-hidden flex flex-col hover:border-amber-300/60 transition-colors"
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-slate-900">
                      <img
                        src={biome.bgImage}
                        alt={biome.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f36] via-[#0b1f36]/35 to-transparent" />
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-0.5 bg-[#071628]/70 px-2 py-1 rounded-full">
                        {Array.from({ length: Math.max(starTotal, 1) }).map((_, si) => (
                          <Star
                            key={si}
                            className={`w-3.5 h-3.5 ${
                              prog && si < prog.bestStars
                                ? 'text-amber-300 fill-amber-300'
                                : 'text-slate-500'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="absolute bottom-2 left-3 right-3">
                        <div className="font-display font-bold text-base text-white truncate drop-shadow">
                          {lvl.name}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-sky-200/85 truncate">
                          {biome.label} · {lvl.settings.gravityScale.toFixed(2)}× G
                        </div>
                        <div className="text-[11px] font-mono-code text-slate-400 tabular-nums mt-0.5">
                          {prog?.completed ? `Best ${formatTime(prog.bestTimeMs)}` : 'Not cleared'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => onEditLevel(lvl)}
                          title="Remix in Editor"
                          className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onPlayLevel(lvl)}
                          className="app-btn app-btn-primary min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Play
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'custom' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-sky-200/80">Your custom peaks saved on this device.</p>
                <button
                  onClick={onNewLevel}
                  className="app-btn app-btn-emerald min-h-[44px] px-4 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  New Peak
                </button>
              </div>
              {customLevels.length === 0 ? (
                <div className="text-center py-12 text-sky-200/70 text-sm border-2 border-dashed border-sky-200/20 rounded-2xl">
                  No custom levels yet. Build your first gravity puzzle!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {customLevels.map((lvl) => {
                    const biome = BIOMES[lvl.biome];
                    return (
                      <div key={lvl.id} className="app-card rounded-2xl overflow-hidden flex flex-col">
                        <div className="relative h-16 w-full overflow-hidden">
                          <img
                            src={biome.bgImage}
                            alt={biome.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1f36] via-[#0b1f36]/45 to-transparent" />
                          <div className="absolute bottom-2 left-3 right-3 font-display font-bold text-sm text-white truncate">
                            {lvl.name}
                          </div>
                        </div>
                        <div className="p-3 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-sky-200/80 truncate">
                            {biome.label} · {lvl.verified ? 'Verified' : 'Draft'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => onDeleteCustom(lvl.id)}
                              title="Delete"
                              className="app-btn app-btn-glass w-9 h-9 rounded-xl flex items-center justify-center text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onShareLevel(lvl)}
                              title="Share"
                              className="app-btn app-btn-glass w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onEditLevel(lvl)}
                              className="app-btn app-btn-glass h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => onPlayLevel(lvl)}
                              className="app-btn app-btn-primary h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Play
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'import' && (
            <div className="flex flex-col gap-3 max-w-xl mx-auto py-4">
              <p className="font-display text-lg font-bold text-white">Paste a share code or link</p>
              <p className="text-xs text-sky-200/80">
                Supports <span className="font-mono-code text-teal-300">GV1-...</span> codes, share links, or JSON level files.
              </p>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError('');
                }}
                placeholder="GV1-..."
                className="w-full bg-[#071628] border border-sky-200/20 focus:border-teal-400 rounded-2xl px-3.5 py-2.5 text-xs font-mono-code text-slate-100 resize-none outline-none"
              />
              {importError && <p className="text-xs text-rose-300">{importError}</p>}
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => handleImport('play')}
                  className="app-btn app-btn-emerald min-h-[46px] px-5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Level
                </button>
                <button
                  onClick={() => handleImport('edit')}
                  className="app-btn app-btn-glass min-h-[46px] px-5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Open in Editor
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
