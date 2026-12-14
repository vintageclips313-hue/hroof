import { COLS, Difficulty, HiddenPlacementMode, LETTERS, N, ROWS } from '../types/game';

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

export function generateLetters(diff: Difficulty = 'auto'): string[] {
  let pool: string[] = [];
  const counts: Record<string, number> = {};
  const weighted: string[] = [];
  const maxMap: Record<string, number> = {};
  LETTERS.forEach((c) => {
    counts[c] = 0;
  });

  if (diff === 'easy') {
    const easyW: Record<string, number> = {
      'ا': 7, 'ل': 6, 'م': 5, 'ن': 5, 'ر': 5, 'ب': 4, 'ت': 4, 'س': 4,
      'ع': 4, 'ي': 4, 'و': 4, 'ك': 3, 'ف': 3, 'د': 3, 'ح': 3, 'ق': 3,
      'ه': 3, 'ج': 2, 'ش': 2, 'ص': 2,
    };
    const rareEasy = shuffle(['خ', 'ز', 'ط', 'غ', 'ض', 'ث', 'ذ', 'ظ']).slice(0, 4);
    Object.keys(easyW).forEach((c) => {
      pool.push(c);
      counts[c] = 1;
      maxMap[c] = easyW[c] >= 5 ? 6 : 4;
      for (let i = 0; i < easyW[c]; i++) weighted.push(c);
    });
    rareEasy.forEach((c) => {
      pool.push(c);
      counts[c] = 1;
      maxMap[c] = 1;
    });
  } else if (diff === 'medium') {
    const medW: Record<string, number> = {
      'ا': 4, 'ل': 3, 'ن': 3, 'م': 3, 'ب': 3, 'ر': 3, 'ت': 2, 'س': 2,
      'ع': 2, 'ي': 2, 'و': 2, 'د': 2, 'ح': 2, 'ف': 2, 'ك': 2, 'ق': 2,
      'ج': 2, 'ش': 2, 'ص': 2, 'ه': 2, 'خ': 1, 'ز': 1, 'ط': 1, 'غ': 1,
    };
    pool = LETTERS.slice();
    pool.forEach((c) => {
      counts[c] = 1;
      maxMap[c] = 4;
    });
    Object.keys(medW).forEach((c) => {
      for (let i = 0; i < medW[c]; i++) weighted.push(c);
    });
  } else if (diff === 'hard') {
    const hardW: Record<string, number> = {
      'ظ': 5, 'ذ': 5, 'ض': 5, 'ث': 5, 'غ': 5, 'ط': 5, 'خ': 4, 'ز': 4,
      'ص': 4, 'ش': 4, 'ج': 3, 'ق': 3, 'ك': 2, 'ف': 2, 'ح': 2, 'ع': 2, 'ه': 2, 'د': 2,
    };
    const scarce = ['ا', 'ل', 'م', 'ن', 'ي', 'و', 'ب', 'ت', 'ر', 'س'];
    pool = LETTERS.slice();
    pool.forEach((c) => {
      counts[c] = 1;
      maxMap[c] = scarce.indexOf(c) >= 0 ? 2 : 5;
    });
    Object.keys(hardW).forEach((c) => {
      for (let i = 0; i < hardW[c]; i++) weighted.push(c);
    });
  } else {
    const autoW: Record<string, number> = {
      'ا': 4, 'ل': 3, 'ن': 3, 'م': 3, 'ي': 3, 'و': 2, 'ر': 2, 'ب': 2, 'ع': 2, 'ت': 2,
      'ه': 2, 'س': 2, 'د': 2, 'ح': 2, 'ك': 1, 'ف': 1, 'ق': 1, 'ش': 1, 'ج': 1, 'ص': 1,
    };
    pool = LETTERS.slice();
    pool.forEach((c) => {
      counts[c] = 1;
      maxMap[c] = 4;
    });
    Object.keys(autoW).forEach((c) => {
      for (let i = 0; i < autoW[c]; i++) weighted.push(c);
    });
  }

  let guard = 0;
  while (pool.length < N && guard++ < 2500) {
    const c = weighted[Math.floor(Math.random() * weighted.length)];
    if (counts[c] >= (maxMap[c] || 4)) continue;
    counts[c]++;
    pool.push(c);
  }
  while (pool.length < N) {
    pool.push(LETTERS[Math.floor(Math.random() * LETTERS.length)]);
  }
  return shuffle(pool);
}

