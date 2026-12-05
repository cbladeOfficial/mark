import type { HeaderFooterConfig, PageConfig, PaginatedPage, DocumentStats } from '../types/document';
import { getPageDimensionsPx } from '../styles/themes';
import { renderSectionToHtml, splitAtPageBreaks } from './markdownEngine';
import { evaluatePageExpression, resolveTemplateString, type ExpressionContext } from './expressionEvaluator';

let measureHost: HTMLDivElement | null = null;

function getMeasureHost(): HTMLDivElement {
  if (!measureHost) {
    measureHost = document.createElement('div');
    measureHost.className = 'doc-content';
    measureHost.style.position = 'fixed';
    measureHost.style.left = '-99999px';
    measureHost.style.top = '0';
    measureHost.style.visibility = 'hidden';
    measureHost.style.pointerEvents = 'none';
    measureHost.style.boxSizing = 'border-box';
    document.body.appendChild(measureHost);
  }
  return measureHost;
}

export function computeDocumentStats(rawContent: string, totalPages: number): DocumentStats {
  const plain = rawContent
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' math ')
    .replace(/\$[^$\n]+\$/g, ' math ')
    .replace(/[#*_`~>|[\]()]/g, ' ')
    .trim();

  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  const characters = rawContent.length;
  const charactersNoSpaces = rawContent.replace(/\s/g, '').length;
  const readingTimeMin = Math.max(1, Math.ceil(words / 220));

  return {
    words,
    characters,
    charactersNoSpaces,
    readingTimeMin,
    totalPages,
    headings: [],
  };
}

export interface PaginationResult {
  pages: PaginatedPage[];
  headings: { id: string; level: number; text: string; pageNumber: number }[];
  words: number;
}

/**
 * Paginates raw Markdown+HTML+LaTeX content into exact physical pages,
 * honoring explicit page breaks AND automatic height overflow pagination,
 * then resolving {{page}} and {{totalPages}} JS expressions per page & header/footer.
 */
export function paginateDocument(
  rawContent: string,
  title: string,
  pageConfig: PageConfig,
  header: HeaderFooterConfig,
  footer: HeaderFooterConfig
): PaginationResult {
  const dims = getPageDimensionsPx(pageConfig, header.enabled, footer.enabled);
  const sections = splitAtPageBreaks(rawContent);
  const host = getMeasureHost();

  host.style.width = `${dims.printableWidthPx}px`;
  host.style.fontFamily = pageConfig.defaultFontFamily;
  host.style.fontSize = `${pageConfig.defaultFontSizePt}pt`;
  host.style.lineHeight = String(pageConfig.lineHeight);

  const rawPages: { html: string; sectionIndex: number }[] = [];
  const maxBodyH = dims.bodyHeightPx;

  for (let secIdx = 0; secIdx < sections.length; secIdx++) {
    const secHtml = renderSectionToHtml(sections[secIdx]);
    host.innerHTML = secHtml || '<p></p>';

    const nodes = Array.from(host.childNodes).filter((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        return Boolean(n.textContent && n.textContent.trim().length > 0);
      }
      return n.nodeType === Node.ELEMENT_NODE;
    });

    if (nodes.length === 0) {
      rawPages.push({ html: '<p><br></p>', sectionIndex: secIdx });
      continue;
    }

    // Measure each block's rendered outer height (including margins)
    // We pack nodes greedily into a live staging box inside host so margin-collapse is authentic
    const stage = document.createElement('div');
    stage.className = 'doc-content';
    stage.style.width = `${dims.printableWidthPx}px`;
    stage.style.fontFamily = pageConfig.defaultFontFamily;
    stage.style.fontSize = `${pageConfig.defaultFontSizePt}pt`;
    stage.style.lineHeight = String(pageConfig.lineHeight);

    host.innerHTML = '';
    host.appendChild(stage);

    const flushStage = () => {
      if (stage.innerHTML.trim()) {
        rawPages.push({ html: stage.innerHTML, sectionIndex: secIdx });
      }
      stage.innerHTML = '';
    };

    for (const node of nodes) {
      const cloned = node.cloneNode(true);
      stage.appendChild(cloned);

      if (stage.scrollHeight > maxBodyH && stage.childNodes.length > 1) {
        // Overflowed with existing content on the page: remove it, flush current page, place on next page
        stage.removeChild(cloned);
        flushStage();
        stage.appendChild(cloned);
      }
    }

    flushStage();
  }

  if (rawPages.length === 0) {
    rawPages.push({ html: '<p></p>', sectionIndex: 0 });
  }

  const totalPages = rawPages.length;
  const stats = computeDocumentStats(rawContent, totalPages);
  const now = new Date();
  const dateStr = now.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const headings: { id: string; level: number; text: string; pageNumber: number }[] = [];
  let headingCounter = 0;

  const pages: PaginatedPage[] = rawPages.map((rp, idx) => {
    const pageNumber = idx + 1;
    const ctx: ExpressionContext = {
      page: pageNumber,
      currentPage: pageNumber,
      totalPages,
      title,
      wordCount: stats.words,
      date: dateStr,
      time: timeStr,
      year: now.getFullYear(),
    };

    const doc = new DOMParser().parseFromString(`<div>${rp.html}</div>`, 'text/html');
    const root = doc.body.firstElementChild!;

    // Resolve all {{ ... }} chips inside page body
    root.querySelectorAll('.mark-field-chip[data-expr]').forEach((chip) => {
      const expr = chip.getAttribute('data-expr') || '';
      chip.textContent = evaluatePageExpression(expr, ctx);
    });

    // Collect headings and assign stable IDs
    root.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
      const level = Number(h.tagName.slice(1));
      const text = (h.textContent || '').trim();
      if (text) {
        const id = h.id || `doc-h-${headingCounter++}`;
        h.id = id;
        headings.push({ id, level, text, pageNumber });
      }
    });

    const showHeader = header.enabled && (pageNumber > 1 || header.showOnFirstPage);
    const showFooter = footer.enabled && (pageNumber > 1 || footer.showOnFirstPage);

    return {
      pageNumber,
      totalPages,
      html: root.innerHTML,
      headerHtml: showHeader
        ? {
            left: resolveTemplateString(header.left, ctx),
            center: resolveTemplateString(header.center, ctx),
            right: resolveTemplateString(header.right, ctx),
          }
        : null,
      footerHtml: showFooter
        ? {
            left: resolveTemplateString(footer.left, ctx),
            center: resolveTemplateString(footer.center, ctx),
            right: resolveTemplateString(footer.right, ctx),
          }
        : null,
      sectionIndex: rp.sectionIndex,
    };
  });

  return { pages, headings, words: stats.words };
}
