import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BuilderMode } from './components/BoardBuilderModal';
import { ControlsBar } from './components/ControlsBar';
import { GameBoard } from './components/GameBoard';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SkeletonPage } from './components/SkeletonPage';
import { useBoardGame } from './hooks/useBoardGame';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useQuranPlayer } from './hooks/useQuranPlayer';
import { DEFAULT_LOGO_URL, Difficulty, SkinId } from './types/game';
import { deleteStoredAsset } from './utils/assetStorage';
import { playSfx, triggerBuzz } from './utils/audio';
import {
  createPerCellColors,
  createPerDiscColors,
  createPerLetterColors,
  randBrightText,
  randPageBackgroundColor,
  randPastelCell,
  randRichColor,
  shadeHex,
} from './utils/colors';

const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const BoardBuilderModal = lazy(() =>
  import('./components/BoardBuilderModal').then((m) => ({ default: m.BoardBuilderModal }))
);
const LogoCropModal = lazy(() =>
  import('./components/LogoCropModal').then((m) => ({ default: m.LogoCropModal }))
);
const AudioModal = lazy(() =>
  import('./components/AudioModal').then((m) => ({ default: m.AudioModal }))
);
const DownloadAppModal = lazy(() =>
  import('./components/DownloadAppModal').then((m) => ({ default: m.DownloadAppModal }))
);
const InteractiveBoardTour = lazy(() =>
  import('./components/InteractiveBoardTour').then((m) => ({ default: m.InteractiveBoardTour }))
);

