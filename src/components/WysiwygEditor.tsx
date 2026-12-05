import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { renderDocumentToWysiwygHtml, normalizeHtmlAttributes } from '../engine/markdownEngine';
import { htmlToMarkdown } from '../engine/htmlToMarkdown';
import { evaluatePageExpression, resolveTemplateString } from '../engine/expressionEvaluator';
import { getPageDimensionsPx, MM_TO_PX } from '../styles/themes';
import type { HeaderFooterConfig, PageConfig } from '../types/document';
import type { RibbonCommand } from './Ribbon';

export interface WysiwygHandle {
  applyCommand: (cmd: RibbonCommand) => void;
  insertHtml: (html: string) => void;
  focus: () => void;
}

interface WysiwygEditorProps {
  rawContent: string;
  onChange: (newMarkdown: string) => void;
  title: string;
  pageConfig: PageConfig;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  totalPages: number;
  wordCount: number;
  zoom: number;
  showRuler: boolean;
  showFormattingGuides: boolean;
  spellcheckEnabled: boolean;
  spellcheckLocale: string;
  onActiveFormatsChange: (formats: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    align: string;
    fontFamily: string;
    fontSize: string;
  }) => void;
  onEditLatexChip: (el: HTMLElement, initialLatex: string, displayMode: boolean) => void;
  onEditFieldChip: (el: HTMLElement, initialExpr: string) => void;
}

