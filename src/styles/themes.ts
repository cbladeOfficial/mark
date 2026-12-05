import type { PageConfig, PageSizeKey, MarginPreset, UIThemeConfig, PageDimensionsPx } from '../types/document';

export const THEME_PRESETS: UIThemeConfig[] = [
  {
    id: 'editorial-forest',
    name: 'Editorial Forest & Brass',
    mode: 'light',
    primary: '#14532D',
    primaryText: '#FAF8F3',
    secondary: '#B45309',
    ribbonBg: '#14532D',
    ribbonSurface: '#F5F2EB',
    ribbonText: '#FAF8F3',
    deskBg: '#E6E1D6',
    surfaceBg: '#FAF8F3',
    surfaceElevated: '#FFFFFF',
    textColor: '#1C1B18',
    textMuted: '#5C584F',
    borderColor: '#D6CFC1',
    radiusStyle: 'squircle',
    displayFont: "'Fraunces', Georgia, serif",
    uiFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'bordeaux-cream',
    name: 'Bordeaux & Warm Cream',
    mode: 'light',
    primary: '#7F1D1D',
    primaryText: '#FDFBF7',
    secondary: '#0F766E',
    ribbonBg: '#6B1818',
    ribbonSurface: '#FBF7F0',
    ribbonText: '#FDFBF7',
    deskBg: '#EAE2D6',
    surfaceBg: '#FDFBF7',
    surfaceElevated: '#FFFFFF',
    textColor: '#231917',
    textMuted: '#6A5A56',
    borderColor: '#DDD2C2',
    radiusStyle: 'squircle',
    displayFont: "'Newsreader', Georgia, serif",
    uiFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'nordic-sage',
    name: 'Nordic Sage & Terracotta',
    mode: 'light',
    primary: '#1E4D40',
    primaryText: '#F6F8F7',
    secondary: '#C2410C',
    ribbonBg: '#1E4D40',
    ribbonSurface: '#F3F6F4',
    ribbonText: '#F6F8F7',
    deskBg: '#DFE6E2',
    surfaceBg: '#F6F8F7',
    surfaceElevated: '#FFFFFF',
    textColor: '#13201B',
    textMuted: '#4C6158',
    borderColor: '#C8D3CD',
    radiusStyle: 'crisp',
    displayFont: "'Space Grotesk', system-ui, sans-serif",
    uiFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'obsidian-copper',
    name: 'Obsidian & Burnished Copper',
    mode: 'dark',
    primary: '#D97706',
    primaryText: '#111214',
    secondary: '#10B981',
    ribbonBg: '#121316',
    ribbonSurface: '#1B1D22',
    ribbonText: '#F3EFE6',
    deskBg: '#0E0F12',
    surfaceBg: '#17191E',
    surfaceElevated: '#21242B',
    textColor: '#F3EFE6',
    textMuted: '#9EA3AE',
    borderColor: '#2E323C',
    radiusStyle: 'squircle',
    displayFont: "'Fraunces', Georgia, serif",
    uiFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Ink & Amber Gold',
    mode: 'dark',
    primary: '#CA8A04',
    primaryText: '#0F172A',
    secondary: '#F43F5E',
    ribbonBg: '#0F172A',
    ribbonSurface: '#182235',
    ribbonText: '#F8FAFC',
    deskBg: '#0B1120',
    surfaceBg: '#131C2E',
    surfaceElevated: '#1C2840',
    textColor: '#F1F5F9',
    textMuted: '#94A3B8',
    borderColor: '#2C3B57',
    radiusStyle: 'pill',
    displayFont: "'Space Grotesk', system-ui, sans-serif",
    uiFont: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
];

export const PAGE_SIZES_MM: Record<PageSizeKey, { width: number; height: number; label: string }> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  Letter: { width: 215.9, height: 279.4, label: 'US Letter (8.5 × 11 in)' },
  Legal: { width: 215.9, height: 355.6, label: 'US Legal (8.5 × 14 in)' },
  A5: { width: 148, height: 210, label: 'A5 (148 × 210 mm)' },
};

