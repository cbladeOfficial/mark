import type {
  MarkProject,
  UIThemeConfig,
  PageConfig,
  HeaderFooterConfig,
  ToolbarPreferences,
  SpellcheckPreferences,
  SpellcheckLocaleMode,
  OtaUpdatePreferences,
} from '../types/document';
import { THEME_PRESETS } from '../styles/themes';

const PROJECTS_KEY = 'mark_projects_v3';
const ACTIVE_ID_KEY = 'mark_active_project_v3';
const THEME_KEY = 'mark_ui_theme_v2';
const TOOLBAR_PREFS_KEY = 'mark_toolbar_prefs_v1';
const SPELLCHECK_PREFS_KEY = 'mark_spellcheck_prefs_v1';
const HEADER_FOOTER_DEFAULTS_KEY = 'mark_header_footer_defaults_v1';
const OTA_PREFS_KEY = 'mark_ota_prefs_v1';
const PRINTER_PREFS_KEY = 'mark_printer_prefs_v1';

export interface PrinterUsageEntry {
  count: number;
  lastUsedAt: number;
}

export interface PrinterPreferences {
  lastUsedPrinter?: string;
  usageCounts: Record<string, PrinterUsageEntry>;
}

export const DEFAULT_OTA_PREFS: OtaUpdatePreferences = {
  autoCheck: true,
  autoDownloadAndInstall: true,
};

export const DEFAULT_SPELLCHECK_PREFS: SpellcheckPreferences = {
  enabled: true,
  localeMode: 'auto',
};

export const DEFAULT_TOOLBAR_PREFS: ToolbarPreferences = {
  qatItems: ['outline', 'undo', 'redo', 'print', 'pdf'],
  visibleTabs: ['home', 'insert', 'layout', 'view'],
};

export const DEFAULT_PAGE_CONFIG: PageConfig = {
  size: 'A4',
  orientation: 'portrait',
  marginPreset: 'normal',
  margins: { top: 22, right: 22, bottom: 22, left: 22 },
  pageBgColor: '#FFFFFF',
  defaultFontFamily: "'Newsreader', Georgia, serif",
  defaultFontSizePt: 11,
  lineHeight: 1.55,
};

export const DEFAULT_HEADER: HeaderFooterConfig = {
  enabled: true,
  left: '{{title}}',
  center: '',
  right: '{{date}}',
  showOnFirstPage: false,
  fontSizePt: 9,
  color: '#6B7280',
  showBorder: true,
};

export const DEFAULT_FOOTER: HeaderFooterConfig = {
  enabled: true,
  left: 'Mark Document',
  center: '',
  right: 'Page {{page}} of {{totalPages}}',
  showOnFirstPage: true,
  fontSizePt: 9,
  color: '#6B7280',
  showBorder: true,
};

