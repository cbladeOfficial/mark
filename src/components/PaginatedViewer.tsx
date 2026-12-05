import React from 'react';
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

  return (
    <div className="desk-scroller" ref={containerRef}>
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
              {/* Floating Page Tag */}
              <div
                className="no-print"
                style={{
                  position: 'absolute',
                  top: -20,
                  right: 2,
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: activePage === page.pageNumber ? 'var(--ui-primary)' : 'var(--ui-text-muted)',
                }}
              >
                Page {page.pageNumber} of {page.totalPages}
              </div>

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
                    activePage === page.pageNumber
                      ? '2px solid var(--ui-primary)'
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