export const WysiwygEditor = React.forwardRef<WysiwygHandle, WysiwygEditorProps>(
  (
    {
      rawContent,
      onChange,
      title,
      pageConfig,
      header,
      footer,
      totalPages,
      wordCount,
      zoom,
      showRuler,
      showFormattingGuides,
      spellcheckEnabled,
      spellcheckLocale,
      onActiveFormatsChange,
      onEditLatexChip,
      onEditFieldChip,
    },
    ref
  ) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastEmittedMdRef = useRef<string | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const debounceTimerRef = useRef<number | null>(null);
    const [sheetHeightPx, setSheetHeightPx] = useState<number>(0);

    const dims = getPageDimensionsPx(pageConfig, header.enabled, footer.enabled);

    // Sync external rawContent -> WYSIWYG DOM only when change didn't originate from this editor
    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      if (lastEmittedMdRef.current === rawContent) return;

      el.innerHTML = renderDocumentToWysiwygHtml(rawContent);
      lastEmittedMdRef.current = rawContent;
      refreshChipsDisplay();
      updateHeightGuide();
      inspectSelectionFormats();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rawContent]);

    useEffect(() => {
      return () => {
        if (debounceTimerRef.current) {
          window.clearTimeout(debounceTimerRef.current);
        }
      };
    }, []);

    // Update dynamic {{page}} / {{totalPages}} chips display whenever counts change
    useEffect(() => {
      refreshChipsDisplay();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [totalPages, wordCount, title]);

    const refreshChipsDisplay = () => {
      const el = editorRef.current;
      if (!el) return;
      const now = new Date();
      const ctx = {
        page: 1,
        currentPage: 1,
        totalPages: Math.max(1, totalPages),
        title,
        wordCount,
        date: now.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }),
        time: now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
        year: now.getFullYear(),
      };
      el.querySelectorAll('.mark-field-chip[data-expr]').forEach((chip) => {
        const expr = chip.getAttribute('data-expr') || '';
        chip.textContent = evaluatePageExpression(expr, ctx);
      });
    };

    const updateHeightGuide = () => {
      if (editorRef.current) {
        setSheetHeightPx(editorRef.current.scrollHeight);
      }
    };

    const emitMarkdownNow = () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const el = editorRef.current;
      if (!el) return;
      // If user backspaced all visible text and no special nodes remain, clear empty formatting wrappers
      const hasVisibleText = Boolean((el.textContent || '').replace(/\u200B/g, '').trim());
      const hasRichBlocks = Boolean(
        el.querySelector('img, svg, table, hr, .mark-latex-inline, .mark-latex-block, .mark-field-chip, .mark-page-break')
      );
      if (!hasVisibleText && !hasRichBlocks && !el.querySelector('font[data-explicit-empty="true"]')) {
        if (el.innerHTML !== '' && el.innerHTML !== '<p><br></p>') {
          el.innerHTML = '';
        }
      }
      const md = htmlToMarkdown(el.innerHTML);
      lastEmittedMdRef.current = md;
      onChange(md);
      updateHeightGuide();
      inspectSelectionFormats();
    };

    const scheduleEmitMarkdown = () => {
      const el = editorRef.current;
      if (el) {
        el.querySelectorAll('font[data-explicit-empty="true"]').forEach((f) => {
          const clean = (f.textContent || '').replace(/\u200B/g, '');
          if (clean.length > 0) {
            f.removeAttribute('data-explicit-empty');
          }
        });
      }
      inspectSelectionFormats();
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        emitMarkdownNow();
      }, 140);
    };

    const saveSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
      const range = sel.getRangeAt(0);
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
        inspectSelectionFormats();
      }
    };

    const restoreSelection = () => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();
      const sel = window.getSelection();
      if (sel && savedRangeRef.current) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
    };

    const inspectSelectionFormats = () => {
      try {
        const bold = document.queryCommandState('bold');
        const italic = document.queryCommandState('italic');
        const underline = document.queryCommandState('underline');
        const strike = document.queryCommandState('strikeThrough');
        let align = 'left';
        if (document.queryCommandState('justifyCenter')) align = 'center';
        else if (document.queryCommandState('justifyRight')) align = 'right';
        else if (document.queryCommandState('justifyFull')) align = 'justify';

        const sel = window.getSelection();
        const editorEl = editorRef.current;
        const cleanText = (editorEl?.textContent || '').replace(/\u200B/g, '').trim();
        const anchorEl =
          sel && sel.anchorNode
            ? sel.anchorNode.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode.parentElement
            : null;
        const explicitFont = anchorEl?.closest('font') as HTMLElement | null;

        let fontFamily = '';
        let fontSize = `${pageConfig.defaultFontSizePt}pt`;

        if (!cleanText && (!explicitFont || !editorEl?.contains(explicitFont))) {
          fontFamily = '';
        } else if (explicitFont && editorEl?.contains(explicitFont)) {
          fontFamily = explicitFont.style.fontFamily || explicitFont.getAttribute('family') || pageConfig.defaultFontFamily;
          const comp = window.getComputedStyle(explicitFont);
          if (comp.fontSize) {
            const px = parseFloat(comp.fontSize);
            if (!Number.isNaN(px)) {
              fontSize = `${Math.round((px * 72) / 96)}pt`;
            }
          }
        } else if (cleanText && anchorEl && editorEl?.contains(anchorEl)) {
          const comp = window.getComputedStyle(anchorEl);
          fontFamily = comp.fontFamily || pageConfig.defaultFontFamily;
          if (comp.fontSize) {
            const px = parseFloat(comp.fontSize);
            if (!Number.isNaN(px)) {
              fontSize = `${Math.round((px * 72) / 96)}pt`;
            }
          }
        }
        onActiveFormatsChange({ bold, italic, underline, strike, align, fontFamily, fontSize });
      } catch {
        // ignore selection inspection errors
      }
    };

    const insertHtmlAtCursor = (rawHtml: string) => {
      restoreSelection();
      const normalized = normalizeHtmlAttributes(rawHtml);
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
      const range = sel.getRangeAt(0);
      range.deleteContents();

      const temp = document.createElement('div');
      temp.innerHTML = normalized;
      const frag = document.createDocumentFragment();
      let lastNode: Node | null = null;
      while (temp.firstChild) {
        lastNode = temp.firstChild;
        frag.appendChild(lastNode);
      }
      range.insertNode(frag);
      if (lastNode) {
        const nextRange = document.createRange();
        nextRange.setStartAfter(lastNode);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
      }
      refreshChipsDisplay();
      emitMarkdownNow();
    };

    const wrapSelectionWithFont = (attrs: {
      family?: string;
      size?: string;
      color?: string;
      bgcolor?: string;
    }) => {
      restoreSelection();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      const anchorEl =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as HTMLElement)
          : range.commonAncestorContainer.parentElement;
      const existingFont = anchorEl?.closest('font') as HTMLElement | null;

      // Reuse existing <font> wrapper when modifying the same span to avoid nested <font> chains
      if (
        existingFont &&
        editorRef.current?.contains(existingFont) &&
        (range.collapsed || existingFont.textContent === range.toString())
      ) {
        existingFont.setAttribute('data-orig-tag', 'font');
        if (attrs.family) {
          existingFont.setAttribute('family', attrs.family);
          existingFont.setAttribute('data-font-family', attrs.family);
          existingFont.style.fontFamily = attrs.family;
        }
        if (attrs.size) {
          existingFont.setAttribute('size', attrs.size);
          existingFont.setAttribute('data-font-size', attrs.size);
          existingFont.style.fontSize = attrs.size;
        }
        if (attrs.color) {
          existingFont.setAttribute('color', attrs.color);
          existingFont.style.color = attrs.color;
        }
        if (attrs.bgcolor) {
          existingFont.setAttribute('bgcolor', attrs.bgcolor);
          existingFont.setAttribute('data-bgcolor', attrs.bgcolor);
          existingFont.style.backgroundColor = attrs.bgcolor;
        }
        emitMarkdownNow();
        inspectSelectionFormats();
        return;
      }

      const fontEl = document.createElement('font');
      fontEl.setAttribute('data-orig-tag', 'font');
      if (attrs.family) {
        fontEl.setAttribute('family', attrs.family);
        fontEl.setAttribute('data-font-family', attrs.family);
        fontEl.style.fontFamily = attrs.family;
      }
      if (attrs.size) {
        fontEl.setAttribute('size', attrs.size);
        fontEl.setAttribute('data-font-size', attrs.size);
        fontEl.style.fontSize = attrs.size;
      }
      if (attrs.color) {
        fontEl.setAttribute('color', attrs.color);
        fontEl.style.color = attrs.color;
      }
      if (attrs.bgcolor) {
        fontEl.setAttribute('bgcolor', attrs.bgcolor);
        fontEl.setAttribute('data-bgcolor', attrs.bgcolor);
        fontEl.style.backgroundColor = attrs.bgcolor;
      }

      if (range.collapsed) {
        fontEl.setAttribute('data-explicit-empty', 'true');
        const zwsp = document.createTextNode('\u200B');
        fontEl.appendChild(zwsp);
        range.insertNode(fontEl);
        range.setStart(zwsp, 1);
        range.collapse(true);
      } else {
        const extracted = range.extractContents();
        fontEl.appendChild(extracted);
        range.insertNode(fontEl);
        range.selectNodeContents(fontEl);
      }
      sel.removeAllRanges();
      sel.addRange(range);
      savedRangeRef.current = range.cloneRange();
      emitMarkdownNow();
      inspectSelectionFormats();
    };

    useImperativeHandle(ref, () => ({
      focus: () => editorRef.current?.focus(),
      insertHtml: (html: string) => insertHtmlAtCursor(html),
      applyCommand: (cmd: RibbonCommand) => {
        restoreSelection();
        switch (cmd.type) {
          case 'bold':
            document.execCommand('bold');
            break;
          case 'italic':
            document.execCommand('italic');
            break;
          case 'underline':
            document.execCommand('underline');
            break;
          case 'strike':
            document.execCommand('strikeThrough');
            break;
          case 'sup':
            document.execCommand('superscript');
            break;
          case 'sub':
            document.execCommand('subscript');
            break;
          case 'clearFormat':
            document.execCommand('removeFormat');
            break;
          case 'fontFamily':
            wrapSelectionWithFont({ family: cmd.value || 'Arial' });
            return;
          case 'fontSize':
            wrapSelectionWithFont({ size: cmd.value || '14pt' });
            return;
          case 'textColor':
            wrapSelectionWithFont({ color: cmd.value || '#14532D' });
            return;
          case 'highlightColor':
            wrapSelectionWithFont({ bgcolor: cmd.value || '#FEF08A' });
            return;
          case 'align': {
            const val = cmd.value || 'left';
            const execMap: Record<string, string> = {
              left: 'justifyLeft',
              center: 'justifyCenter',
              right: 'justifyRight',
              justify: 'justifyFull',
            };
            document.execCommand(execMap[val] || 'justifyLeft');
            // Ensure current block also carries clean align attribute
            const sel = window.getSelection();
            const anchor = sel?.anchorNode;
            const block = (anchor?.nodeType === 1 ? (anchor as HTMLElement) : anchor?.parentElement)?.closest(
              'p, div, h1, h2, h3, h4, h5, h6'
            ) as HTMLElement | null;
            if (block && editorRef.current && block !== editorRef.current) {
              block.setAttribute('align', val);
              block.style.textAlign = val;
            }
            break;
          }
          case 'ul':
            document.execCommand('insertUnorderedList');
            break;
          case 'ol':
            document.execCommand('insertOrderedList');
            break;
          case 'task':
            insertHtmlAtCursor('<ul><li><input type="checkbox" /> Task item</li></ul>');
            return;
          case 'blockquote':
            document.execCommand('formatBlock', false, 'blockquote');
            break;
          case 'paragraph':
            document.execCommand('formatBlock', false, 'p');
            break;
          case 'heading':
            document.execCommand('formatBlock', false, `h${cmd.value || '1'}`);
            break;
          case 'codeInline': {
            const sel = window.getSelection()?.toString() || 'code';
            insertHtmlAtCursor(`<code>${sel}</code>`);
            return;
          }
          case 'kbd': {
            const sel = window.getSelection()?.toString() || 'Ctrl+S';
            insertHtmlAtCursor(`<kbd>${sel}</kbd>&nbsp;`);
            return;
          }
          case 'codeBlock':
            insertHtmlAtCursor('<pre><code class="language-typescript">// Write code here\n</code></pre><p><br/></p>');
            return;
          case 'hr':
            insertHtmlAtCursor('<hr /><p><br/></p>');
            return;
          case 'pageBreak':
            insertHtmlAtCursor(
              '<div class="mark-page-break" contenteditable="false" data-page-break="true">Page Break</div><p><br/></p>'
            );
            return;
          case 'link': {
            const url = window.prompt('Enter URL:', 'https://');
            if (url) {
              const selText = window.getSelection()?.toString() || url;
              insertHtmlAtCursor(`<a href="${url}">${selText}</a>`);
            }
            return;
          }
          case 'insertHtml':
            if (cmd.value) insertHtmlAtCursor(cmd.value);
            return;
          case 'insertField': {
            const expr = cmd.value || 'page';
            insertHtmlAtCursor(
              `<span class="mark-field-chip" data-expr="${expr}" contenteditable="false">{{${expr}}}</span>`
            );
            return;
          }
          case 'copy':
            document.execCommand('copy');
            break;
          case 'paste':
            navigator.clipboard?.readText().then((txt) => {
              if (txt) document.execCommand('insertText', false, txt);
            }).catch(() => {});
            return;
          default:
            break;
        }
        emitMarkdownNow();
        inspectSelectionFormats();
      },
    }));

    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      const latexEl = target.closest('.mark-latex-inline, .mark-latex-block') as HTMLElement | null;
      if (latexEl) {
        e.preventDefault();
        const tex = latexEl.getAttribute('data-latex') || '';
        const isBlock = latexEl.classList.contains('mark-latex-block');
        onEditLatexChip(latexEl, tex, isBlock);
        return;
      }

      const fieldEl = target.closest('.mark-field-chip') as HTMLElement | null;
      if (fieldEl) {
        e.preventDefault();
        const expr = fieldEl.getAttribute('data-expr') || 'page';
        onEditFieldChip(fieldEl, expr);
        return;
      }

      const breakEl = target.closest('.mark-page-break') as HTMLElement | null;
      if (breakEl && e.detail === 2) {
        // Double click a page break to remove it
        breakEl.remove();
        emitMarkdownNow();
      }
    };

    // Ruler marks in cm
    const rulerWidthPx = dims.widthPx;
    const cmPx = 10 * MM_TO_PX;
    const totalCms = Math.floor(dims.widthMm / 10);

    // Compute live overflow guide positions inside the editable sheet
    const overflowGuideTops: number[] = [];
    if (sheetHeightPx > dims.bodyHeightPx) {
      let y = dims.bodyHeightPx;
      while (y < sheetHeightPx) {
        overflowGuideTops.push(y);
        y += dims.bodyHeightPx;
      }
    }

    const now = new Date();
    const headerFooterCtx = {
      page: 1,
      currentPage: 1,
      totalPages: Math.max(1, totalPages),
      title,
      wordCount,
      date: now.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }),
      time: now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
      year: now.getFullYear(),
    };

    return (
      <div className="desk-scroller">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
          }}
        >
          {/* Horizontal Word-style Ruler */}
          {showRuler && (
            <div
              className="no-print"
              style={{
                width: rulerWidthPx,
                height: 24,
                background: 'var(--ui-surface)',
                border: '1px solid var(--ui-border)',
                borderRadius: 'var(--radius-sm)',
                marginBottom: 12,
                position: 'relative',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-sm)',
                userSelect: 'none',
              }}
            >
              {/* Left & Right Margin Shading */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: dims.marginLeftPx,
                  background: 'color-mix(in srgb, var(--ui-text-muted) 15%, transparent)',
                  borderRight: '1px solid var(--ui-secondary)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: dims.marginRightPx,
                  background: 'color-mix(in srgb, var(--ui-text-muted) 15%, transparent)',
                  borderLeft: '1px solid var(--ui-secondary)',
                }}
              />
              {Array.from({ length: totalCms + 1 }).map((_, cm) => (
                <div
                  key={cm}
                  style={{
                    position: 'absolute',
                    left: cm * cmPx,
                    bottom: 0,
                    height: cm % 2 === 0 ? 11 : 6,
                    borderLeft: '1px solid var(--ui-text-muted)',
                    fontSize: 9,
                    paddingLeft: 2,
                    color: 'var(--ui-text-muted)',
                    lineHeight: '10px',
                  }}
                >
                  {cm > 0 && cm % 2 === 0 ? cm : ''}
                </div>
              ))}
            </div>
          )}

          {/* Editable Word Sheet */}
          <div
            className="doc-page-sheet is-wysiwyg"
            style={{
              width: dims.widthPx,
              minHeight: dims.heightPx,
              height: 'auto',
              paddingTop: dims.marginTopPx,
              paddingRight: dims.marginRightPx,
              paddingBottom: dims.marginBottomPx,
              paddingLeft: dims.marginLeftPx,
              backgroundColor: pageConfig.pageBgColor,
              overflow: 'visible',
              pageBreakAfter: 'auto',
              breakAfter: 'auto',
            }}
          >
            {/* Margin Guides Overlay */}
            {showFormattingGuides && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: dims.marginTopPx,
                  right: dims.marginRightPx,
                  bottom: dims.marginBottomPx,
                  left: dims.marginLeftPx,
                  border: '1px dashed rgba(180, 83, 9, 0.25)',
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Header Preview */}
            {header.enabled && (
              <div
                className="doc-page-header"
                style={{
                  fontSize: `${header.fontSizePt}pt`,
                  color: header.color,
                  borderBottom: header.showBorder ? '1px solid #E5E7EB' : 'none',
                  marginBottom: 10,
                }}
              >
                <span>{resolveTemplateString(header.left, headerFooterCtx)}</span>
                <span style={{ textAlign: 'center' }}>
                  {resolveTemplateString(header.center, headerFooterCtx)}
                </span>
                <span style={{ textAlign: 'right' }}>
                  {resolveTemplateString(header.right, headerFooterCtx)}
                </span>
              </div>
            )}

            {/* Main Editable Body */}
            <div style={{ position: 'relative', flex: 1 }}>
              {/* Automatic Page Overflow Indicators */}
              {overflowGuideTops.map((topPx, i) => (
                <div
                  key={topPx}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: -dims.marginLeftPx,
                    right: -dims.marginRightPx,
                    top: topPx,
                    borderTop: '1px dashed rgba(180, 83, 9, 0.4)',
                    pointerEvents: 'none',
                    zIndex: 5,
                    display: 'flex',
                    justifyContent: 'flex-end',
                  }}
                >
                  <span
                    style={{
                      background: '#FEF3C7',
                      color: '#92400E',
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '1px 7px',
                      borderRadius: '0 0 0 6px',
                      border: '1px solid #F59E0B',
                      borderTop: 'none',
                      borderRight: 'none',
                    }}
                  >
                    Auto Page {i + 2}
                  </span>
                </div>
              ))}

              <div
                ref={editorRef}
                className="doc-content"
                contentEditable
                suppressContentEditableWarning
                spellCheck={spellcheckEnabled}
                lang={spellcheckLocale}
                onInput={scheduleEmitMarkdown}
                onBlur={emitMarkdownNow}
                onKeyUp={saveSelection}
                onMouseUp={saveSelection}
                onClick={handleCanvasClick}
                style={{
                  minHeight: dims.bodyHeightPx,
                  fontFamily: pageConfig.defaultFontFamily,
                  fontSize: `${pageConfig.defaultFontSizePt}pt`,
                  lineHeight: pageConfig.lineHeight,
                }}
              />
            </div>

            {/* Footer Preview */}
            {footer.enabled && (
              <div
                className="doc-page-footer"
                style={{
                  fontSize: `${footer.fontSizePt}pt`,
                  color: footer.color,
                  borderTop: footer.showBorder ? '1px solid #E5E7EB' : 'none',
                  marginTop: 12,
                }}
              >
                <span>{resolveTemplateString(footer.left, headerFooterCtx)}</span>
                <span style={{ textAlign: 'center' }}>
                  {resolveTemplateString(footer.center, headerFooterCtx)}
                </span>
                <span style={{ textAlign: 'right' }}>
                  {resolveTemplateString(footer.right, headerFooterCtx)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);
WysiwygEditor.displayName = 'WysiwygEditor';
