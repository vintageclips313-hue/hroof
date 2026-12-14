import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  arNumber,
  FONT_KEY,
  GameState,
  HiddenPlacementMode,
  LEGACY_STORAGE_KEY,
  N,
  PRESET_FIELDS,
  PRESETS_KEY,
  PREV_STORAGE_KEY,
  STORAGE_KEY,
  ThemePreset,
} from '../types/game';
import {
  deleteStoredAsset,
  getStoredAsset,
  setStoredAsset,
  StoredCustomFont,
} from '../utils/assetStorage';
import { playSfx, SfxKind, triggerBuzz, updateMasterVolume } from '../utils/audio';
import {
  createPerCellColors,
  createPerDiscColors,
  createPerLetterColors,
} from '../utils/colors';
import {
  animateBoardCompleteShimmer,
  animateFlashRegion,
  animateRestoreDisc,
  animateRevealDisc,
  animateWaveDiscs,
  canWebAnimate,
  launchConfetti,
  prefersReducedMotion,
  spawnFlyingDisc,
  spawnMicroDust,
} from '../utils/effects';
import { ensureFontLoaded } from '../utils/fontLoader';
import {
  findMatchingDiscIndex,
  generateHiddenMask,
  generateLetters,
  neighborIndicesOf,
  regionOf,
  shuffle,
} from '../utils/letters';

export type PendingAnimation =
  | { type: 'restore'; index: number }
  | { type: 'reveal'; index: number }
  | { type: 'wave'; filter?: (i: number) => boolean }
  | { type: 'flip'; moves: { targetIdx: number; oldRect: DOMRect; delay: number; duration: number }[] }
  | null;

export function createDefaultGameState(): GameState {
  return {
    letters: generateLetters('auto'),
    off: new Array(N).fill(false),
    hiddenEnabled: false,
    hiddenCount: 12,
    hiddenMode: 'random',
    hidden: new Array(N).fill(false),
    hiddenTemplate: new Array(N).fill(false),
    hist: [],
    difficulty: 'auto',
    showShuffleBtn: false,
    safeLock: false,
    skin: 'afkar',
    font: "'Lalezar', 'Cairo', sans-serif",
    customFontName: '',
    discSize: 5.9,
    discOffsetY: 0,
    titleText: 'كون كلماتك',
    titleFont: "'Lalezar', 'Cairo', sans-serif",
    titleColor: '',
    titleSize: 1.95,
    subVisible: true,
    subText: 'الفعالية الأولى',
    subFont: "'Cairo', sans-serif",
    subColor: '',
    subSize: 0.88,
    customLogo: '',
    discMode: 'skin',
    discColor: '',
    perDiscColors: createPerDiscColors(),
    letterMode: 'skin',
    letterColor: '',
    perLetterColors: createPerLetterColors(),
    cellMode: 'skin',
    cellSingle: '#e9dcc7',
    cellRegions: ['#f2ccd8', '#f0d4bd', '#dac7eb', '#c3dfd3', '#ecdba8'],
    perCellColors: createPerCellColors('afkar'),
    pageBg: '',
    pageBgImg: '',
    pageBgDim: 25,
    soundOn: true,
    volume: 85,
    hapticOn: true,
  };
}

