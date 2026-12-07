import type { MarkProject, OtaUpdatePreferences, OtaUpdateState, PaginatedPage } from '../types/document';
import { getPageDimensionsPx } from '../styles/themes';
import { recordPrinterUsage } from '../storage/projectStore';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface DesktopPrinterInfo {
  name: string;
  displayName: string;
  isDefault: boolean;
  status?: number;
}

export interface DesktopPrintOptions {
  silent?: boolean;
  deviceName?: string;
  copies?: number;
  color?: boolean;
  landscape?: boolean;
  pageRanges?: { from: number; to: number }[];
}

declare global {
  interface Window {
    markDesktop?: {
      isElectron: boolean;
      platform?: string;
      company: string;
      appName: string;
      getPrinters?: () => Promise<DesktopPrinterInfo[]>;
      print: (opts?: DesktopPrintOptions) => Promise<{ ok: boolean; reason?: string }>;
      openPdfPreview?: (title: string) => Promise<{ ok: boolean; filePath?: string; reason?: string }>;
      saveNativePdf: (title: string) => Promise<{ canceled: boolean; filePath?: string }>;
      getSystemFonts?: () => Promise<string[]>;
      getSpellcheckInfo?: () => Promise<{
        enabled: boolean;
        activeLocales: string[];
        systemLocale: string;
        resolvedLocale: string;
        availableEnglishLocales: string[];
      }>;
      setSpellcheckConfig?: (opts: { enabled: boolean; locale: string }) => Promise<{
        enabled: boolean;
        activeLocale: string;
      }>;
      setTitleBarOverlay?: (opts: { symbolColor: string }) => Promise<{ ok: boolean }>;
      openDocs?: () => Promise<boolean>;
      getOtaInfo?: () => Promise<{
        config: OtaUpdatePreferences;
        state: OtaUpdateState;
        isPackaged: boolean;
      }>;
      setOtaConfig?: (opts: Partial<OtaUpdatePreferences>) => Promise<{
        config: OtaUpdatePreferences;
        state: OtaUpdateState;
      }>;
      checkOtaUpdate?: (opts?: { autoDownload?: boolean }) => Promise<OtaUpdateState>;
      downloadOtaUpdate?: () => Promise<OtaUpdateState>;
      installOtaUpdate?: () => Promise<{ ok: boolean; reason?: string }>;
      onOtaStatus?: (cb: (state: OtaUpdateState) => void) => () => void;
    };
  }
}

export async function exportPagesToPdf(
  containerEl: HTMLElement,
  project: MarkProject,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  // In Electron Desktop App, offer native crisp vector PDF via Chromium printToPDF if available
  if (window.markDesktop?.isElectron) {
    injectDynamicPrintPageRule(project);
    const res = await window.markDesktop.saveNativePdf(project.title || 'document');
    if (!res.canceled) return;
    return;
  }

  const sheets = Array.from(containerEl.querySelectorAll<HTMLElement>('.doc-page-sheet'));
  if (sheets.length === 0) {
    throw new Error('No pages available to export.');
  }

  const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);

  const dims = getPageDimensionsPx(project.pageConfig, project.header.enabled, project.footer.enabled);
  const orientation = project.pageConfig.orientation === 'landscape' ? 'landscape' : 'portrait';

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [dims.widthMm, dims.heightMm],
    compress: true,
  });

  for (let i = 0; i < sheets.length; i++) {
    onProgress?.(i + 1, sheets.length);
    const sheet = sheets[i];

    const canvas = await html2canvas(sheet, {
      scale: 2,
      useCORS: true,
      backgroundColor: project.pageConfig.pageBgColor || '#FFFFFF',
      logging: false,
      windowWidth: dims.widthPx,
      windowHeight: dims.heightPx,
    });

    const imgData = canvas.toDataURL('image/png');
    if (i > 0) {
      pdf.addPage([dims.widthMm, dims.heightMm], orientation);
    }
    pdf.addImage(imgData, 'PNG', 0, 0, dims.widthMm, dims.heightMm, undefined, 'FAST');
  }

  const safeName = sanitizeFilename(project.title || 'document');
  if (Capacitor.isNativePlatform()) {
    const blob = pdf.output('blob');
    await saveOrShareBlobMobile(blob, `${safeName}.pdf`);
    return;
  }
  pdf.save(`${safeName}.pdf`);
}

function injectDynamicPrintPageRule(project: MarkProject): void {
  const dims = getPageDimensionsPx(project.pageConfig, project.header.enabled, project.footer.enabled);
  let styleTag = document.getElementById('mark-dynamic-print-style') as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'mark-dynamic-print-style';
    document.head.appendChild(styleTag);
  }
  styleTag.textContent = `
    @page {
      size: ${dims.widthMm}mm ${dims.heightMm}mm;
      margin: 0;
    }
  `;
}

/**
 * Parses 1-indexed user page ranges (e.g., "1-3, 5") into 0-indexed Electron print ranges.
 */
