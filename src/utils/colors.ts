import { N, SkinId } from '../types/game';

export function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const col = lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return Math.round(255 * col)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function shadeHex(hex: string, amt: number): string {
  const c = hexToRgb(hex);
  const t = amt >= 0 ? 255 : 0;
  const p = Math.abs(amt);
  const r = Math.round(c.r + (t - c.r) * p);
  const g = Math.round(c.g + (t - c.g) * p);
  const b = Math.round(c.b + (t - c.b) * p);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function randRichColor(): string {
  return hslToHex(Math.floor(Math.random() * 360), 48 + Math.random() * 32, 26 + Math.random() * 24);
}

export function randBrightText(): string {
  return hslToHex(Math.floor(Math.random() * 360), 65 + Math.random() * 30, 78 + Math.random() * 17);
}

export function randPastelCell(skin: SkinId): string {
  const isDark = skin === 'neon' || skin === 'royal';
  return isDark
    ? hslToHex(Math.floor(Math.random() * 360), 32 + Math.random() * 26, 15 + Math.random() * 11)
    : hslToHex(Math.floor(Math.random() * 360), 42 + Math.random() * 30, 78 + Math.random() * 12);
}

export function randPageBackgroundColor(skin: SkinId): string {
  const isDark = skin === 'neon' || skin === 'royal';
  return isDark
    ? hslToHex(Math.floor(Math.random() * 360), 25 + Math.random() * 25, 8 + Math.random() * 8)
    : hslToHex(Math.floor(Math.random() * 360), 25 + Math.random() * 25, 86 + Math.random() * 8);
}

export function createPerDiscColors(): string[] {
  return Array.from({ length: N }, () => randRichColor());
}

export function createPerLetterColors(): string[] {
  return Array.from({ length: N }, () => randBrightText());
}

export function createPerCellColors(skin: SkinId): string[] {
  return Array.from({ length: N }, () => randPastelCell(skin));
}
