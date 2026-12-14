import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../../hooks/useBoardGame';
import { LETTERS, N } from '../../types/game';
import {
  createPerCellColors,
  createPerDiscColors,
  createPerLetterColors,
  hexToRgb,
  hslToHex,
  shadeHex,
} from '../colors';
import { extractOptionalFontKeys } from '../fontLoader';
import {
  findMatchingDiscIndex,
  generateHiddenMask,
  generateLetters,
  neighborIndicesOf,
  regionIndexOf,
  regionOf,
  shuffle,
} from '../letters';

describe('letters utilities', () => {
  it('shuffle preserves array elements and length without mutating source', () => {
    const source = [1, 2, 3, 4, 5, 6];
    const result = shuffle(source);
    expect(source).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result).toHaveLength(source.length);
    expect(result.slice().sort((a, b) => a - b)).toEqual(source);
  });

  it.each(['auto', 'easy', 'medium', 'hard'] as const)(
    'generateLetters(%s) returns 72 valid Arabic letters',
    (difficulty) => {
      const board = generateLetters(difficulty);
      expect(board).toHaveLength(N);
      for (const ch of board) {
        expect(LETTERS).toContain(ch);
      }
    }
  );

  it('generateHiddenMask returns exact requested count for every placement mode', () => {
    for (const mode of ['random', 'center', 'edges', 'checker'] as const) {
      const mask = generateHiddenMask(18, mode);
      expect(mask).toHaveLength(N);
      expect(mask.filter(Boolean)).toHaveLength(18);
    }

    expect(generateHiddenMask(-5, 'random').filter(Boolean)).toHaveLength(0);
    expect(generateHiddenMask(200, 'random').filter(Boolean)).toHaveLength(N);
  });

  it('generateHiddenMask preserves manual mask when length matches N', () => {
    const manual = Array.from({ length: N }, (_, i) => i % 5 === 0);
    const out = generateHiddenMask(12, 'manual', manual);
    expect(out).toEqual(manual);
  });

  it('regionOf returns 6 valid cell indices forming a 3x2 block', () => {
    const reg = regionOf(0);
    expect(reg).toEqual([0, 1, 8, 9, 16, 17]);
    expect(regionIndexOf(0)).toBe(0);
    for (let i = 0; i < N; i++) {
      const r = regionOf(i);
      expect(r).toHaveLength(6);
      expect(r).toContain(i);
      expect(regionIndexOf(i)).toBeGreaterThanOrEqual(0);
      expect(regionIndexOf(i)).toBeLessThan(5);
    }
  });

  it('neighborIndicesOf returns valid orthogonal grid neighbors', () => {
    expect(neighborIndicesOf(0)).toEqual([8, 1]);
    expect(neighborIndicesOf(9)).toEqual([1, 17, 8, 10]);
  });

  it('findMatchingDiscIndex matches visible active discs and respects hidden/off discs', () => {
    const letters = ['ا', 'ب', 'ت', 'ا'];
    const off = [true, false, false, false];
    const hidden = [false, true, false, false];

    expect(findMatchingDiscIndex(letters, off, hidden, 'أ')).toBe(3);
    expect(findMatchingDiscIndex(letters, off, hidden, 'ب')).toBe(-1);
    expect(findMatchingDiscIndex(letters, off, hidden, 'ت')).toBe(2);
    expect(findMatchingDiscIndex(letters, off, hidden, 'س')).toBe(-1);
  });
});

describe('color utilities', () => {
  it('hexToRgb parses both 6-digit and 3-digit hex strings', () => {
    expect(hexToRgb('#5a255c')).toEqual({ r: 90, g: 37, b: 92 });
    expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('shadeHex darkens and lightens colors within valid hex bounds', () => {
    expect(shadeHex('#000000', 0.5)).toBe('#808080');
    expect(shadeHex('#ffffff', -0.5)).toBe('#808080');
    expect(shadeHex('#5a255c', 0)).toBe('#5a255c');
  });

  it('hslToHex returns formatted 6-digit hex color', () => {
    expect(hslToHex(0, 100, 50)).toBe('#ff0000');
    expect(hslToHex(120, 100, 50)).toBe('#00ff00');
  });

  it('per-item color generators return N hex colors', () => {
    expect(createPerDiscColors()).toHaveLength(N);
    expect(createPerLetterColors()).toHaveLength(N);
    expect(createPerCellColors('afkar')).toHaveLength(N);
    expect(createPerCellColors('neon')).toHaveLength(N);
  });
});

describe('fontLoader & initial game state', () => {
  it('extractOptionalFontKeys detects optional fonts and ignores eager defaults', () => {
    expect(extractOptionalFontKeys("'Lalezar', 'Cairo', sans-serif")).toEqual([]);
    expect(extractOptionalFontKeys("'Reem Kufi', 'Cairo', sans-serif")).toEqual(['Reem Kufi']);
    expect(extractOptionalFontKeys("'Aref Ruqaa', 'Amiri', serif")).toEqual([
      'Aref Ruqaa',
      'Amiri',
    ]);
  });

  it('createInitialGameState initializes 72 letters and default Arabic titles cleanly', () => {
    const state = createInitialGameState();
    expect(state.letters).toHaveLength(N);
    expect(state.off).toHaveLength(N);
    expect(state.hidden).toHaveLength(N);
    expect(state.titleText).toBe('كون كلماتك');
    expect(state.subText).toBe('الفعالية الأولى');
    expect(state.hiddenCount).toBeGreaterThanOrEqual(1);
    expect(state.hiddenCount).toBeLessThanOrEqual(N);
  });
});