export function createInitialGameState(): GameState {
  const base: GameState = {
    ...createDefaultGameState(),
    letters: [],
  };

  try {
    const rawV4 = localStorage.getItem(STORAGE_KEY);
    const rawLegacy = !rawV4
      ? localStorage.getItem(PREV_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
      : null;
    const raw = rawV4 || rawLegacy;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      if (
        parsed &&
        Array.isArray(parsed.letters) &&
        parsed.letters.length === N &&
        Array.isArray(parsed.off) &&
        parsed.off.length === N
      ) {
        (Object.keys(base) as (keyof GameState)[]).forEach((k) => {
          if (parsed[k] !== undefined) {
            (base as unknown as Record<string, unknown>)[k] = parsed[k];
          }
        });
        if (!rawV4) {
          if (!base.titleText || base.titleText === 'مسابقة') {
            base.titleText = 'كون كلماتك';
          }
          if (!base.subText || base.subText === 'المسابقة الأولى') {
            base.subText = 'الفعالية الأولى';
          }
        }
      }
    }
  } catch {
    // Fallback to fresh board on corrupt storage
  }

  if (base.letters.length !== N) {
    base.letters = generateLetters('auto');
    base.off = new Array(N).fill(false);
  }
  if (!Array.isArray(base.perDiscColors) || base.perDiscColors.length !== N) {
    base.perDiscColors = createPerDiscColors();
  }
  if (!Array.isArray(base.perLetterColors) || base.perLetterColors.length !== N) {
    base.perLetterColors = createPerLetterColors();
  }
  if (!Array.isArray(base.perCellColors) || base.perCellColors.length !== N) {
    base.perCellColors = createPerCellColors(base.skin);
  }
  if (!Array.isArray(base.hidden) || base.hidden.length !== N) {
    base.hidden = new Array(N).fill(false);
  }
  if (!Array.isArray(base.hiddenTemplate) || base.hiddenTemplate.length !== N) {
    base.hiddenTemplate = new Array(N).fill(false);
  }
  if (typeof base.hiddenCount !== 'number' || Number.isNaN(base.hiddenCount)) {
    base.hiddenCount = 12;
  } else {
    base.hiddenCount = Math.max(1, Math.min(N, Math.round(base.hiddenCount)));
  }

  return base;
}