const SAMPLE_BRIEF_CONTENT = String.raw`<div align="center" bgcolor="#F5F2EB" border-color="#14532D" border-radius="12px" padding="16px">
  <font family="Georgia" size="20pt" style="bold" color="#14532D">Applied Systems &amp; Mathematical Modeling</font>
  <p align="center"><font family="Arial" size="11pt" style="italic" color="#5C584F">Quarterly Technical Monograph · Edition {{year}}</font></p>
  <p align="center"><font family="Arial" size="10pt" style="bold" color="#B45309">Viewing Page {{page}} of {{totalPages}} · {{wordCount}} Words</font></p>
</div>

## Executive Overview

Welcome to **Mark**, a paginated Word-style Markdown and rich HTML studio. Edit directly in **WYSIWYG Mode** using the Ribbon above, paste raw markup in **Markdown Mode**, or inspect live sheets side-by-side in **Split View**.

<div bgcolor="#ECFDF5" border-color="#10B981" border-radius="10px" padding="12px">
  <font family="Arial" size="10.5pt" style="bold" color="#065F46">Key Supported Capabilities</font><br/>
  HTML alignment tags like <code>&lt;div align="center"&gt;</code> and <code>&lt;p align="center"&gt;</code>, rich <code>&lt;font family="arial" size="18pt" style="bold"&gt;</code> styling, inline CSS attributes (<code>bgcolor</code>, <code>border-color</code>, <code>border-radius</code>), full KaTeX math, explicit page breaks, and dynamic JS counters like <code>{{page}}</code> and <code>{{totalPages}}</code>.
</div>

### Typography & Inline Formatting

<p align="center">
  <font family="arial" size="18pt" style="bold underline" color="#7F1D1D">Custom Arial 18pt Bold Underline Callout</font>
</p>

### Mathematical Formulation (Full LaTeX)

Inline expressions such as $E = mc^2$ and $\nabla \cdot \mathbf{E} = \frac{\rho}{\varepsilon_0}$ flow naturally within prose. Display equations center cleanly with KaTeX:

$$
\mathcal{L}(\theta) = -\frac{1}{N} \sum_{i=1}^{N} \left[ y_i \log(\hat{y}_i) + (1 - y_i)\log(1 - \hat{y}_i) \right] + \frac{\lambda}{2}\|\theta\|_2^2
$$

$$
\mathbf{A}\mathbf{x} = \begin{bmatrix} a_{11} & a_{12} \\ a_{21} & a_{22} \end{bmatrix} \begin{bmatrix} x_1 \\ x_2 \end{bmatrix} = \begin{bmatrix} b_1 \\ b_2 \end{bmatrix}
$$

<!-- pagebreak -->

## Page Two: Specifications & Structured Data

Notice how the manual page break above moved this section cleanly onto **Page {{page}} of {{totalPages}}**, while the header and footer automatically track every page.

### Benchmark Comparison Table

| Engine Component | Rendering Target | Dynamic Pagination | Export Fidelity |
| :--- | :---: | :---: | :---: |
| Markdown + GFM | HTML5 DOM | Automatic Overflow | Vector Print & PDF |
| Legacy &amp; Rich HTML | Normalized CSS | Preserved Containers | Exact Border &amp; Radius |
| LaTeX Equations | KaTeX MathML/HTML | Block-Safe Wrapping | High-DPI &amp; Vector |
| JS Page Expressions | Sandboxed Parser | Real-time Resolution | Accurate Page Counts |

### Implementation Checklist

- [x] Ribbon toolbar modeled after desktop word processors
- [x] Bidirectional WYSIWYG canvas and paste-ready Markdown source editor
- [x] Custom UI theme engine with live color &amp; radius controls
- [ ] Export final review copy as PDF or print directly from the app

### Code Sample

~~~typescript
export function formatPageIndicator(page: number, totalPages: number): string {
  return "Sheet " + page + " of " + totalPages;
}
~~~

<div align="right" bgcolor="#FEF3C7" border-color="#D97706" border-radius="8px" padding="12px">
  <font family="Georgia" size="10pt" style="italic" color="#92400E">End of Section · Dynamic JS Evaluation: {{getPageNumber() === getTotalPages() ? "Final Page Reached" : "Continued on next page"}} ({{page}}/{{totalPages}})</font>
</div>
`;

const SAMPLE_PROPOSAL_CONTENT = String.raw`<div align="center">
  <font family="Georgia" size="20pt" style="bold" color="#1E4D40">Product Architecture Proposal</font>
  <p align="center"><font family="Arial" size="11pt" color="#4C6158">Prepared automatically in Mark · Page {{page}} of {{totalPages}}</font></p>
</div>

---

## 1. Purpose & Scope

This second saved project demonstrates multi-project auto-saving. Every edit you make in **WYSIWYG**, **Split**, or **Markdown** mode is saved automatically so you can switch projects anytime without losing work.

<div bgcolor="#F1F5F9" border-color="#475569" border-radius="8px" padding="14px">
  <strong>Tip:</strong> Click <strong>Theme</strong> in the Title Bar (or <strong>Design &amp; Theme</strong> in View/Layout) to open the Design &amp; Theme dialog and customize every color, corner radius, and font in real time.
</div>

## 2. Quantitative Throughput Model

Let $\lambda$ denote arrival rate and $\mu$ denote service capacity. Under steady-state conditions ($\rho = \lambda / \mu < 1$), expected queue latency satisfies:

$$
W = \frac{1}{\mu - \lambda}, \qquad L_q = \frac{\rho^2}{1 - \rho}
$$
`;

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
}

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Document',
    description: 'Clean paginated sheet ready for writing or pasting Markdown.',
    content: '',
  },
  {
    id: 'academic',
    name: 'Academic LaTeX Paper',
    description: 'Two-page paper layout with abstract box, equations, and page numbers.',
    content: `<div align="center">
  <font family="Georgia" size="20pt" style="bold">Title of Your Research Paper</font>
  <p align="center"><font family="Georgia" size="11pt" style="italic" color="#555555">Author Name · Department of Computer Science</font></p>
</div>

<div bgcolor="#F8FAFC" border-color="#94A3B8" border-radius="6px" padding="14px">
  <strong>Abstract:</strong> Summarize your core hypothesis, methodology, and empirical findings in one concise paragraph.
</div>

## 1. Introduction

Introduce the problem statement and theoretical background. Inline notation like $\\alpha + \\beta = \\gamma$ renders natively.

## 2. Mathematical Formulation

$$
\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
$$

<!-- pagebreak -->

## 3. Experimental Results

Document page {{page}} of {{totalPages}} begins cleanly after the explicit page break.

| Trial | Baseline | Proposed | Delta |
| :--- | :---: | :---: | :---: |
| Run A | 84.2% | 91.6% | +7.4% |
| Run B | 79.5% | 88.9% | +9.4% |
`,
  },
  {
    id: 'styled-brief',
    name: 'Styled Technical Monograph',
    description: 'Uses custom <font>, align, bgcolor, border-color, border-radius, and KaTeX.',
    content: SAMPLE_BRIEF_CONTENT,
  },
  {
    id: 'proposal',
    name: 'Product Architecture Proposal',
    description: 'Structured proposal layout with callout box and throughput model.',
    content: SAMPLE_PROPOSAL_CONTENT,
  },
];