export default function App() {
  const {
    state,
    setState,
    presets,
    setPresets,
    fontStatusMsg,
    cellRefs,
    discRefs,
    lastDiscRef,
    woodRef,
    leftCount,
    canCompact,
    lastIdx,
    lastLetter,
    triggerEntranceWave,
    applyToggle,
    handleToggleLetterByKey,
    playUiSfx,
    handleCompact,
    handleShuffleRemaining,
    handleUndo,
    handleReset,
    handleFreshBoard,
    handleUploadFont,
    handleSelectPresetFont,
    handleSaveLogo,
    handleUploadBgImage,
    handleClearPageBg,
    handleExportBackup,
    handleImportBackup,
    handleToggleHiddenEnabled,
    handleChangeHiddenCount,
    handleSelectHiddenMode,
    handleRegenerateHidden,
    handleRevealAllHidden,
    handleSavePreset,
    handleApplyPreset,
    handleApplyBuilderNew,
    handleApplyBuilderKeep,
    handleResetAllDefaults,
  } = useBoardGame();

  const quranPlayer = useQuranPlayer();
  const pwa = usePWAInstall();

  const [view, setView] = useState<'home' | 'board'>('home');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [showSlowSkeleton, setShowSlowSkeleton] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderMode, setBuilderMode] = useState<BuilderMode>('pick');
  const [cropOpen, setCropOpen] = useState(false);
  const [stageMode, setStageMode] = useState(false);
  const [portraitMode, setPortraitMode] = useState(false);

  const mainWrapRef = useRef<HTMLElement>(null);

  // Monitor online/offline status & slow initial font/image connection
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setOfflineDismissed(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let settled = false;
    const slowDelayTimer = window.setTimeout(() => {
      if (!settled) setShowSlowSkeleton(true);
    }, 150);

    const maxCapTimer = window.setTimeout(() => {
      settled = true;
      setShowSlowSkeleton(false);
    }, 2800);

    const preloadImg = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = state.customLogo || DEFAULT_LOGO_URL;
    });

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.then(() => undefined).catch(() => undefined)
        : Promise.resolve();

    Promise.all([fontsReady, preloadImg]).finally(() => {
      settled = true;
      window.clearTimeout(slowDelayTimer);
      window.clearTimeout(maxCapTimer);
      setShowSlowSkeleton(false);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearTimeout(slowDelayTimer);
      window.clearTimeout(maxCapTimer);
    };
    // Run asset/font slow-connection check once on boot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Animate discs wave when entering the board view & launch interactive spotlight tour once
  useEffect(() => {
    if (view === 'board') {
      const raf = window.requestAnimationFrame(() => {
        triggerEntranceWave();
      });

      let tourTimer: number | undefined;
      try {
        if (!localStorage.getItem('tawla-tour-done-v1')) {
          tourTimer = window.setTimeout(() => setTourOpen(true), 540);
        }
      } catch {
        // Ignore storage errors
      }

      return () => {
        window.cancelAnimationFrame(raf);
        if (tourTimer) window.clearTimeout(tourTimer);
      };
    }
    return undefined;
    // Trigger entrance wave only when entering board view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // Sync document CSS variables, skin, title, and background
  useLayoutEffect(() => {
    const docEl = document.documentElement;
    const root = docEl.style;

    if (state.skin === 'afkar') docEl.removeAttribute('data-skin');
    else docEl.setAttribute('data-skin', state.skin);

    root.setProperty('--f-board', state.font);
    root.setProperty('--disc-font-cqw', `${state.discSize}cqw`);
    root.setProperty('--disc-text-y', `${state.discOffsetY}px`);

    root.setProperty('--title-font', state.titleFont);
    root.setProperty('--title-size', `${state.titleSize}rem`);
    if (state.titleColor) root.setProperty('--title-color', state.titleColor);
    else root.removeProperty('--title-color');

    root.setProperty('--sub-font', state.subFont);
    root.setProperty('--sub-size', `${state.subSize}rem`);
    if (state.subColor) root.setProperty('--sub-color', state.subColor);
    else root.removeProperty('--sub-color');

    document.title =
      (state.titleText || 'كون كلماتك') +
      (state.subVisible && state.subText ? ` — ${state.subText}` : '');

    if (state.discMode === 'single' && state.discColor) {
      root.setProperty('--disc-rim', shadeHex(state.discColor, 0.32));
      root.setProperty('--disc-face', state.discColor);
      root.setProperty('--disc-deep', shadeHex(state.discColor, -0.34));
      root.setProperty('--disc-edge', shadeHex(state.discColor, -0.58));
    } else {
      root.removeProperty('--disc-rim');
      root.removeProperty('--disc-face');
      root.removeProperty('--disc-deep');
      root.removeProperty('--disc-edge');
    }

    if (state.letterMode === 'single' && state.letterColor) {
      root.setProperty('--disc-fg', state.letterColor);
    } else {
      root.removeProperty('--disc-fg');
    }

    for (let k = 0; k < 5; k++) {
      root.removeProperty(`--r${k}a`);
      root.removeProperty(`--r${k}b`);
    }

    if (state.cellMode === 'single') {
      const c1 = state.cellSingle;
      const c2 = shadeHex(c1, 0.24);
      for (let k = 0; k < 5; k++) {
        root.setProperty(`--r${k}a`, c1);
        root.setProperty(`--r${k}b`, c2);
      }
    } else if (state.cellMode === 'regions') {
      for (let k = 0; k < 5; k++) {
        const rc = state.cellRegions[k] || '#e9dcc7';
        root.setProperty(`--r${k}a`, rc);
        root.setProperty(`--r${k}b`, shadeHex(rc, 0.24));
      }
    }

    if (state.pageBg) {
      root.setProperty('--page-bg', state.pageBg);
      root.setProperty('--page-hi', shadeHex(state.pageBg, 0.25));
    } else {
      root.removeProperty('--page-bg');
      root.removeProperty('--page-hi');
    }

    if (state.pageBgImg) {
      const alpha = (state.pageBgDim / 100).toFixed(2);
      const bgVal = `linear-gradient(rgba(0,0,0,${alpha}), rgba(0,0,0,${alpha})), url("${state.pageBgImg}")`;
      document.body.style.backgroundImage = bgVal;
      if (mainWrapRef.current) {
        mainWrapRef.current.style.backgroundImage = portraitMode ? bgVal : '';
      }
    } else {
      document.body.style.backgroundImage = '';
      if (mainWrapRef.current) {
        mainWrapRef.current.style.backgroundImage = '';
      }
    }
  }, [state, portraitMode]);

  // Sync stage and portrait-stream body classes
  useEffect(() => {
    document.body.classList.toggle('stage', stageMode);
    document.body.classList.toggle('portrait-stream', portraitMode);
  }, [stageMode, portraitMode]);

  // Listen for browser fullscreen exit, Escape key for modals, and board keyboard shortcuts
  useEffect(() => {
    function onFullscreenChange() {
      if (!document.fullscreenElement) {
        setStageMode(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (cropOpen) setCropOpen(false);
        else if (builderOpen) setBuilderOpen(false);
        else if (downloadOpen) setDownloadOpen(false);
        else if (audioOpen) setAudioOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        return;
      }

      const anyModalOpen =
        cropOpen ||
        builderOpen ||
        downloadOpen ||
        audioOpen ||
        settingsOpen ||
        tourOpen;

      if (view !== 'board' || anyModalOpen) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          handleToggleStage();
          return;
        }
        if (/^[\u0621-\u064A]$/.test(e.key)) {
          if (handleToggleLetterByKey(e.key)) {
            e.preventDefault();
          }
        }
      }
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  function handleToggleStage() {
    const next = !stageMode;
    if (next) setPortraitMode(false);
    setStageMode(next);
    try {
      if (next && document.documentElement.requestFullscreen) {
        const p = document.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      } else if (!next && document.fullscreenElement) {
        void document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }

  function handleTogglePortrait() {
    const next = !portraitMode;
    if (next && stageMode) {
      setStageMode(false);
      try {
        if (document.fullscreenElement) void document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    setPortraitMode(next);
  }

  function handleRetryConnection() {
    const onlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOnline(onlineNow);
    if (onlineNow) {
      setOfflineDismissed(false);
      setShowSlowSkeleton(true);
      window.setTimeout(() => setShowSlowSkeleton(false), 450);
    }
  }

  async function handleInstallAction() {
    playUiSfx('ui');
    if (pwa.isInstallable) {
      const ok = await pwa.install();
      if (!ok) setDownloadOpen(true);
      return;
    }
    setSettingsOpen(false);
    setDownloadOpen(true);
  }

  const shouldShowOfflineSkeleton = !isOnline && !offlineDismissed;

  return (
    <>
      {shouldShowOfflineSkeleton ? (
        <SkeletonPage
          mode="offline"
          onRetryConnection={handleRetryConnection}
          onContinueOffline={() => setOfflineDismissed(true)}
        />
      ) : showSlowSkeleton ? (
        <SkeletonPage mode="slow" onRetryConnection={handleRetryConnection} />
      ) : view === 'home' ? (
        <HomeView
          customLogo={state.customLogo}
          isInstalled={pwa.isInstalled}
          isInstallable={pwa.isInstallable}
          onStartEvent={() => {
            playUiSfx('ui');
            setView('board');
          }}
          onInstallApp={() => {
            void handleInstallAction();
          }}
        />
      ) : (
        <main className="wrap" ref={mainWrapRef}>
          <Header
            safeLock={state.safeLock}
            customLogo={state.customLogo}
            titleText={state.titleText}
            subVisible={state.subVisible}
            subText={state.subText}
            lastIdx={lastIdx}
            lastLetter={lastLetter}
            leftCount={leftCount}
            discMode={state.discMode}
            perDiscColors={state.perDiscColors}
            letterMode={state.letterMode}
            perLetterColors={state.perLetterColors}
            lastDiscRef={lastDiscRef}
            quranPlaying={quranPlayer.isPlaying}
            onOpenCrop={() => {
              playUiSfx('ui');
              setSettingsOpen(false);
              setAudioOpen(false);
              setCropOpen(true);
            }}
            onOpenAudio={() => {
              playUiSfx('ui');
              setAudioOpen(true);
            }}
            onOpenSettings={() => {
              playUiSfx('ui');
              setSettingsOpen(true);
            }}
          />

          <GameBoard
            letters={state.letters}
            off={state.off}
            hidden={state.hidden}
            customLogo={state.customLogo}
            discMode={state.discMode}
            perDiscColors={state.perDiscColors}
            letterMode={state.letterMode}
            perLetterColors={state.perLetterColors}
            cellMode={state.cellMode}
            perCellColors={state.perCellColors}
            cellRefs={cellRefs}
            discRefs={discRefs}
            woodRef={woodRef}
            onToggleDisc={(i) => applyToggle(i, true)}
          />

          <ControlsBar
            canUndo={state.hist.length > 0}
            canCompact={canCompact}
            showShuffleBtn={state.showShuffleBtn}
            canShuffle={leftCount > 1}
            safeLock={state.safeLock}
            onUndo={handleUndo}
            onCompact={handleCompact}
            onShuffle={handleShuffleRemaining}
            onReset={handleReset}
            onFresh={handleFreshBoard}
            onGoHome={() => {
              playUiSfx('ui');
              setStageMode(false);
              setPortraitMode(false);
              setTourOpen(false);
              setView('home');
            }}
          />
        </main>
      )}

      <Suspense fallback={null}>
        {settingsOpen ? (
          <SettingsModal
            open={settingsOpen}
            state={state}
            fontStatusMsg={fontStatusMsg}
            stageMode={stageMode}
            portraitMode={portraitMode}
            presets={presets}
            onClose={() => setSettingsOpen(false)}
            onUpdateState={setState}
            onSelectDifficulty={(diff: Difficulty) =>
              setState((prev) => ({ ...prev, difficulty: diff }))
            }
            onOpenBuilder={(mode: BuilderMode = 'pick') => {
              setBuilderMode(mode);
              setSettingsOpen(false);
              setBuilderOpen(true);
            }}
            onToggleHiddenEnabled={handleToggleHiddenEnabled}
            onChangeHiddenCount={handleChangeHiddenCount}
            onSelectHiddenMode={handleSelectHiddenMode}
            onRegenerateHidden={handleRegenerateHidden}
            onRevealAllHidden={handleRevealAllHidden}
            onOpenCrop={() => {
              setSettingsOpen(false);
              setCropOpen(true);
            }}
            onUploadFont={handleUploadFont}
            onSelectPresetFont={handleSelectPresetFont}
            onSelectSkin={(skin: SkinId) => setState((prev) => ({ ...prev, skin }))}
            onRandomizeAll={() => {
              void deleteStoredAsset('pageBgImg');
              setState((prev) => ({
                ...prev,
                discMode: 'multi',
                letterMode: 'multi',
                cellMode: 'multi',
                perDiscColors: createPerDiscColors(),
                perLetterColors: createPerLetterColors(),
                perCellColors: createPerCellColors(prev.skin),
                pageBgImg: '',
                pageBg: randPageBackgroundColor(prev.skin),
              }));
            }}
            onResetAllColors={() => {
              void deleteStoredAsset('pageBgImg');
              setState((prev) => ({
                ...prev,
                discMode: 'skin',
                discColor: '',
                letterMode: 'skin',
                letterColor: '',
                cellMode: 'skin',
                pageBg: '',
                pageBgImg: '',
              }));
            }}
            onSetDiscMode={(mode) =>
              setState((prev) => ({
                ...prev,
                discMode: mode,
                perDiscColors: mode === 'multi' ? createPerDiscColors() : prev.perDiscColors,
              }))
            }
            onRandomDiscSingle={() =>
              setState((prev) => ({
                ...prev,
                discMode: 'single',
                discColor: randRichColor(),
              }))
            }
            onPickDiscColor={(color) =>
              setState((prev) => ({
                ...prev,
                discMode: 'single',
                discColor: color,
              }))
            }
            onSetLetterMode={(mode) =>
              setState((prev) => ({
                ...prev,
                letterMode: mode,
                perLetterColors: mode === 'multi' ? createPerLetterColors() : prev.perLetterColors,
              }))
            }
            onRandomLetterSingle={() =>
              setState((prev) => ({
                ...prev,
                letterMode: 'single',
                letterColor: randBrightText(),
              }))
            }
            onPickLetterColor={(color) =>
              setState((prev) => ({
                ...prev,
                letterMode: 'single',
                letterColor: color,
              }))
            }
            onSetCellMode={(mode) =>
              setState((prev) => ({
                ...prev,
                cellMode: mode,
                perCellColors: mode === 'multi' ? createPerCellColors(prev.skin) : prev.perCellColors,
              }))
            }
            onRandomCells={() =>
              setState((prev) => {
                if (prev.cellMode === 'single') {
                  return { ...prev, cellSingle: randPastelCell(prev.skin) };
                }
                if (prev.cellMode === 'multi') {
                  return { ...prev, perCellColors: createPerCellColors(prev.skin) };
                }
                return {
                  ...prev,
                  cellMode: 'regions',
                  cellRegions: Array.from({ length: 5 }, () => randPastelCell(prev.skin)),
                };
              })
            }
            onPickSingleCell={(color) =>
              setState((prev) => ({ ...prev, cellMode: 'single', cellSingle: color }))
            }
            onPickRegionCell={(regionIdx, color) =>
              setState((prev) => {
                const nextRegions = prev.cellRegions.slice();
                nextRegions[regionIdx] = color;
                return { ...prev, cellMode: 'regions', cellRegions: nextRegions };
              })
            }
            onUploadBgImage={handleUploadBgImage}
            onRandomPageBg={() => {
              void deleteStoredAsset('pageBgImg');
              setState((prev) => ({
                ...prev,
                pageBgImg: '',
                pageBg: randPageBackgroundColor(prev.skin),
              }));
            }}
            onClearPageBg={handleClearPageBg}
            onToggleStage={handleToggleStage}
            onTogglePortrait={handleTogglePortrait}
            onTestSound={() =>
              playSfx('on', { soundOn: state.soundOn, volume: state.volume, skin: state.skin })
            }
            onBuzzSample={() => triggerBuzz(12, !state.hapticOn)}
            onSavePreset={handleSavePreset}
            onApplyPreset={handleApplyPreset}
            onDeletePreset={(index) =>
              setPresets((prev) => prev.filter((_, idx) => idx !== index))
            }
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onReplayTour={() => {
              playUiSfx('ui');
              setSettingsOpen(false);
              setTourOpen(true);
            }}
            onResetAllDefaults={() => {
              handleResetAllDefaults();
              setSettingsOpen(false);
            }}
            isInstalled={pwa.isInstalled}
            onOpenInstall={() => {
              void handleInstallAction();
            }}
          />
        ) : null}

        {builderOpen ? (
          <BoardBuilderModal
            open={builderOpen}
            initialMode={builderMode}
            initialLetters={state.letters}
            initialHidden={state.hiddenTemplate}
            difficulty={state.difficulty}
            onSelectDifficulty={(diff) =>
              setState((prev) => ({ ...prev, difficulty: diff }))
            }
            onClose={() => setBuilderOpen(false)}
            onApplyNew={(nextLetters, hiddenMask) => {
              handleApplyBuilderNew(nextLetters, hiddenMask);
              setBuilderOpen(false);
            }}
            onApplyKeep={(nextLetters, hiddenMask) => {
              handleApplyBuilderKeep(nextLetters, hiddenMask);
              setBuilderOpen(false);
            }}
          />
        ) : null}

        {cropOpen ? (
          <LogoCropModal
            open={cropOpen}
            customLogo={state.customLogo}
            onClose={() => setCropOpen(false)}
            onResetDefault={() => {
              handleSaveLogo('');
              setCropOpen(false);
            }}
            onSaveLogo={(dataUrl) => {
              handleSaveLogo(dataUrl);
              setCropOpen(false);
            }}
          />
        ) : null}

        {audioOpen ? (
          <AudioModal
            open={audioOpen}
            tracks={quranPlayer.tracks}
            activeTrackId={quranPlayer.activeTrackId}
            isPlaying={quranPlayer.isPlaying}
            isLoading={quranPlayer.isLoading}
            errorMsg={quranPlayer.errorMsg}
            volume={quranPlayer.volume}
            currentTime={quranPlayer.currentTime}
            duration={quranPlayer.duration}
            loop={quranPlayer.loop}
            onClose={() => setAudioOpen(false)}
            onSelectTrack={quranPlayer.selectTrack}
            onTogglePlayPause={quranPlayer.togglePlayPause}
            onStopTrack={quranPlayer.stopTrack}
            onSeek={quranPlayer.seek}
            onChangeVolume={quranPlayer.setVolume}
            onToggleLoop={quranPlayer.toggleLoop}
          />
        ) : null}
        {downloadOpen ? (
          <DownloadAppModal
            open={downloadOpen}
            isInstallable={pwa.isInstallable}
            isIOS={pwa.isIOS}
            isIPad={pwa.isIPad}
            isAndroid={pwa.isAndroid}
            onInstall={pwa.install}
            onClose={() => setDownloadOpen(false)}
          />
        ) : null}
        {tourOpen && view === 'board' ? (
          <InteractiveBoardTour
            open={tourOpen && view === 'board'}
            onClose={() => {
              setTourOpen(false);
              try {
                localStorage.setItem('tawla-tour-done-v1', '1');
              } catch {
                // Ignore storage errors
              }
            }}
          />
        ) : null}
      </Suspense>

      <OfflineIndicator visible={!isOnline && offlineDismissed} />
    </>
  );
}