function loadSavedPresets(): ThemePreset[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useBoardGame() {
  const [state, setState] = useState<GameState>(createInitialGameState);
  const [presets, setPresets] = useState<ThemePreset[]>(loadSavedPresets);
  const [fontStatusMsg, setFontStatusMsg] = useState<string>('');
  const [assetsReady, setAssetsReady] = useState(false);

  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const discRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastDiscRef = useRef<HTMLDivElement | null>(null);
  const woodRef = useRef<HTMLDivElement | null>(null);
  const pendingAnimRef = useRef<PendingAnimation>(null);
  const timeoutsRef = useRef<number[]>([]);

  const registerFontBuffer = useCallback(
    async (buf: ArrayBuffer, fileName: string, shouldSave: boolean) => {
      const face = new FontFace('UserCustomFont', buf);
      const loaded = await face.load();
      document.fonts.add(loaded);
      setState((prev) => ({
        ...prev,
        font: "'UserCustomFont', 'Cairo', sans-serif",
        customFontName: fileName,
      }));
      if (shouldSave) {
        await setStoredAsset<StoredCustomFont>('customFont', { name: fileName, buffer: buf });
        try {
          localStorage.removeItem(FONT_KEY);
        } catch {
          // Ignore storage cleanup error
        }
        setFontStatusMsg('');
      }
    },
    []
  );

  // Hydrate large binary/image assets from IndexedDB & migrate any legacy localStorage entries
  useEffect(() => {
    let active = true;

    async function hydrateLargeAssets() {
      try {
        const [idbLogo, idbBg, idbFont] = await Promise.all([
          getStoredAsset<string>('customLogo'),
          getStoredAsset<string>('pageBgImg'),
          getStoredAsset<StoredCustomFont>('customFont'),
        ]);

        if (!active) return;

        // Migrate inline customLogo/pageBgImg if still stored in state from older versions
        if (!idbLogo && state.customLogo) {
          await setStoredAsset('customLogo', state.customLogo);
        }
        if (!idbBg && state.pageBgImg) {
          await setStoredAsset('pageBgImg', state.pageBgImg);
        }

        const resolvedLogo = idbLogo || state.customLogo;
        const resolvedBg = idbBg || state.pageBgImg;

        if (resolvedLogo || resolvedBg) {
          setState((prev) => ({
            ...prev,
            customLogo: resolvedLogo || prev.customLogo,
            pageBgImg: resolvedBg || prev.pageBgImg,
          }));
        }

        // Hydrate custom font from IndexedDB or migrate legacy base64 localStorage entry
        if (idbFont?.buffer && idbFont?.name && state.customFontName) {
          await registerFontBuffer(idbFont.buffer, idbFont.name, false).catch(() => {
            if (active) setState((prev) => ({ ...prev, customFontName: '' }));
          });
        } else {
          const savedRaw = localStorage.getItem(FONT_KEY);
          if (savedRaw) {
            const savedFont = JSON.parse(savedRaw) as { name?: string; b64?: string };
            if (savedFont?.b64 && savedFont?.name && state.customFontName) {
              const bin = atob(savedFont.b64);
              const bytes = new Uint8Array(bin.length);
              for (let bi = 0; bi < bin.length; bi++) bytes[bi] = bin.charCodeAt(bi);
              await setStoredAsset<StoredCustomFont>('customFont', {
                name: savedFont.name,
                buffer: bytes.buffer,
              });
              localStorage.removeItem(FONT_KEY);
              await registerFontBuffer(bytes.buffer, savedFont.name, false).catch(() => {
                if (active) setState((prev) => ({ ...prev, customFontName: '' }));
              });
            }
          }
        }
      } catch {
        // Ignore hydration errors
      } finally {
        if (active) setAssetsReady(true);
      }
    }

    void hydrateLargeAssets();

    const timers = timeoutsRef.current;
    return () => {
      active = false;
      timers.forEach((id) => window.clearTimeout(id));
    };
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load selected Google Fonts dynamically on demand
  useEffect(() => {
    ensureFontLoaded(state.font);
    ensureFontLoaded(state.titleFont);
    ensureFontLoaded(state.subFont);
  }, [state.font, state.titleFont, state.subFont]);

  // Persist lightweight state to localStorage with debounce (large images stay in IndexedDB)
  useEffect(() => {
    const tid = window.setTimeout(() => {
      try {
        const lightweight: GameState = {
          ...state,
          customLogo: '',
          pageBgImg: '',
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
      } catch {
        // Ignore quota exceeded
      }
    }, 220);

    return () => window.clearTimeout(tid);
  }, [state]);

  // Persist presets to localStorage (debounced)
  useEffect(() => {
    const tid = window.setTimeout(() => {
      try {
        localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
      } catch {
        // Ignore quota exceeded
      }
    }, 220);
    return () => window.clearTimeout(tid);
  }, [presets]);

  // Update master Web Audio gain
  useEffect(() => {
    updateMasterVolume(state.volume);
  }, [state.volume]);

  // Play crisp lock sound when Safe Lock is toggled
  const safeLockMountedRef = useRef(false);
  useEffect(() => {
    if (!safeLockMountedRef.current) {
      safeLockMountedRef.current = true;
      return;
    }
    playSfx('lock', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
    // Trigger only when safeLock itself changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.safeLock]);

  // Update font status message when customFontName changes
  useEffect(() => {
    if (state.customFontName) {
      setFontStatusMsg(`الخط المرفوع النشط: ${state.customFontName}`);
    } else if (fontStatusMsg.startsWith('الخط المرفوع النشط:')) {
      setFontStatusMsg('');
    }
  }, [state.customFontName, fontStatusMsg]);

  // Execute post-render Web Animations (FLIP, restore bounce, wave)
  useLayoutEffect(() => {
    const anim = pendingAnimRef.current;
    if (!anim) return;
    pendingAnimRef.current = null;

    if (anim.type === 'restore') {
      animateRestoreDisc(discRefs.current[anim.index]);
    } else if (anim.type === 'reveal') {
      animateRevealDisc(discRefs.current[anim.index]);
    } else if (anim.type === 'wave') {
      animateWaveDiscs(discRefs.current, anim.filter);
    } else if (anim.type === 'flip' && canWebAnimate() && !prefersReducedMotion()) {
      anim.moves.forEach(({ targetIdx, oldRect, delay, duration }) => {
        const el = discRefs.current[targetIdx];
        if (!el) return;
        const newRect = el.getBoundingClientRect();
        const dx = oldRect.left - newRect.left;
        const dy = oldRect.top - newRect.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate(
            [
              { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)` },
              { transform: 'translate3d(0,-2px,0)' },
            ],
            { duration, delay, easing: 'cubic-bezier(.22,.88,.32,1)' }
          );
        }
      });
    }
  });

  const leftCount = useMemo(() => {
    let n = 0;
    for (let i = 0; i < N; i++) if (!state.off[i]) n++;
    return n;
  }, [state.off]);

  const canCompact = useMemo(() => {
    if (leftCount === 0 || leftCount === N) return false;
    for (let i = 0; i < leftCount; i++) {
      if (state.off[i]) return true;
    }
    return false;
  }, [leftCount, state.off]);

  const lastIdx = useMemo(() => {
    for (let k = state.hist.length - 1; k >= 0; k--) {
      const entry = state.hist[k];
      if (typeof entry === 'number' && state.off[entry]) return entry;
    }
    return -1;
  }, [state.hist, state.off]);

  const lastLetter = lastIdx >= 0 ? state.letters[lastIdx] : '';

  const triggerEntranceWave = useCallback(() => {
    animateWaveDiscs(discRefs.current, (i) => !state.off[i]);
  }, [state.off]);

  const applyToggle = useCallback(
    (i: number, pushHistory: boolean) => {
      const wasOff = !!state.off[i];
      const isHidden = !wasOff && !!state.hidden[i];

      if (isHidden) {
        const nextHidden = state.hidden.slice();
        nextHidden[i] = false;
        const nextHist = pushHistory
          ? [...state.hist, { type: 'reveal' as const, index: i }]
          : state.hist.slice(0, -1);

        pendingAnimRef.current = { type: 'reveal', index: i };
        setState((prev) => ({
          ...prev,
          hidden: nextHidden,
          hist: nextHist,
        }));
        triggerBuzz(10, state.hapticOn);
        playSfx('reveal', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
        return;
      }

      if (!wasOff) {
        const targetEl = lastDiscRef.current;
        spawnFlyingDisc(discRefs.current[i], state.letters[i], targetEl, () => {
          if (targetEl && canWebAnimate() && !prefersReducedMotion()) {
            targetEl.animate(
              [
                { transform: 'scale(1)' },
                { transform: 'scale(1.16)', offset: 0.42 },
                { transform: 'scale(1)' },
              ],
              { duration: 220, easing: 'cubic-bezier(.22,.85,.35,1)' }
            );
          }
        });
        const neighbors = neighborIndicesOf(i).map((idx) => cellRefs.current[idx]);
        spawnMicroDust(cellRefs.current[i], state.skin, neighbors);
        triggerBuzz(12, state.hapticOn);
      } else {
        pendingAnimRef.current = { type: 'restore', index: i };
      }

      const nextOff = state.off.slice();
      nextOff[i] = !wasOff;
      const nextHist = pushHistory ? [...state.hist, i] : state.hist.slice(0, -1);

      setState((prev) => ({
        ...prev,
        off: nextOff,
        hist: nextHist,
      }));

      if (wasOff) {
        triggerBuzz([10, 25, 14], state.hapticOn);
        playSfx(pushHistory ? 'on' : 'undo', {
          soundOn: state.soundOn,
          volume: state.volume,
          skin: state.skin,
        });
      } else {
        const reg = regionOf(i);
        const cleared = reg.every((j) => nextOff[j]);
        const remainingAfter = nextOff.filter((v) => !v).length;

        playSfx('off', {
          soundOn: state.soundOn,
          volume: state.volume,
          skin: state.skin,
          comboProgress: 1 - remainingAfter / N,
        });

        if (remainingAfter === 0) {
          triggerBuzz([20, 40, 20, 40, 35], state.hapticOn);
          const tid = window.setTimeout(() => {
            playSfx('done', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
            animateBoardCompleteShimmer(woodRef.current);
            launchConfetti(state.skin);
          }, 300);
          timeoutsRef.current.push(tid);
        } else if (cleared) {
          triggerBuzz([15, 30, 20], state.hapticOn);
          const tid = window.setTimeout(() => {
            playSfx('region', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
            animateFlashRegion(cellRefs.current, reg);
          }, 200);
          timeoutsRef.current.push(tid);
        }
      }
    },
    [state.off, state.hidden, state.letters, state.skin, state.hapticOn, state.hist, state.soundOn, state.volume]
  );

  const handleToggleLetterByKey = useCallback(
    (rawKey: string): boolean => {
      const idx = findMatchingDiscIndex(state.letters, state.off, state.hidden, rawKey);
      if (idx >= 0) {
        applyToggle(idx, true);
        return true;
      }
      return false;
    },
    [state.letters, state.off, state.hidden, applyToggle]
  );

  const playUiSfx = useCallback(
    (kind: SfxKind = 'ui') => {
      playSfx(kind, { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
    },
    [state.soundOn, state.volume, state.skin]
  );

  function handleCompact() {
    if (!canCompact) return;
    const oldRects: Record<number, DOMRect> = {};
    const kept: number[] = [];
    const removed: number[] = [];
    for (let i = 0; i < N; i++) {
      const discEl = discRefs.current[i];
      if (!state.off[i] && discEl) {
        oldRects[i] = discEl.getBoundingClientRect();
        kept.push(i);
      } else {
        removed.push(i);
      }
    }

    const snap = {
      type: 'compact' as const,
      letters: state.letters.slice(),
      off: state.off.slice(),
      hidden: state.hidden.slice(),
      perDiscColors: state.perDiscColors.slice(),
      perLetterColors: state.perLetterColors.slice(),
    };

    const newOrder = kept.concat(removed);
    const nextLetters: string[] = [];
    const nextOff: boolean[] = [];
    const nextHidden: boolean[] = [];
    const nextDCol: string[] = [];
    const nextLCol: string[] = [];
    for (let k = 0; k < N; k++) {
      const src = newOrder[k];
      nextLetters.push(state.letters[src]);
      nextOff.push(k >= kept.length);
      nextHidden.push(k >= kept.length ? false : !!state.hidden[src]);
      nextDCol.push(state.perDiscColors[src]);
      nextLCol.push(state.perLetterColors[src]);
    }

    pendingAnimRef.current = {
      type: 'flip',
      moves: kept.map((srcIdx, k) => ({
        targetIdx: k,
        oldRect: oldRects[srcIdx],
        delay: k * 5,
        duration: 400,
      })),
    };

    setState((prev) => ({
      ...prev,
      letters: nextLetters,
      off: nextOff,
      hidden: nextHidden,
      perDiscColors: nextDCol,
      perLetterColors: nextLCol,
      hist: [...prev.hist, snap],
    }));

    triggerBuzz([10, 20, 12, 20, 18], state.hapticOn);
    playSfx('gather', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleShuffleRemaining() {
    if (leftCount <= 1) return;
    const oldRects: Record<number, DOMRect> = {};
    const kept: number[] = [];
    for (let i = 0; i < N; i++) {
      const discEl = discRefs.current[i];
      if (!state.off[i] && discEl) {
        oldRects[i] = discEl.getBoundingClientRect();
        kept.push(i);
      }
    }

    const snap = {
      type: 'compact' as const,
      letters: state.letters.slice(),
      off: state.off.slice(),
      hidden: state.hidden.slice(),
      perDiscColors: state.perDiscColors.slice(),
      perLetterColors: state.perLetterColors.slice(),
    };

    const shuffled = shuffle(kept);
    const nextLetters = state.letters.slice();
    const nextHidden = state.hidden.slice();
    const nextDCol = state.perDiscColors.slice();
    const nextLCol = state.perLetterColors.slice();
    for (let k = 0; k < kept.length; k++) {
      const dst = kept[k];
      const src = shuffled[k];
      nextLetters[dst] = state.letters[src];
      nextHidden[dst] = !!state.hidden[src];
      nextDCol[dst] = state.perDiscColors[src];
      nextLCol[dst] = state.perLetterColors[src];
    }

    pendingAnimRef.current = {
      type: 'flip',
      moves: kept.map((dst, k) => ({
        targetIdx: dst,
        oldRect: oldRects[shuffled[k]],
        delay: k * 4,
        duration: 400,
      })),
    };

    setState((prev) => ({
      ...prev,
      letters: nextLetters,
      hidden: nextHidden,
      perDiscColors: nextDCol,
      perLetterColors: nextLCol,
      hist: [...prev.hist, snap],
    }));

    triggerBuzz([10, 20, 14], state.hapticOn);
    playSfx('gather', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleUndo() {
    if (!state.hist.length) return;
    const entry = state.hist[state.hist.length - 1];
    if (typeof entry === 'number') {
      applyToggle(entry, false);
    } else if (entry && entry.type === 'reveal') {
      const nextHidden = state.hidden.slice();
      nextHidden[entry.index] = true;
      pendingAnimRef.current = { type: 'reveal', index: entry.index };
      setState((prev) => ({
        ...prev,
        hidden: nextHidden,
        hist: prev.hist.slice(0, -1),
      }));
      triggerBuzz(10, state.hapticOn);
      playSfx('undo', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
    } else if (entry && entry.type === 'compact') {
      const currentKeptRects: DOMRect[] = [];
      for (let i = 0; i < N; i++) {
        const discEl = discRefs.current[i];
        if (!state.off[i] && discEl) currentKeptRects.push(discEl.getBoundingClientRect());
      }

      const moves: { targetIdx: number; oldRect: DOMRect; delay: number; duration: number }[] = [];
      let ptr = 0;
      for (let i = 0; i < N; i++) {
        if (!entry.off[i] && ptr < currentKeptRects.length) {
          moves.push({
            targetIdx: i,
            oldRect: currentKeptRects[ptr++],
            delay: 0,
            duration: 380,
          });
        }
      }
      pendingAnimRef.current = { type: 'flip', moves };

      setState((prev) => ({
        ...prev,
        letters: entry.letters,
        off: entry.off,
        hidden:
          Array.isArray(entry.hidden) && entry.hidden.length === N ? entry.hidden : prev.hidden,
        perDiscColors: entry.perDiscColors,
        perLetterColors: entry.perLetterColors,
        hist: prev.hist.slice(0, -1),
      }));

      triggerBuzz(12, state.hapticOn);
      playSfx('undo', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
    }
  }

  function handleReset() {
    const was = state.off.slice();
    pendingAnimRef.current = { type: 'wave', filter: (i) => was[i] };
    setState((prev) => ({
      ...prev,
      off: new Array(N).fill(false),
      hidden: prev.hiddenEnabled ? prev.hiddenTemplate.slice() : new Array(N).fill(false),
      hist: [],
    }));
    triggerBuzz(15, state.hapticOn);
    playSfx('on', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleFreshBoard() {
    pendingAnimRef.current = { type: 'wave' };
    setState((prev) => {
      const nextTemplate =
        prev.hiddenMode === 'manual'
          ? prev.hiddenTemplate.slice()
          : generateHiddenMask(prev.hiddenCount, prev.hiddenMode);
      return {
        ...prev,
        letters: generateLetters(prev.difficulty),
        off: new Array(N).fill(false),
        hiddenTemplate: nextTemplate,
        hidden: prev.hiddenEnabled ? nextTemplate.slice() : new Array(N).fill(false),
        hist: [],
        perDiscColors: prev.discMode === 'multi' ? createPerDiscColors() : prev.perDiscColors,
        perLetterColors: prev.letterMode === 'multi' ? createPerLetterColors() : prev.perLetterColors,
      };
    });
    triggerBuzz(15, state.hapticOn);
    playSfx('on', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleUploadFont(file: File) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result instanceof ArrayBuffer) {
        registerFontBuffer(ev.target.result, file.name, true).catch(() => {
          setFontStatusMsg('تعذّر قراءة ملف الخط. تأكد أنه بصيغة TTF أو OTF أو WOFF2.');
        });
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function handleSelectPresetFont(fontCss: string) {
    ensureFontLoaded(fontCss);
    void deleteStoredAsset('customFont');
    try {
      localStorage.removeItem(FONT_KEY);
    } catch {
      // Ignore
    }
    setFontStatusMsg('');
    setState((prev) => ({ ...prev, font: fontCss, customFontName: '' }));
  }

  function handleSaveLogo(dataUrl: string) {
    if (dataUrl) void setStoredAsset('customLogo', dataUrl);
    else void deleteStoredAsset('customLogo');
    setState((prev) => ({ ...prev, customLogo: dataUrl }));
  }

  function handleUploadBgImage(file: File) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height);
        const dataUrl = cv.toDataURL('image/webp', 0.84);
        void setStoredAsset('pageBgImg', dataUrl);
        setState((prev) => ({ ...prev, pageBgImg: dataUrl }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleClearPageBg() {
    void deleteStoredAsset('pageBgImg');
    setState((prev) => ({ ...prev, pageBgImg: '', pageBg: '' }));
  }

  function handleExportBackup() {
    const payload = { state, presets };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tawla-backup.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleImportBackup(file: File) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        if (typeof ev.target?.result !== 'string') return;
        const parsed = JSON.parse(ev.target.result) as {
          state?: Partial<GameState>;
          presets?: ThemePreset[];
        };
        if (parsed?.state && Array.isArray(parsed.state.letters) && parsed.state.letters.length === N) {
          if (parsed.state.customLogo) {
            void setStoredAsset('customLogo', parsed.state.customLogo);
          } else {
            void deleteStoredAsset('customLogo');
          }
          if (parsed.state.pageBgImg) {
            void setStoredAsset('pageBgImg', parsed.state.pageBgImg);
          } else {
            void deleteStoredAsset('pageBgImg');
          }

          setState((prev) => {
            const next = { ...prev };
            (Object.keys(prev) as (keyof GameState)[]).forEach((k) => {
              if (parsed.state?.[k] !== undefined) {
                (next as unknown as Record<string, unknown>)[k] = parsed.state[k];
              }
            });
            if (!Array.isArray(next.hidden) || next.hidden.length !== N) {
              next.hidden = new Array(N).fill(false);
            }
            if (!Array.isArray(next.hiddenTemplate) || next.hiddenTemplate.length !== N) {
              next.hiddenTemplate = new Array(N).fill(false);
            }
            return next;
          });
          if (Array.isArray(parsed.presets)) {
            setPresets(parsed.presets);
          }
        }
      } catch {
        // Ignore invalid backup file
      }
    };
    reader.readAsText(file);
  }

  function handleToggleHiddenEnabled() {
    setState((prev) => {
      const nextEnabled = !prev.hiddenEnabled;
      if (!nextEnabled) {
        return {
          ...prev,
          hiddenEnabled: false,
          hidden: new Array(N).fill(false),
        };
      }
      const hasTemplate = prev.hiddenTemplate.some(Boolean);
      const nextTemplate =
        prev.hiddenMode === 'manual' && hasTemplate
          ? prev.hiddenTemplate.slice()
          : generateHiddenMask(prev.hiddenCount, prev.hiddenMode, prev.hiddenTemplate);
      return {
        ...prev,
        hiddenEnabled: true,
        hiddenTemplate: nextTemplate,
        hidden: nextTemplate.map((v, idx) => (prev.off[idx] ? false : v)),
      };
    });
    triggerBuzz(12, state.hapticOn);
    playSfx('reveal', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleChangeHiddenCount(count: number) {
    const clamped = Math.max(1, Math.min(N, Math.round(count)));
    setState((prev) => {
      const nextMode = prev.hiddenMode === 'manual' ? 'random' : prev.hiddenMode;
      const nextTemplate = generateHiddenMask(clamped, nextMode);
      return {
        ...prev,
        hiddenCount: clamped,
        hiddenMode: nextMode,
        hiddenTemplate: nextTemplate,
        hidden: prev.hiddenEnabled
          ? nextTemplate.map((v, idx) => (prev.off[idx] ? false : v))
          : prev.hidden,
      };
    });
  }

  function handleSelectHiddenMode(mode: HiddenPlacementMode) {
    setState((prev) => {
      if (mode === 'manual') {
        return {
          ...prev,
          hiddenMode: 'manual',
        };
      }
      const nextTemplate = generateHiddenMask(prev.hiddenCount, mode);
      return {
        ...prev,
        hiddenMode: mode,
        hiddenTemplate: nextTemplate,
        hidden: prev.hiddenEnabled
          ? nextTemplate.map((v, idx) => (prev.off[idx] ? false : v))
          : prev.hidden,
      };
    });
    triggerBuzz(10, state.hapticOn);
  }

  function handleRegenerateHidden() {
    setState((prev) => {
      const mode = prev.hiddenMode === 'manual' ? 'random' : prev.hiddenMode;
      const nextTemplate = generateHiddenMask(prev.hiddenCount, mode);
      return {
        ...prev,
        hiddenEnabled: true,
        hiddenMode: mode,
        hiddenTemplate: nextTemplate,
        hidden: nextTemplate.map((v, idx) => (prev.off[idx] ? false : v)),
      };
    });
    triggerBuzz(12, state.hapticOn);
    playSfx('reveal', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleRevealAllHidden() {
    setState((prev) => ({
      ...prev,
      hidden: new Array(N).fill(false),
    }));
    triggerBuzz([10, 20, 14], state.hapticOn);
    playSfx('reveal', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleSavePreset(rawName: string) {
    const name = rawName.trim() || `تنسيق ${arNumber.format(presets.length + 1)}`;
    const snap: Partial<GameState> = {};
    PRESET_FIELDS.forEach((f) => {
      (snap as unknown as Record<string, unknown>)[f] = state[f];
    });
    setPresets((prev) => [{ name, data: snap }, ...prev]);
  }

  function handleApplyPreset(preset: ThemePreset) {
    if (preset.data.customLogo !== undefined) {
      if (preset.data.customLogo) void setStoredAsset('customLogo', preset.data.customLogo);
      else void deleteStoredAsset('customLogo');
    }
    if (preset.data.pageBgImg !== undefined) {
      if (preset.data.pageBgImg) void setStoredAsset('pageBgImg', preset.data.pageBgImg);
      else void deleteStoredAsset('pageBgImg');
    }

    setState((prev) => {
      const next = { ...prev };
      PRESET_FIELDS.forEach((f) => {
        if (preset.data[f] !== undefined) {
          (next as unknown as Record<string, unknown>)[f] = preset.data[f];
        }
      });
      return next;
    });
  }

  function handleApplyBuilderNew(nextLetters: string[], hiddenMask: boolean[]) {
    pendingAnimRef.current = { type: 'wave' };
    setState((prev) => {
      const hasHidden = hiddenMask.some(Boolean);
      const hiddenChanged = hiddenMask.some((v, idx) => v !== !!prev.hiddenTemplate[idx]);
      const nextEnabled = hiddenChanged ? hasHidden : prev.hiddenEnabled;
      const nextCount = hasHidden ? hiddenMask.filter(Boolean).length : prev.hiddenCount;
      return {
        ...prev,
        letters: nextLetters,
        off: new Array(N).fill(false),
        hiddenEnabled: nextEnabled,
        hiddenMode: hiddenChanged ? 'manual' : prev.hiddenMode,
        hiddenCount: nextCount,
        hiddenTemplate: hiddenMask.slice(),
        hidden: nextEnabled ? hiddenMask.slice() : new Array(N).fill(false),
        hist: [],
      };
    });
    triggerBuzz(15, state.hapticOn);
    playSfx('on', { soundOn: state.soundOn, volume: state.volume, skin: state.skin });
  }

  function handleApplyBuilderKeep(nextLetters: string[], hiddenMask: boolean[]) {
    setState((prev) => {
      const hasHidden = hiddenMask.some(Boolean);
      const hiddenChanged = hiddenMask.some((v, idx) => v !== !!prev.hiddenTemplate[idx]);
      const nextEnabled = hiddenChanged ? hasHidden : prev.hiddenEnabled;
      const nextCount = hasHidden ? hiddenMask.filter(Boolean).length : prev.hiddenCount;
      return {
        ...prev,
        letters: nextLetters,
        hiddenEnabled: nextEnabled,
        hiddenMode: hiddenChanged ? 'manual' : prev.hiddenMode,
        hiddenCount: nextCount,
        hiddenTemplate: hiddenMask.slice(),
        hidden: nextEnabled
          ? hiddenMask.map((v, idx) => (prev.off[idx] ? false : v))
          : new Array(N).fill(false),
      };
    });
    triggerBuzz(12, state.hapticOn);
  }

  function handleResetAllDefaults() {
    void deleteStoredAsset('customLogo');
    void deleteStoredAsset('pageBgImg');
    void deleteStoredAsset('customFont');
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(PREV_STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(FONT_KEY);
    } catch {
      // Ignore storage errors
    }
    setFontStatusMsg('');
    pendingAnimRef.current = { type: 'wave' };
    const next = createDefaultGameState();
    setState(next);
    triggerBuzz([12, 24, 14], next.hapticOn);
    playSfx('on', { soundOn: next.soundOn, volume: next.volume, skin: next.skin });
  }

  return {
    state,
    setState,
    presets,
    setPresets,
    fontStatusMsg,
    assetsReady,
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
  };
}