export function loadDefaultHeaderFooter(): {
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
} {
  try {
    const raw = localStorage.getItem(HEADER_FOOTER_DEFAULTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        header?: Partial<HeaderFooterConfig>;
        footer?: Partial<HeaderFooterConfig>;
      };
      return {
        header: { ...DEFAULT_HEADER, ...(parsed.header || {}) },
        footer: { ...DEFAULT_FOOTER, ...(parsed.footer || {}) },
      };
    }
  } catch {
    // ignore
  }
  return {
    header: { ...DEFAULT_HEADER },
    footer: { ...DEFAULT_FOOTER },
  };
}

export function saveDefaultHeaderFooter(
  header: HeaderFooterConfig,
  footer: HeaderFooterConfig
): void {
  try {
    localStorage.setItem(HEADER_FOOTER_DEFAULTS_KEY, JSON.stringify({ header, footer }));
  } catch {
    // ignore
  }
}

export function createProject(title: string, content: string): MarkProject {
  const now = new Date().toISOString();
  const defaults = loadDefaultHeaderFooter();
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    content,
    createdAt: now,
    updatedAt: now,
    pageConfig: { ...DEFAULT_PAGE_CONFIG, margins: { ...DEFAULT_PAGE_CONFIG.margins } },
    header: { ...defaults.header },
    footer: { ...defaults.footer },
  };
}

export function loadProjects(): MarkProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as MarkProject[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // fall back to blank default
  }
  const seeded = [createProject('Untitled Document', '')];
  saveProjects(seeded);
  return seeded;
}

