const OPTIONAL_FONT_URLS: Record<string, string> = {
  Marhey: 'https://fonts.googleapis.com/css2?family=Marhey:wght@600;700&display=swap',
  'Aref Ruqaa': 'https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=swap',
  'Reem Kufi': 'https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@600;700&display=swap',
  Amiri: 'https://fonts.googleapis.com/css2?family=Amiri:wght@700&display=swap',
};

const loadedFontKeys = new Set<string>(['Cairo', 'Lalezar']);

export function extractOptionalFontKeys(fontCss: string): string[] {
  if (!fontCss) return [];
  const matches: string[] = [];
  for (const family of Object.keys(OPTIONAL_FONT_URLS)) {
    if (fontCss.includes(family)) {
      matches.push(family);
    }
  }
  return matches;
}

export function ensureFontLoaded(fontCss: string): void {
  if (typeof document === 'undefined') return;
  const families = extractOptionalFontKeys(fontCss);
  for (const family of families) {
    if (loadedFontKeys.has(family)) continue;
    const href = OPTIONAL_FONT_URLS[family];
    if (!href) continue;
    loadedFontKeys.add(family);

    const existing = document.querySelector(`link[data-font-family="${family}"]`);
    if (existing) continue;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.fontFamily = family;
    document.head.appendChild(link);
  }
}

export function preloadAllOptionalFonts(): void {
  Object.keys(OPTIONAL_FONT_URLS).forEach((family) => {
    ensureFontLoaded(family);
  });
}