export const MARGIN_PRESETS_MM: Record<Exclude<MarginPreset, 'custom'>, { top: number; right: number; bottom: number; left: number; label: string }> = {
  normal: { top: 22, right: 22, bottom: 22, left: 22, label: 'Normal (22 mm)' },
  narrow: { top: 12.7, right: 12.7, bottom: 12.7, left: 12.7, label: 'Narrow (12.7 mm)' },
  wide: { top: 25.4, right: 38.1, bottom: 25.4, left: 38.1, label: 'Wide (25 × 38 mm)' },
};

// 96 DPI conversion: 1 inch = 25.4 mm = 96 px -> 1 mm = 3.7795275591 px
export const MM_TO_PX = 96 / 25.4;

export function getPageDimensionsPx(
  config: PageConfig,
  headerEnabled: boolean,
  footerEnabled: boolean
): PageDimensionsPx {
  const base = PAGE_SIZES_MM[config.size];
  const widthMm = config.orientation === 'portrait' ? base.width : base.height;
  const heightMm = config.orientation === 'portrait' ? base.height : base.width;

  const widthPx = Math.round(widthMm * MM_TO_PX);
  const heightPx = Math.round(heightMm * MM_TO_PX);
  const marginTopPx = Math.round(config.margins.top * MM_TO_PX);
  const marginRightPx = Math.round(config.margins.right * MM_TO_PX);
  const marginBottomPx = Math.round(config.margins.bottom * MM_TO_PX);
  const marginLeftPx = Math.round(config.margins.left * MM_TO_PX);

  const printableWidthPx = Math.max(200, widthPx - marginLeftPx - marginRightPx);
  const printableHeightPx = Math.max(200, heightPx - marginTopPx - marginBottomPx);
  const headerHeightPx = headerEnabled ? 34 : 0;
  const footerHeightPx = footerEnabled ? 34 : 0;
  const bodyHeightPx = Math.max(120, printableHeightPx - headerHeightPx - footerHeightPx);

  return {
    widthMm,
    heightMm,
    widthPx,
    heightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    printableWidthPx,
    printableHeightPx,
    headerHeightPx,
    footerHeightPx,
    bodyHeightPx,
  };
}

export function applyThemeToRoot(theme: UIThemeConfig): void {
  const root = document.documentElement;
  root.style.setProperty('--ui-primary', theme.primary);
  root.style.setProperty('--ui-primary-text', theme.primaryText);
  root.style.setProperty('--ui-secondary', theme.secondary);
  root.style.setProperty('--ui-ribbon-bg', theme.ribbonBg);
  root.style.setProperty('--ui-ribbon-surface', theme.ribbonSurface);
  root.style.setProperty('--ui-ribbon-text', theme.ribbonText);
  root.style.setProperty('--ui-desk-bg', theme.deskBg);
  root.style.setProperty('--ui-surface', theme.surfaceBg);
  root.style.setProperty('--ui-surface-elevated', theme.surfaceElevated);
  root.style.setProperty('--ui-text', theme.textColor);
  root.style.setProperty('--ui-text-muted', theme.textMuted);
  root.style.setProperty('--ui-border', theme.borderColor);
  root.style.setProperty('--font-display', theme.displayFont);
  root.style.setProperty('--font-ui', theme.uiFont);

  const radii =
    theme.radiusStyle === 'crisp'
      ? { sm: '2px', md: '3px', lg: '4px', pill: '4px' }
      : theme.radiusStyle === 'pill'
        ? { sm: '8px', md: '14px', lg: '18px', pill: '9999px' }
        : { sm: '5px', md: '9px', lg: '13px', pill: '9999px' };

  root.style.setProperty('--radius-sm', radii.sm);
  root.style.setProperty('--radius-md', radii.md);
  root.style.setProperty('--radius-lg', radii.lg);
  root.style.setProperty('--radius-pill', radii.pill);
  root.dataset.themeMode = theme.mode;
}