export function loadToolbarPrefs(): ToolbarPreferences {
  try {
    const raw = localStorage.getItem(TOOLBAR_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ToolbarPreferences;
      if (Array.isArray(parsed.qatItems) && Array.isArray(parsed.visibleTabs)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_TOOLBAR_PREFS;
}

export function saveToolbarPrefs(prefs: ToolbarPreferences): void {
  try {
    localStorage.setItem(TOOLBAR_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadSpellcheckPrefs(): SpellcheckPreferences {
  try {
    const raw = localStorage.getItem(SPELLCHECK_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SpellcheckPreferences;
      if (typeof parsed.enabled === 'boolean' && parsed.localeMode) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SPELLCHECK_PREFS;
}

export function saveSpellcheckPrefs(prefs: SpellcheckPreferences): void {
  try {
    localStorage.setItem(SPELLCHECK_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadOtaPrefs(): OtaUpdatePreferences {
  try {
    const raw = localStorage.getItem(OTA_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OtaUpdatePreferences>;
      return {
        autoCheck: typeof parsed.autoCheck === 'boolean' ? parsed.autoCheck : true,
        autoDownloadAndInstall:
          typeof parsed.autoDownloadAndInstall === 'boolean' ? parsed.autoDownloadAndInstall : true,
        lastCheckedAt: typeof parsed.lastCheckedAt === 'string' ? parsed.lastCheckedAt : undefined,
        lastInstalledDigest:
          typeof parsed.lastInstalledDigest === 'string' ? parsed.lastInstalledDigest : undefined,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_OTA_PREFS;
}

export function saveOtaPrefs(prefs: OtaUpdatePreferences): void {
  try {
    localStorage.setItem(OTA_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadPrinterPrefs(): PrinterPreferences {
  try {
    const raw = localStorage.getItem(PRINTER_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrinterPreferences>;
      const cleanCounts: Record<string, PrinterUsageEntry> = {};
      if (parsed.usageCounts && typeof parsed.usageCounts === 'object') {
        for (const [name, entry] of Object.entries(parsed.usageCounts)) {
          if (entry && typeof entry === 'object') {
            cleanCounts[name] = {
              count: typeof entry.count === 'number' && Number.isFinite(entry.count) ? Math.max(0, entry.count) : 0,
              lastUsedAt:
                typeof entry.lastUsedAt === 'number' && Number.isFinite(entry.lastUsedAt) ? entry.lastUsedAt : 0,
            };
          }
        }
      }
      return {
        lastUsedPrinter: typeof parsed.lastUsedPrinter === 'string' ? parsed.lastUsedPrinter : undefined,
        usageCounts: cleanCounts,
      };
    }
  } catch {
    // ignore
  }
  return { usageCounts: {} };
}

export function savePrinterPrefs(prefs: PrinterPreferences): void {
  try {
    localStorage.setItem(PRINTER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

/**
 * Records printer usage (increments print count when a print job runs, or tracks recent selection).
 */
export function recordPrinterUsage(printerName: string, incrementCount = true): PrinterPreferences {
  const name = printerName.trim();
  const prefs = loadPrinterPrefs();
  if (!name) return prefs;

  const prev = prefs.usageCounts[name] || { count: 0, lastUsedAt: 0 };
  const next: PrinterPreferences = {
    lastUsedPrinter: name,
    usageCounts: {
      ...prefs.usageCounts,
      [name]: {
        count: prev.count + (incrementCount ? 1 : 0),
        lastUsedAt: Date.now(),
      },
    },
  };
  savePrinterPrefs(next);
  return next;
}

/**
 * Returns printers ordered by recent/most usage first, then OS default.
 */
export function sortPrintersByPreference<T extends { name: string; isDefault?: boolean }>(
  printers: T[],
  prefs: PrinterPreferences = loadPrinterPrefs()
): T[] {
  return printers
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => {
      const aLast = a.p.name === prefs.lastUsedPrinter ? 1 : 0;
      const bLast = b.p.name === prefs.lastUsedPrinter ? 1 : 0;
      if (aLast !== bLast) return bLast - aLast;

      const aUsage = prefs.usageCounts[a.p.name];
      const bUsage = prefs.usageCounts[b.p.name];
      const aCount = aUsage?.count || 0;
      const bCount = bUsage?.count || 0;
      if (aCount !== bCount) return bCount - aCount;

      const aTime = aUsage?.lastUsedAt || 0;
      const bTime = bUsage?.lastUsedAt || 0;
      if (aTime !== bTime) return bTime - aTime;

      const aDef = a.p.isDefault ? 1 : 0;
      const bDef = b.p.isDefault ? 1 : 0;
      if (aDef !== bDef) return bDef - aDef;

      return a.idx - b.idx;
    })
    .map((item) => item.p);
}

/**
 * Picks the recently used printer if present, otherwise the most used printer, OS default, or first available.
 */
export function selectPreferredPrinter<T extends { name: string; isDefault?: boolean }>(
  printers: T[],
  prefs: PrinterPreferences = loadPrinterPrefs()
): string {
  if (printers.length === 0) return '';
  if (prefs.lastUsedPrinter && printers.some((p) => p.name === prefs.lastUsedPrinter)) {
    return prefs.lastUsedPrinter;
  }

  let bestName = '';
  let bestCount = 0;
  let bestTime = 0;
  for (const p of printers) {
    const stats = prefs.usageCounts[p.name];
    if (!stats) continue;
    if (stats.count > bestCount || (stats.count === bestCount && stats.lastUsedAt > bestTime)) {
      bestName = p.name;
      bestCount = stats.count;
      bestTime = stats.lastUsedAt;
    }
  }
  if (bestName) return bestName;

  const def = printers.find((p) => p.isDefault);
  return (def || printers[0]).name;
}

export function getDetectedSystemLocale(): string {
  if (typeof navigator !== 'undefined') {
    return navigator.language || navigator.languages?.[0] || 'en-US';
  }
  return 'en-US';
}

export function resolveEnglishSpellcheckLocale(
  mode: SpellcheckLocaleMode,
  systemLocale = getDetectedSystemLocale()
): Exclude<SpellcheckLocaleMode, 'auto'> {
  if (mode !== 'auto') return mode;
  const norm = systemLocale.replace('_', '-').toLowerCase();
  if (norm.startsWith('en-gb') || norm.startsWith('en-nz') || norm.startsWith('en-ie') || norm.startsWith('en-za')) {
    return 'en-GB';
  }
  if (norm.startsWith('en-au')) return 'en-AU';
  if (norm.startsWith('en-ca')) return 'en-CA';
  if (norm.startsWith('en-in')) return 'en-IN';
  return 'en-US';
}

export function saveProjects(projects: MarkProject[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadActiveProjectId(projects: MarkProject[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_ID_KEY);
    if (saved && projects.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return projects[0]?.id || '';
}

export function saveActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // ignore
  }
}

export function loadUITheme(): UIThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw) {
      return JSON.parse(raw) as UIThemeConfig;
    }
  } catch {
    // ignore
  }
  return THEME_PRESETS[0];
}

export function saveUITheme(theme: UIThemeConfig): void {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(theme));
  } catch {
    // ignore
  }
}
