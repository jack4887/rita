import { useCallback, useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { LevelEditor } from './components/LevelEditor';
import { LevelsModal, PauseModal, ShareModal, VictoryModal } from './components/ModalPanels';
import { TitleOverlay } from './components/TitleOverlay';
import { sound } from './game/audio';
import {
  cloneLevel,
  createEmptyLevel,
  loadSaveState,
  persistSaveState,
  readSharedLevelFromUrl,
} from './game/codec';
import { GravbitEngine } from './game/engine';
import { CAMPAIGN_LEVELS, TITLE_DIORAMA_LEVEL } from './game/levels';
import { GameScreen, HudSnapshot, LevelData, PlayResult, SaveState } from './types';

const INITIAL_HUD: HudSnapshot = {
  gravity: 'down',
  zoneOverride: null,
  flipsLeft: 1,
  maxFlips: 1,
  flipMode: 'invert',
  starsCollected: 0,
  starsTotal: 3,
  timeMs: 0,
  deaths: 0,
  gateAOpen: false,
  gateBOpen: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GravbitEngine | null>(null);

  const [save, setSave] = useState<SaveState>(() => {
    const loaded = loadSaveState();
    sound.setMuted(loaded.muted);
    return loaded;
  });

  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [activeLevel, setActiveLevel] = useState<LevelData>(CAMPAIGN_LEVELS[0]);
  const [editorDraft, setEditorDraft] = useState<LevelData>(() => createEmptyLevel('My Gravity Stage', 'Player'));
  const [isPlaytest, setIsPlaytest] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [playResult, setPlayResult] = useState<PlayResult | null>(null);
  const [shareTarget, setShareTarget] = useState<LevelData | null>(null);
  const [sharedFromUrl, setSharedFromUrl] = useState<LevelData | null>(() => readSharedLevelFromUrl());
  const [levelsTab, setLevelsTab] = useState<'campaign' | 'custom' | 'import'>('campaign');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist save changes
  useEffect(() => {
    persistSaveState(save);
    sound.setMuted(save.muted);
  }, [save]);

  // Ref mirrors to avoid recreating engine on state transitions
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const activeLevelRef = useRef(activeLevel);
  activeLevelRef.current = activeLevel;
  const isPlaytestRef = useRef(isPlaytest);
  isPlaytestRef.current = isPlaytest;

  const saveCustomLevel = useCallback((lvl: LevelData) => {
    setSave((prev) => {
      const idx = prev.customLevels.findIndex((c) => c.id === lvl.id);
      const nextList = [...prev.customLevels];
      if (idx >= 0) nextList[idx] = lvl;
      else nextList.unshift(lvl);
      return { ...prev, customLevels: nextList };
    });
  }, []);

  // Initialize isolated 60fps canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (engineRef.current) return;

    const engine = new GravbitEngine(canvas, TITLE_DIORAMA_LEVEL, {
      onHudUpdate: (snap) => setHud(snap),
      onPauseRequest: () => {
        if (screenRef.current === 'PLAYING') {
          engineRef.current?.setPaused(true);
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          engineRef.current?.setPaused(false);
          setScreen('PLAYING');
        }
      },
      onWin: (data) => {
        const lvl = activeLevelRef.current;
        const playtesting = isPlaytestRef.current;
        let isNewBest = false;

        if (playtesting) {
          setEditorDraft((prev) => {
            const verified = { ...prev, verified: true };
            saveCustomLevel(verified);
            return verified;
          });
        } else {
          setSave((prev) => {
            const existing = prev.progress[lvl.id];
            const bestStars = Math.max(existing?.bestStars ?? 0, data.stars);
            const bestTimeMs = existing?.completed
              ? Math.min(existing.bestTimeMs, data.timeMs)
              : data.timeMs;
            isNewBest = !existing?.completed || data.timeMs < existing.bestTimeMs || data.stars > existing.bestStars;
            return {
              ...prev,
              progress: {
                ...prev.progress,
                [lvl.id]: {
                  completed: true,
                  bestStars,
                  bestTimeMs,
                  deaths: existing ? Math.min(existing.deaths, data.deaths) : data.deaths,
                },
              },
            };
          });
        }

        setPlayResult({
          levelId: lvl.id,
          levelName: lvl.name,
          timeMs: data.timeMs,
          stars: data.stars,
          totalStars: data.totalStars,
          deaths: data.deaths,
          flipsUsed: data.flipsUsed,
          isNewBest,
          isPlaytest: playtesting,
        });
        setScreen('VICTORY');
      },
    });
    engine.loadLevel(TITLE_DIORAMA_LEVEL, true);
    engine.start();
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [saveCustomLevel]);

  const startLevel = useCallback((lvl: LevelData, playtest = false) => {
    sound.unlock();
    sound.playClick();
    setActiveLevel(lvl);
    setIsPlaytest(playtest);
    setPlayResult(null);
    setScreen('PLAYING');
    engineRef.current?.loadLevel(lvl, false);
    engineRef.current?.setPaused(false);
  }, []);

  const goHome = useCallback(() => {
    sound.playClick();
    setIsPlaytest(false);
    setPlayResult(null);
    setScreen('TITLE');
    engineRef.current?.loadLevel(TITLE_DIORAMA_LEVEL, true);
  }, []);

  const openEditorWith = useCallback((lvl: LevelData, asCopy = false) => {
    sound.playClick();
    engineRef.current?.setPaused(true);
    setEditorDraft(cloneLevel(lvl, asCopy || Boolean(lvl.isBuiltin)));
    setScreen('EDITOR');
  }, []);

  // Enter / Space starts game cleanly from Title screen
  useEffect(() => {
    if (screen !== 'TITLE') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (sharedFromUrl) {
          startLevel(sharedFromUrl, false);
          setSharedFromUrl(null);
        } else {
          startLevel(CAMPAIGN_LEVELS[0], false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, sharedFromUrl, startLevel]);

  const toggleMute = () => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const currentCampaignIdx = CAMPAIGN_LEVELS.findIndex((l) => l.id === activeLevel.id);
  const hasNextCampaign = currentCampaignIdx >= 0 && currentCampaignIdx < CAMPAIGN_LEVELS.length - 1;

  const handleDeleteCustom = (id: string) => {
    setSave((prev) => ({
      ...prev,
      customLevels: prev.customLevels.filter((l) => l.id !== id),
    }));
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#182132]">
      {/* Isolated live 60fps Canvas viewport */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixelated"
        aria-label="Gravbit game canvas"
      />

      {/* Title Screen over live animated Alpine Peaks diorama */}
      {screen === 'TITLE' && (
        <TitleOverlay
          muted={save.muted}
          onToggleMute={toggleMute}
          onPlay={() => startLevel(CAMPAIGN_LEVELS[0], false)}
          onOpenLevels={() => {
            sound.playClick();
            setLevelsTab('campaign');
            setScreen('LEVELS');
          }}
          onOpenEditor={() => {
            const draft = save.customLevels[0] ?? createEmptyLevel('Goat Peak Stage', 'Player');
            openEditorWith(draft, false);
          }}
          onOpenImport={() => {
            sound.playClick();
            setLevelsTab('import');
            setScreen('LEVELS');
          }}
          sharedLevelName={sharedFromUrl?.name ?? null}
          onPlayShared={() => {
            if (sharedFromUrl) {
              startLevel(sharedFromUrl, false);
              setSharedFromUrl(null);
            }
          }}
        />
      )}

      {/* Active Playing HUD */}
      {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'VICTORY') && (
        <HudOverlay
          levelName={activeLevel.name}
          hint={activeLevel.hint}
          hud={hud}
          muted={save.muted}
          isPlaytest={isPlaytest}
          onToggleMute={toggleMute}
          onRestart={() => engineRef.current?.restartLevel()}
          onPause={() => {
            engineRef.current?.setPaused(true);
            setScreen('PAUSED');
          }}
          onBackToEditor={() => openEditorWith(editorDraft, false)}
          onTouchDir={(dir, active) => engineRef.current?.setTouchDir(dir, active)}
          onTouchJump={() => engineRef.current?.triggerJump()}
          onTouchFlip={(mode) => engineRef.current?.triggerFlip(mode)}
        />
      )}

      {/* Pause Modal */}
      {screen === 'PAUSED' && (
        <PauseModal
          levelName={activeLevel.name}
          isPlaytest={isPlaytest}
          onResume={() => {
            engineRef.current?.setPaused(false);
            setScreen('PLAYING');
          }}
          onRestart={() => {
            engineRef.current?.restartLevel();
            setScreen('PLAYING');
          }}
          onEdit={() => {
            if (isPlaytest) openEditorWith(editorDraft, false);
            else openEditorWith(activeLevel, true);
          }}
          onOpenLevels={() => setScreen('LEVELS')}
          onHome={goHome}
        />
      )}

      {/* Victory Modal */}
      {screen === 'VICTORY' && playResult && (
        <VictoryModal
          result={playResult}
          hasNext={hasNextCampaign}
          onNext={() => startLevel(CAMPAIGN_LEVELS[currentCampaignIdx + 1], false)}
          onRetry={() => startLevel(activeLevel, isPlaytest)}
          onShare={() => setShareTarget(isPlaytest ? editorDraft : activeLevel)}
          onBackToEditor={() => openEditorWith(editorDraft, false)}
          onLevels={() => setScreen('LEVELS')}
        />
      )}

      {/* Level Library & Campaign Modal */}
      {screen === 'LEVELS' && (
        <LevelsModal
          campaignLevels={CAMPAIGN_LEVELS}
          customLevels={save.customLevels}
          progress={save.progress}
          initialTab={levelsTab}
          onClose={() => {
            if (activeLevel && isPlaytest) setScreen('PLAYING');
            else goHome();
          }}
          onPlayLevel={(lvl) => startLevel(lvl, false)}
          onEditLevel={(lvl) => openEditorWith(lvl, Boolean(lvl.isBuiltin))}
          onNewLevel={() => openEditorWith(createEmptyLevel('New Peak', 'Player'), false)}
          onShareLevel={(lvl) => setShareTarget(lvl)}
          onDeleteCustom={handleDeleteCustom}
        />
      )}

      {/* Subtle Offline Ready Toast */}
      {!isOnline && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-full shadow-lg pointer-events-none">
          Offline Mode · Playing locally
        </div>
      )}

      {/* Full-Screen WYSIWYG Level Editor */}
      {screen === 'EDITOR' && (
        <LevelEditor
          initialLevel={editorDraft}
          onExit={goHome}
          onSave={(lvl) => {
            setEditorDraft(lvl);
            saveCustomLevel(lvl);
          }}
          onPlaytest={(lvl) => {
            setEditorDraft(lvl);
            saveCustomLevel(lvl);
            startLevel(lvl, true);
          }}
          onShare={(lvl) => {
            setEditorDraft(lvl);
            saveCustomLevel(lvl);
            setShareTarget(lvl);
          }}
        />
      )}

      {/* Share / Import Modal */}
      {shareTarget && (
        <ShareModal
          level={shareTarget}
          onClose={() => setShareTarget(null)}
          onImportPlay={(lvl) => {
            setShareTarget(null);
            saveCustomLevel(lvl);
            startLevel(lvl, false);
          }}
          onImportEdit={(lvl) => {
            setShareTarget(null);
            saveCustomLevel(lvl);
            openEditorWith(lvl, false);
          }}
        />
      )}
    </div>
  );
}
