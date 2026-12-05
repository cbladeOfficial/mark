import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { getPageDimensionsPx } from '../styles/themes';
import type { HeaderFooterConfig, PageConfig, PaginatedPage } from '../types/document';

interface PaginatedViewerProps {
  pages: PaginatedPage[];
  pageConfig: PageConfig;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  zoom: number;
  activePage?: number;
  onPageSelect?: (pageNum: number) => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  spreadMode?: 'single' | 'two-up';
  pageIdPrefix?: string;
}

export const PaginatedViewer: React.FC<PaginatedViewerProps> = ({
  pages,
  pageConfig,
  header,
  footer,
  zoom,
  activePage,
  onPageSelect,
  containerRef,
  spreadMode = 'single',
  pageIdPrefix = 'preview-page-',
}) => {
  const dims = getPageDimensionsPx(pageConfig, header.enabled, footer.enabled);
  const localScrollerRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = containerRef ?? localScrollerRef;
  const [trackedPage, setTrackedPage] = useState(1);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollHideTimerRef = useRef<number | null>(null);
  const programmaticScrollUntilRef = useRef(0);

  const totalPages = Math.max(1, pages.length);
  const currentPage = Math.max(1, Math.min(totalPages, activePage ?? trackedPage));

  useEffect(() => {
    return () => {
      if (scrollHideTimerRef.current) {
        window.clearTimeout(scrollHideTimerRef.current);
      }
    };
  }, []);

  const detectVisiblePage = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || pages.length === 0) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const scanY = scrollerRect.top + scrollerRect.height * 0.4;
    let closestPage = 1;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const p of pages) {
      const el = document.getElementById(`${pageIdPrefix}${p.pageNumber}`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= scanY && r.bottom >= scanY) {
        closestPage = p.pageNumber;
        bestDistance = 0;
        break;
      }
      const center = (r.top + r.bottom) / 2;
      const dist = Math.abs(center - scanY);
      if (dist < bestDistance) {
        bestDistance = dist;
        closestPage = p.pageNumber;
      }
    }

    setTrackedPage(closestPage);
    if (closestPage !== activePage) {
      onPageSelect?.(closestPage);
    }
  }, [scrollerRef, pages, pageIdPrefix, activePage, onPageSelect]);

  const handleScroll = useCallback(() => {
    setIsScrolling(true);
    if (scrollHideTimerRef.current) {
      window.clearTimeout(scrollHideTimerRef.current);
    }
    scrollHideTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, 1150);

    if (Date.now() >= programmaticScrollUntilRef.current) {
      detectVisiblePage();
    }
  }, [detectVisiblePage]);

  const jumpToPage = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(totalPages, target));
      programmaticScrollUntilRef.current = Date.now() + 500;
      setTrackedPage(clamped);
      onPageSelect?.(clamped);
      const el = document.getElementById(`${pageIdPrefix}${clamped}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [totalPages, onPageSelect, pageIdPrefix]
  );

  return (
    <div className="paginated-viewport">
      {/* Google Drive-style transient scroll page counter pill */}
      <div
        className={`paginated-scroll-badge no-print ${isScrolling ? 'visible' : ''}`}
        aria-live="polite"
      >
        {currentPage} / {totalPages}
      </div>

      <div
        className="desk-scroller"
        ref={scrollerRef}
        onScroll={handleScroll}
        style={{ paddingBottom: 74 }}
      >
        <div
          style={
            spreadMode === 'two-up'
              ? {
                  display: 'flex',
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  alignItems: 'flex-start',
                  gap: 24,
                }
              : {
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 20,
                }
          }
        >
          {pages.map((page) => {
            const scaledWidth = dims.widthPx * zoom;
            const scaledHeight = dims.heightPx * zoom;

            return (
              <div
                key={page.pageNumber}
                id={`${pageIdPrefix}${page.pageNumber}`}
                onClick={() => onPageSelect?.(page.pageNumber)}
                style={{
                  width: scaledWidth,
                  height: scaledHeight,
                  position: 'relative',
                  flexShrink: 0,
                }}
              >
                <div
                  className="doc-page-sheet"
                  style={{
                    width: dims.widthPx,
                    height: dims.heightPx,
                    paddingTop: dims.marginTopPx,
                    paddingRight: dims.marginRightPx,
                    paddingBottom: dims.marginBottomPx,
                    paddingLeft: dims.marginLeftPx,
                    backgroundColor: pageConfig.pageBgColor,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                    margin: 0,
                    outline:
                      currentPage === page.pageNumber && pages.length > 1
                        ? '2px solid color-mix(in srgb, var(--ui-primary) 55%, transparent)'
                        : 'none',
                  }}
                >
                {page.headerHtml && (
                  <div
                    className="doc-page-header"
                    style={{
                      fontSize: `${header.fontSizePt}pt`,
                      color: header.color,
                      borderBottom: header.showBorder ? '1px solid #E5E7EB' : 'none',
                      marginBottom: 8,
                    }}
                  >
                    <span>{page.headerHtml.left}</span>
                    <span style={{ textAlign: 'center' }}>{page.headerHtml.center}</span>
                    <span style={{ textAlign: 'right' }}>{page.headerHtml.right}</span>
                  </div>
                )}

                <div
                  className="doc-content doc-page-body"
                  style={{
                    fontFamily: pageConfig.defaultFontFamily,
                    fontSize: `${pageConfig.defaultFontSizePt}pt`,
                    lineHeight: pageConfig.lineHeight,
                    overflow: 'hidden',
                  }}
                  dangerouslySetInnerHTML={{ __html: page.html }}
                />

                {page.footerHtml && (
                  <div
                    className="doc-page-footer"
                    style={{
                      fontSize: `${footer.fontSizePt}pt`,
                      color: footer.color,
                      borderTop: footer.showBorder ? '1px solid #E5E7EB' : 'none',
                      marginTop: 8,
                    }}
                  >
                    <span>{page.footerHtml.left}</span>
                    <span style={{ textAlign: 'center' }}>{page.footerHtml.center}</span>
                    <span style={{ textAlign: 'right' }}>{page.footerHtml.right}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>

      {/* Floating Google-Drive-style Bottom Page Navigation Pill */}
      <div
        className="paginated-nav-pill no-print"
        role="navigation"
        aria-label="Page navigation"
      >
        <button
          type="button"
          className="paginated-nav-btn"
          title="First Page"
          aria-label="First Page"
          disabled={currentPage <= 1}
          onClick={() => jumpToPage(1)}
        >
          <ChevronsLeft size={15} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="paginated-nav-btn"
          title="Previous Page"
          aria-label="Previous Page"
          disabled={currentPage <= 1}
          onClick={() => jumpToPage(currentPage - 1)}
        >
          <ChevronLeft size={15} strokeWidth={2} />
        </button>
        <span className="paginated-nav-label">
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          className="paginated-nav-btn"
          title="Next Page"
          aria-label="Next Page"
          disabled={currentPage >= totalPages}
          onClick={() => jumpToPage(currentPage + 1)}
        >
          <ChevronRight size={15} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="paginated-nav-btn"
          title="Last Page"
          aria-label="Last Page"
          disabled={currentPage >= totalPages}
          onClick={() => jumpToPage(totalPages)}
        >
          <ChevronsRight size={15} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};

/**
 * Unscaled 1:1 physical sheets container used strictly for window.print() and jsPDF export.
 */
export const PrintExportSheets: React.FC<{
  pages: PaginatedPage[];
  pageConfig: PageConfig;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  exportRef: React.RefObject<HTMLDivElement | null>;
}> = ({ pages, pageConfig, header, footer, exportRef }) => {
  const dims = getPageDimensionsPx(pageConfig, header.enabled, footer.enabled);

  return (
    <div ref={exportRef} className="print-only-container" aria-hidden="true">
      {pages.map((page) => (
        <div
          key={page.pageNumber}
          className="doc-page-sheet"
          style={{
            width: dims.widthPx,
            height: dims.heightPx,
            paddingTop: dims.marginTopPx,
            paddingRight: dims.marginRightPx,
            paddingBottom: dims.marginBottomPx,
            paddingLeft: dims.marginLeftPx,
            backgroundColor: pageConfig.pageBgColor,
            margin: 0,
            boxShadow: 'none',
          }}
        >
          {page.headerHtml && (
            <div
              className="doc-page-header"
              style={{
                fontSize: `${header.fontSizePt}pt`,
                color: header.color,
                borderBottom: header.showBorder ? '1px solid #E5E7EB' : 'none',
                marginBottom: 8,
              }}
            >
              <span>{page.headerHtml.left}</span>
              <span style={{ textAlign: 'center' }}>{page.headerHtml.center}</span>
              <span style={{ textAlign: 'right' }}>{page.headerHtml.right}</span>
            </div>
          )}

          <div
            className="doc-content doc-page-body"
            style={{
              fontFamily: pageConfig.defaultFontFamily,
              fontSize: `${pageConfig.defaultFontSizePt}pt`,
              lineHeight: pageConfig.lineHeight,
              overflow: 'hidden',
            }}
            dangerouslySetInnerHTML={{ __html: page.html }}
          />

          {page.footerHtml && (
            <div
              className="doc-page-footer"
              style={{
                fontSize: `${footer.fontSizePt}pt`,
                color: footer.color,
                borderTop: footer.showBorder ? '1px solid #E5E7EB' : 'none',
                marginTop: 8,
              }}
            >
              <span>{page.footerHtml.left}</span>
              <span style={{ textAlign: 'center' }}>{page.footerHtml.center}</span>
              <span style={{ textAlign: 'right' }}>{page.footerHtml.right}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
