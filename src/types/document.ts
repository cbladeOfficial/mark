export type PageSizeKey = 'A4' | 'Letter' | 'Legal' | 'A5';
export type Orientation = 'portrait' | 'landscape';
export type MarginPreset = 'normal' | 'narrow' | 'wide' | 'custom';
export type ViewMode = 'wysiwyg' | 'split' | 'markdown' | 'preview';
export type RibbonTab = 'file' | 'home' | 'insert' | 'layout' | 'view';
export type QatItemId = 'outline' | 'undo' | 'redo' | 'newDoc' | 'saveMd' | 'print' | 'pdf' | 'pageBreak';
export type SpellcheckLocaleMode = 'auto' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-IN';

export interface SpellcheckPreferences {
  enabled: boolean;
  localeMode: SpellcheckLocaleMode;
}

export type OtaUpdateStage =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'installing'
  | 'error';

export interface OtaUpdatePreferences {
  autoCheck: boolean;
  autoDownloadAndInstall: boolean;
  lastCheckedAt?: string;
  lastInstalledDigest?: string;
}

export interface OtaUpdateState {
  stage: OtaUpdateStage;
  currentVersion: string;
  builtAt: string;
  platform: string;
  latestTag?: string;
  assetName?: string;
  assetSize?: number;
  assetDigest?: string;
  downloadUrl?: string;
  releaseUrl?: string;
  progress?: number;
  message?: string;
  lastCheckedAt?: string;
  needsAndroidPermission?: boolean;
}

export interface ToolbarPreferences {
  qatItems: QatItemId[];
  visibleTabs: Exclude<RibbonTab, 'file'>[];
}
export type RadiusStyle = 'crisp' | 'squircle' | 'pill';

export interface PageMarginsMm {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PageConfig {
  size: PageSizeKey;
  orientation: Orientation;
  marginPreset: MarginPreset;
  margins: PageMarginsMm;
  pageBgColor: string;
  defaultFontFamily: string;
  defaultFontSizePt: number;
  lineHeight: number;
}

export interface HeaderFooterConfig {
  enabled: boolean;
  left: string;
  center: string;
  right: string;
  showOnFirstPage: boolean;
  fontSizePt: number;
  color: string;
  showBorder: boolean;
}

export interface UIThemeConfig {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  primary: string;
  primaryText: string;
  secondary: string;
  ribbonBg: string;
  ribbonSurface: string;
  ribbonText: string;
  deskBg: string;
  surfaceBg: string;
  surfaceElevated: string;
  textColor: string;
  textMuted: string;
  borderColor: string;
  radiusStyle: RadiusStyle;
  displayFont: string;
  uiFont: string;
}

export interface MarkProject {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  pageConfig: PageConfig;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
}

export interface PageDimensionsPx {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  printableWidthPx: number;
  printableHeightPx: number;
  headerHeightPx: number;
  footerHeightPx: number;
  bodyHeightPx: number;
}

export interface PaginatedPage {
  pageNumber: number;
  totalPages: number;
  html: string;
  headerHtml: { left: string; center: string; right: string } | null;
  footerHtml: { left: string; center: string; right: string } | null;
  sectionIndex: number;
}

export interface DocumentStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  readingTimeMin: number;
  totalPages: number;
  headings: { id: string; level: number; text: string; pageNumber: number }[];
}