export function generateHiddenMask(
  count: number,
  mode: HiddenPlacementMode,
  existing?: boolean[]
): boolean[] {
  const clamped = Math.max(0, Math.min(N, Math.round(count)));
  const mask = new Array<boolean>(N).fill(false);
  if (clamped === 0) return mask;

  if (mode === 'manual' && Array.isArray(existing) && existing.length === N) {
    return existing.map(Boolean);
  }

  const indices = Array.from({ length: N }, (_, i) => i);

  if (mode === 'center') {
    const cr = (ROWS - 1) / 2;
    const cc = (COLS - 1) / 2;
    const scored = indices.map((i) => {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const dist = Math.hypot(r - cr, c - cc);
      return { i, dist, jitter: Math.random() * 0.35 };
    });
    scored.sort((a, b) => a.dist + a.jitter - (b.dist + b.jitter));
    for (let k = 0; k < clamped; k++) mask[scored[k].i] = true;
    return mask;
  }

  if (mode === 'edges') {
    const scored = indices.map((i) => {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const edgeDist = Math.min(r, ROWS - 1 - r, c, COLS - 1 - c);
      return { i, edgeDist, jitter: Math.random() * 0.45 };
    });
    scored.sort((a, b) => a.edgeDist + a.jitter - (b.edgeDist + b.jitter));
    for (let k = 0; k < clamped; k++) mask[scored[k].i] = true;
    return mask;
  }

  if (mode === 'checker') {
    const even: number[] = [];
    const odd: number[] = [];
    indices.forEach((i) => {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      if ((r + c) % 2 === 0) even.push(i);
      else odd.push(i);
    });
    const order = even.concat(shuffle(odd));
    for (let k = 0; k < clamped; k++) mask[order[k]] = true;
    return mask;
  }

  const shuffled = shuffle(indices);
  for (let k = 0; k < clamped; k++) mask[shuffled[k]] = true;
  return mask;
}

export function regionOf(i: number): number[] {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const r0 = Math.floor(r / 3) * 3;
  const c0 = Math.floor(c / 2) * 2;
  const out: number[] = [];
  for (let rr = r0; rr < r0 + 3; rr++) {
    for (let cc = c0; cc < c0 + 2; cc++) {
      out.push(rr * COLS + cc);
    }
  }
  return out;
}

export function regionIndexOf(i: number): number {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return (Math.floor(r / 3) * 2 + Math.floor(c / 2)) % 5;
}

export function neighborIndicesOf(i: number): number[] {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * COLS + c);
  if (r < ROWS - 1) out.push((r + 1) * COLS + c);
  if (c > 0) out.push(r * COLS + (c - 1));
  if (c < COLS - 1) out.push(r * COLS + (c + 1));
  return out;
}

export function normalizeArabicKey(ch: string): string {
  const trimmed = ch.trim();
  if (trimmed === 'أ' || trimmed === 'إ' || trimmed === 'آ') return 'ا';
  if (trimmed === 'ى') return 'ي';
  if (trimmed === 'ة') return 'ه';
  return trimmed;
}

export function findMatchingDiscIndex(
  letters: string[],
  off: boolean[],
  hidden: boolean[],
  rawKey: string
): number {
  const key = rawKey.trim();
  if (!key) return -1;

  for (let i = 0; i < letters.length; i++) {
    if (!off[i] && !hidden[i] && letters[i] === key) {
      return i;
    }
  }

  const normKey = normalizeArabicKey(key);
  for (let i = 0; i < letters.length; i++) {
    if (!off[i] && !hidden[i] && normalizeArabicKey(letters[i]) === normKey) {
      return i;
    }
  }

  return -1;
}
