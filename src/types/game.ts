export const LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('');
export const COLS = 8;
export const ROWS = 9;
export const N = COLS * ROWS;

export const STORAGE_KEY = 'tawla-state-v4';
export const PREV_STORAGE_KEY = 'tawla-state-v3';
export const LEGACY_STORAGE_KEY = 'afkar-tawla-final-v1';
export const PRESETS_KEY = 'afkar-tawla-presets-v1';
export const FONT_KEY = 'afkar-custom-font-v4';
export const DEFAULT_LOGO_URL =
  '/assets/aistudio/Gemini_Generated_Image_m9ywjcm9ywjcm9yw_40d8e8b9.webp';

export type SkinId = 'afkar' | 'wood' | 'neon' | 'royal';
export type Difficulty = 'auto' | 'easy' | 'medium' | 'hard';
export type DiscColorMode = 'skin' | 'single' | 'multi';
export type LetterColorMode = 'skin' | 'single' | 'multi';
export type CellColorMode = 'skin' | 'single' | 'regions' | 'multi';
export type HiddenPlacementMode = 'random' | 'center' | 'edges' | 'checker' | 'manual';

export type HistoryEntry =
  | number
  | {
      type: 'reveal';
      index: number;
    }
  | {
      type: 'compact';
      letters: string[];
      off: boolean[];
      hidden: boolean[];
      perDiscColors: string[];
      perLetterColors: string[];
    };

export interface GameState {
  letters: string[];
  off: boolean[];
  hiddenEnabled: boolean;
  hiddenCount: number;
  hiddenMode: HiddenPlacementMode;
  hidden: boolean[];
  hiddenTemplate: boolean[];
  hist: HistoryEntry[];
  difficulty: Difficulty;
  showShuffleBtn: boolean;
  safeLock: boolean;
  skin: SkinId;
  font: string;
  customFontName: string;
  discSize: number;
  discOffsetY: number;
  titleText: string;
  titleFont: string;
  titleColor: string;
  titleSize: number;
  subVisible: boolean;
  subText: string;
  subFont: string;
  subColor: string;
  subSize: number;
  customLogo: string;
  discMode: DiscColorMode;
  discColor: string;
  perDiscColors: string[];
  letterMode: LetterColorMode;
  letterColor: string;
  perLetterColors: string[];
  cellMode: CellColorMode;
  cellSingle: string;
  cellRegions: string[];
  perCellColors: string[];
  pageBg: string;
  pageBgImg: string;
  pageBgDim: number;
  soundOn: boolean;
  volume: number;
  hapticOn: boolean;
}

export const PRESET_FIELDS: (keyof GameState)[] = [
  'skin',
  'font',
  'customFontName',
  'discSize',
  'discOffsetY',
  'titleText',
  'titleFont',
  'titleColor',
  'titleSize',
  'subVisible',
  'subText',
  'subFont',
  'subColor',
  'subSize',
  'customLogo',
  'discMode',
  'discColor',
  'perDiscColors',
  'letterMode',
  'letterColor',
  'perLetterColors',
  'cellMode',
  'cellSingle',
  'cellRegions',
  'perCellColors',
  'pageBg',
  'pageBgImg',
  'pageBgDim',
];

export interface ThemePreset {
  name: string;
  data: Partial<GameState>;
}

export interface FontOption {
  label: string;
  shortLabel: string;
  css: string;
}

export const FONT_LIST: FontOption[] = [
  { label: 'تراثي عريض (Marhey)', shortLabel: 'تراثي عريض (Marhey)', css: "'Marhey', 'Cairo', sans-serif" },
  { label: 'هندسي جريء (Lalezar)', shortLabel: 'هندسي جريء (Lalezar)', css: "'Lalezar', 'Cairo', sans-serif" },
  { label: 'رقعة أصيل (Aref Ruqaa)', shortLabel: 'رقعة أصيل (Aref Ruqaa)', css: "'Aref Ruqaa', 'Cairo', serif" },
  { label: 'كوفي حديث (Reem Kufi)', shortLabel: 'كوفي حديث (Reem Kufi)', css: "'Reem Kufi', 'Cairo', sans-serif" },
  { label: 'أميري كلاسيكي', shortLabel: 'أميري كلاسيكي', css: "'Amiri', serif" },
  { label: 'القاهرة (Cairo)', shortLabel: 'القاهرة (Cairo)', css: "'Cairo', sans-serif" },
];

export const DISC_SWATCHES = [
  { color: '#5a255c', title: 'برقوقي' },
  { color: '#1b3f87', title: 'أزرق ملكي' },
  { color: '#8b1e2b', title: 'عنابي' },
  { color: '#1b5e43', title: 'زمردي' },
  { color: '#b6822c', title: 'ذهبي' },
  { color: '#d8c195', title: 'عاجي' },
  { color: '#222228', title: 'أبنوس' },
];

export const LETTER_SWATCHES = [
  { color: '#ffffff', title: 'أبيض' },
  { color: '#f8e6b8', title: 'ذهبي فاتح' },
  { color: '#261a0e', title: 'داكن' },
  { color: '#7dd3fc', title: 'سماوي' },
  { color: '#fbcfe8', title: 'وردي' },
];

export const CELL_SWATCHES = [
  { color: '#1d4d3a', title: 'جوخ أخضر' },
  { color: '#e9dcc7', title: 'بيج عاجي' },
  { color: '#7c4f28', title: 'خشبي' },
  { color: '#1b263b', title: 'كحلي' },
  { color: '#f5dce5', title: 'وردي ناعم' },
];

export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'auto', label: 'تلقائي' },
  { id: 'easy', label: 'سهل' },
  { id: 'medium', label: 'متوسط' },
  { id: 'hard', label: 'صعب' },
];

export const HIDDEN_MODES: { id: HiddenPlacementMode; label: string }[] = [
  { id: 'random', label: 'عشوائي' },
  { id: 'center', label: 'المنتصف' },
  { id: 'edges', label: 'الأطراف' },
  { id: 'checker', label: 'شطرنجي' },
  { id: 'manual', label: 'تحديد يدوي' },
];

export const SKINS: { id: SkinId; label: string }[] = [
  { id: 'afkar', label: 'عصري (وردي وبورسلين)' },
  { id: 'wood', label: 'الطاولة العربية (خشبي)' },
  { id: 'neon', label: 'نيون زجاجي' },
  { id: 'royal', label: 'الملكي (أبنوس وذهب)' },
];

export const arNumber = new Intl.NumberFormat('ar-EG');