export function parsePageRangesZeroIndexed(raw: string, totalPages: number): { from: number; to: number }[] {
  const maxPage = Math.max(1, totalPages);
  const ranges: { from: number; to: number }[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const match = clean.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) continue;
    const a = Math.max(1, Math.min(maxPage, parseInt(match[1], 10)));
    const b = match[2] ? Math.max(a, Math.min(maxPage, parseInt(match[2], 10))) : a;
    ranges.push({ from: a - 1, to: b - 1 });
  }
  return ranges;
}

export async function printDocument(
  project: MarkProject,
  opts?: DesktopPrintOptions
): Promise<{ ok: boolean; reason?: string }> {
  injectDynamicPrintPageRule(project);
  if (window.markDesktop?.isElectron) {
    const res = await window.markDesktop.print({
      silent: false,
      landscape: project.pageConfig.orientation === 'landscape',
      ...opts,
    });
    if (res?.ok && opts?.deviceName) {
      recordPrinterUsage(opts.deviceName, true);
    }
    return res;
  }
  window.print();
  return { ok: true };
}

export async function openSystemPdfPreview(project: MarkProject): Promise<boolean> {
  injectDynamicPrintPageRule(project);
  if (window.markDesktop?.openPdfPreview) {
    const res = await window.markDesktop.openPdfPreview(project.title || 'document');
    return Boolean(res?.ok);
  }
  return false;
}

export function downloadMarkdownFile(project: MarkProject): void {
  const blob = new Blob([project.content], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}.md`);
}

export function downloadProjectJson(project: MarkProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}.markproj.json`);
}

export function downloadStandaloneHtml(project: MarkProject, pages: PaginatedPage[]): void {
  const dims = getPageDimensionsPx(project.pageConfig, project.header.enabled, project.footer.enabled);
  const pagesHtml = pages
    .map((p) => {
      const headerBlock = p.headerHtml
        ? `<div class="page-header"><span>${escapeHtml(p.headerHtml.left)}</span><span style="text-align:center">${escapeHtml(p.headerHtml.center)}</span><span style="text-align:right">${escapeHtml(p.headerHtml.right)}</span></div>`
        : '';
      const footerBlock = p.footerHtml
        ? `<div class="page-footer"><span>${escapeHtml(p.footerHtml.left)}</span><span style="text-align:center">${escapeHtml(p.footerHtml.center)}</span><span style="text-align:right">${escapeHtml(p.footerHtml.right)}</span></div>`
        : '';

      return `
      <section class="sheet">
        ${headerBlock}
        <div class="doc-content page-body">${p.html}</div>
        ${footerBlock}
      </section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(project.title)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css" />
  <style>
    @page { size: ${dims.widthMm}mm ${dims.heightMm}mm; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; background: #e5e1d8; font-family: ${project.pageConfig.defaultFontFamily}; }
    .sheet {
      width: ${dims.widthMm}mm;
      height: ${dims.heightMm}mm;
      margin: 0 auto 24px;
      padding: ${project.pageConfig.margins.top}mm ${project.pageConfig.margins.right}mm ${project.pageConfig.margins.bottom}mm ${project.pageConfig.margins.left}mm;
      background: ${project.pageConfig.pageBgColor};
      color: #1A1A1A;
      font-size: ${project.pageConfig.defaultFontSizePt}pt;
      line-height: ${project.pageConfig.lineHeight};
      display: flex;
      flex-direction: column;
      box-shadow: 0 4px 16px rgba(0,0,0,0.14);
      overflow: hidden;
      page-break-after: always;
    }
    .page-header, .page-footer {
      display: grid; grid-template-columns: 1fr 1fr 1fr; font-size: 9pt; color: #6B7280; flex-shrink: 0;
    }
    .page-header { padding-bottom: 8px; }
    .page-footer { padding-top: 8px; margin-top: auto; }
    .page-body { flex: 1; }
    .doc-content table { width: 100%; border-collapse: collapse; margin: 0.8em 0; }
    .doc-content th, .doc-content td { border: 1px solid #d1d5db; padding: 6px 10px; }
    .doc-content th { background: #f3f4f6; }
    .doc-content pre { background: #18181b; color: #f4f4f5; padding: 12px; border-radius: 6px; overflow-x: auto; }
    .doc-content blockquote { border-left: 3.5px solid #14532d; background: #f6f5f0; padding: 8px 14px; margin: 0.8em 0; }
    .doc-content .mark-tab { display: inline-block; width: 2.5em; height: 1em; vertical-align: baseline; white-space: pre; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}.html`);
}

async function saveOrShareBlobMobile(blob: Blob, filename: string): Promise<void> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const saved = await Filesystem.writeFile({
    path: filename,
    data: base64,
    directory: Directory.Cache,
  });
  await Share.share({
    title: filename,
    url: saved.uri,
    dialogTitle: `Save or Share ${filename}`,
  });
}

function triggerDownload(blob: Blob, filename: string): void {
  if (Capacitor.isNativePlatform()) {
    void saveOrShareBlobMobile(blob, filename).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(name: string): string {
  return (name || 'document')
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 80);
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
