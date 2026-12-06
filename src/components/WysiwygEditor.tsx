import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import katex from 'katex';
import { renderDocumentToWysiwygHtml, normalizeHtmlAttributes, buildTabHtml } from '../engine/markdownEngine';
import { htmlToMarkdown } from '../engine/htmlToMarkdown';
import { evaluatePageExpression, resolveTemplateString } from '../engine/expressionEvaluator';
import { getPageDimensionsPx, MM_TO_PX } from '../styles/themes';
import type { HeaderFooterConfig, PageConfig } from '../types/document';
import type { RibbonCommand } from './Ribbon';
import {
  EditorContextMenu,
  type ContextMenuAction,
  type MediaSelectionInfo,
} from './EditorContextMenu';
import { useAndroidPinchZoom } from '../utils/androidZoom';

export interface WysiwygHandle {
  applyCommand: (cmd: RibbonCommand) => void;
  insertHtml: (html: string) => void;
  focus: () => void;
  syncFromDom: () => void;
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
  onZoomChange?: (nextZoom: number) => void;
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
    textColor: string;
  }) => void;
  onEditLatexChip: (el: HTMLElement, initialLatex: string, displayMode: boolean) => void;
  onEditFieldChip: (el: HTMLElement, initialExpr: string) => void;
  onOpenImageModal?: () => void;
  onStepFontSize?: (dir: 1 | -1) => void;
  onOpenHeaderFooterModal?: () => void;
  onOpenAiMedia?: (tab: 'finder' | 'generator' | 'diagram', contextText: string) => void;
  onOpenAiCopilot?: (selectedText: string) => void;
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
      onZoomChange,
      showRuler,
      showFormattingGuides,
      spellcheckEnabled,
      spellcheckLocale,
      onActiveFormatsChange,
      onEditLatexChip,
      onEditFieldChip,
      onOpenImageModal,
      onStepFontSize,
      onOpenHeaderFooterModal,
      onOpenAiMedia,
      onOpenAiCopilot,
    },
    ref
  ) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const scrollerRef = useRef<HTMLDivElement | null>(null);
    const canvasLayerRef = useRef<HTMLDivElement | null>(null);
    const lastEmittedMdRef = useRef<string | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const debounceTimerRef = useRef<number | null>(null);
    const selectedMediaElRef = useRef<HTMLElement | null>(null);
    const [sheetHeightPx, setSheetHeightPx] = useState<number>(0);
    const [mediaRect, setMediaRect] = useState<{
      left: number;
      top: number;
      width: number;
      height: number;
    } | null>(null);
    const [contextMenu, setContextMenu] = useState<{
      position: { x: number; y: number };
      mode: 'text' | 'media';
      hasTable: boolean;
      selectionStats?: { words: number; chars: number };
      mediaInfo?: MediaSelectionInfo;
    } | null>(null);

    const dims = getPageDimensionsPx(pageConfig, header.enabled, footer.enabled);

    const syncMediaRect = useCallback(() => {
      const mediaEl = selectedMediaElRef.current;
      const layerEl = canvasLayerRef.current;
      if (!mediaEl || !layerEl || !editorRef.current?.contains(mediaEl)) {
        selectedMediaElRef.current = null;
        setMediaRect(null);
        return;
      }
      const lRect = layerEl.getBoundingClientRect();
      const mRect = mediaEl.getBoundingClientRect();
      if (mRect.width <= 0 || mRect.height <= 0) {
        setMediaRect(null);
        return;
      }
      setMediaRect({
        left: (mRect.left - lRect.left) / zoom,
        top: (mRect.top - lRect.top) / zoom,
        width: mRect.width / zoom,
        height: mRect.height / zoom,
      });
    }, [zoom]);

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
      syncMediaRect();
    }, [syncMediaRect, rawContent, totalPages, pageConfig, header.enabled, footer.enabled]);

    useEffect(() => {
      if (!contextMenu) return;
      const closeMenu = () => setContextMenu(null);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setContextMenu(null);
      };
      window.addEventListener('mousedown', closeMenu);
      window.addEventListener('scroll', closeMenu, true);
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('mousedown', closeMenu);
        window.removeEventListener('scroll', closeMenu, true);
        window.removeEventListener('keydown', onKey);
      };
    }, [contextMenu]);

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
        el.querySelector('img, svg, table, hr, .mark-tab, .mark-latex-inline, .mark-latex-block, .mark-field-chip, .mark-page-break')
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
        const sel = window.getSelection();
        const editorEl = editorRef.current;
        const cleanText = (editorEl?.textContent || '').replace(/\u200B/g, '').trim();
        const inEditor = Boolean(sel && sel.anchorNode && editorEl?.contains(sel.anchorNode));

        const bold = inEditor || cleanText ? document.queryCommandState('bold') : false;
        const italic = inEditor || cleanText ? document.queryCommandState('italic') : false;
        const underline = inEditor || cleanText ? document.queryCommandState('underline') : false;
        const strike = inEditor || cleanText ? document.queryCommandState('strikeThrough') : false;
        let align = 'left';
        if (inEditor) {
          if (document.queryCommandState('justifyCenter')) align = 'center';
          else if (document.queryCommandState('justifyRight')) align = 'right';
          else if (document.queryCommandState('justifyFull')) align = 'justify';
        }

        const anchorEl =
          sel && sel.anchorNode
            ? sel.anchorNode.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode.parentElement
            : null;
        const explicitFont = anchorEl?.closest('font') as HTMLElement | null;

        let fontFamily = '';
        let fontSize = `${pageConfig.defaultFontSizePt}pt`;
        let textColor = '';

        if (!cleanText && (!explicitFont || !editorEl?.contains(explicitFont))) {
          fontFamily = '';
        } else if (explicitFont && editorEl?.contains(explicitFont)) {
          fontFamily = explicitFont.style.fontFamily || explicitFont.getAttribute('family') || pageConfig.defaultFontFamily;
          textColor = explicitFont.getAttribute('color') || explicitFont.style.color || '';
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
          const colorSpan = anchorEl.closest('[style*="color"]') as HTMLElement | null;
          if (colorSpan && editorEl.contains(colorSpan)) {
            textColor = colorSpan.style.color || '';
          }
          if (comp.fontSize) {
            const px = parseFloat(comp.fontSize);
            if (!Number.isNaN(px)) {
              fontSize = `${Math.round((px * 72) / 96)}pt`;
            }
          }
        }
        onActiveFormatsChange({ bold, italic, underline, strike, align, fontFamily, fontSize, textColor });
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

    const unwrapEmptyFontNode = (node: HTMLElement) => {
      if (node.tagName.toUpperCase() !== 'FONT') return;
      const hasOtherAttrs =
        Boolean(node.getAttribute('family') || node.getAttribute('face') || node.getAttribute('data-font-family')) ||
        Boolean(node.getAttribute('size') || node.getAttribute('data-font-size')) ||
        Boolean(node.getAttribute('color') || node.style.color) ||
        Boolean(node.getAttribute('bgcolor') || node.getAttribute('data-bgcolor') || node.style.backgroundColor) ||
        Boolean(node.getAttribute('data-font-style') || node.style.fontFamily || node.style.fontSize || node.style.fontWeight || node.style.fontStyle);
      if (!hasOtherAttrs) {
        const parent = node.parentNode;
        if (!parent) return;
        while (node.firstChild) {
          parent.insertBefore(node.firstChild, node);
        }
        parent.removeChild(node);
      }
    };

    const clearInlineColorAttr = (kind: 'color' | 'bgcolor') => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
      const range = sel.getRangeAt(0);
      const anchorEl =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as HTMLElement)
          : range.commonAncestorContainer.parentElement;

      const cleanTarget = (el: HTMLElement) => {
        if (kind === 'color') {
          el.removeAttribute('color');
          el.style.color = '';
        } else {
          el.removeAttribute('bgcolor');
          el.removeAttribute('data-bgcolor');
          el.style.backgroundColor = '';
        }
        unwrapEmptyFontNode(el);
      };

      const ancestorFont = anchorEl?.closest('font, span[style]') as HTMLElement | null;
      if (ancestorFont && editorRef.current.contains(ancestorFont)) {
        cleanTarget(ancestorFont);
      }
      editorRef.current.querySelectorAll('font, span[style], span[bgcolor]').forEach((node) => {
        if (range.intersectsNode(node)) {
          cleanTarget(node as HTMLElement);
        }
      });
      emitMarkdownNow();
      inspectSelectionFormats();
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

    const executeCommand = (cmd: RibbonCommand) => {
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
          case 'textColor': {
            if (!cmd.value) {
              clearInlineColorAttr('color');
              return;
            }
            const sel = window.getSelection();
            if (!sel || sel.isCollapsed) {
              wrapSelectionWithFont({ color: cmd.value });
              return;
            }
            try {
              document.execCommand('styleWithCSS', false, 'false');
            } catch {
              // ignore if unsupported
            }
            document.execCommand('foreColor', false, cmd.value);
            editorRef.current?.querySelectorAll('font[color]').forEach((f) => {
              if (!f.getAttribute('data-orig-tag')) {
                f.setAttribute('data-orig-tag', 'font');
              }
            });
            saveSelection();
            emitMarkdownNow();
            inspectSelectionFormats();
            return;
          }
          case 'highlightColor':
            if (!cmd.value) {
              clearInlineColorAttr('bgcolor');
              return;
            }
            wrapSelectionWithFont({ bgcolor: cmd.value });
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
          case 'tab':
            insertHtmlAtCursor(buildTabHtml());
            return;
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
      };

    useImperativeHandle(ref, () => ({
      focus: () => editorRef.current?.focus(),
      insertHtml: (html: string) => insertHtmlAtCursor(html),
      applyCommand: (cmd: RibbonCommand) => executeCommand(cmd),
      syncFromDom: () => emitMarkdownNow(),
    }));

    const selectMediaElement = (el: HTMLElement | null) => {
      selectedMediaElRef.current = el;
      syncMediaRect();
    };

    const getMediaInfo = (mediaEl: HTMLElement): MediaSelectionInfo => {
      const mRect = mediaEl.getBoundingClientRect();
      const widthLabel =
        mediaEl.style.width ||
        mediaEl.getAttribute('width') ||
        `${Math.round(mRect.width / zoom)}px`;
      const container = mediaEl.closest('figure, div[align], div[data-align], p') as HTMLElement | null;
      const align =
        mediaEl.getAttribute('align') ||
        mediaEl.getAttribute('data-align') ||
        mediaEl.style.float ||
        container?.getAttribute('align') ||
        container?.getAttribute('data-align') ||
        container?.style.textAlign ||
        'left';
      const radiusPx = parseFloat(mediaEl.style.borderRadius || '0');
      const hasCaption = Boolean(mediaEl.closest('figure')?.querySelector('figcaption'));
      return {
        tagName: mediaEl.tagName.toUpperCase() === 'SVG' ? 'SVG' : 'IMG',
        widthLabel,
        align: align.toLowerCase(),
        rounded: Number.isFinite(radiusPx) && radiusPx >= 6,
        hasCaption,
      };
    };

    const startMediaResize = (
      handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w',
      e: React.PointerEvent<HTMLDivElement>
    ) => {
      e.preventDefault();
      e.stopPropagation();
      const mediaEl = selectedMediaElRef.current;
      const layerEl = canvasLayerRef.current;
      if (!mediaEl || !layerEl) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const startBox = mediaEl.getBoundingClientRect();
      const startW = startBox.width / zoom;
      const startH = startBox.height / zoom;
      const aspect = startW / Math.max(1, startH);
      const maxBodyW = Math.max(80, dims.widthPx - dims.marginLeftPx - dims.marginRightPx);
      const isCorner = handle.length === 2;
      let latestW = Math.round(startW);
      let latestH = Math.round(startH);

      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startX) / zoom;
        const dy = (ev.clientY - startY) / zoom;

        if (isCorner) {
          const sx = handle.includes('w') ? -dx : dx;
          const sy = handle.includes('n') ? -dy : dy;
          const deltaW = Math.abs(sx) >= Math.abs(sy * aspect) ? sx : sy * aspect;
          latestW = Math.max(28, Math.min(maxBodyW, Math.round(startW + deltaW)));
          latestH = Math.max(20, Math.round(latestW / aspect));
          mediaEl.style.width = `${latestW}px`;
          if (mediaEl.tagName.toUpperCase() === 'IMG') {
            mediaEl.style.height = 'auto';
            mediaEl.removeAttribute('height');
          } else {
            mediaEl.style.height = `${latestH}px`;
          }
        } else if (handle === 'e' || handle === 'w') {
          const sx = handle === 'w' ? -dx : dx;
          latestW = Math.max(28, Math.min(maxBodyW, Math.round(startW + sx)));
          latestH = Math.round(startH);
          mediaEl.style.width = `${latestW}px`;
          mediaEl.style.height = `${latestH}px`;
        } else {
          const sy = handle === 'n' ? -dy : dy;
          latestW = Math.round(startW);
          latestH = Math.max(24, Math.min(1100, Math.round(startH + sy)));
          mediaEl.style.width = `${latestW}px`;
          mediaEl.style.height = `${latestH}px`;
        }

        const lRect = layerEl.getBoundingClientRect();
        const mRect = mediaEl.getBoundingClientRect();
        setMediaRect({
          left: (mRect.left - lRect.left) / zoom,
          top: (mRect.top - lRect.top) / zoom,
          width: mRect.width / zoom,
          height: mRect.height / zoom,
        });
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        mediaEl.setAttribute('width', `${latestW}px`);
        if (isCorner && mediaEl.tagName.toUpperCase() === 'IMG') {
          mediaEl.removeAttribute('height');
          mediaEl.style.height = 'auto';
        } else {
          mediaEl.setAttribute('height', `${latestH}px`);
        }
        emitMarkdownNow();
        updateHeightGuide();
        syncMediaRect();
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
      setContextMenu(null);
      const target = e.target as HTMLElement;
      const latexEl = target.closest('.mark-latex-inline, .mark-latex-block') as HTMLElement | null;
      if (latexEl) {
        selectMediaElement(null);
        e.preventDefault();
        const tex = latexEl.getAttribute('data-latex') || '';
        const isBlock = latexEl.classList.contains('mark-latex-block');
        onEditLatexChip(latexEl, tex, isBlock);
        return;
      }

      const fieldEl = target.closest('.mark-field-chip') as HTMLElement | null;
      if (fieldEl) {
        selectMediaElement(null);
        e.preventDefault();
        const expr = fieldEl.getAttribute('data-expr') || 'page';
        onEditFieldChip(fieldEl, expr);
        return;
      }

      const breakEl = target.closest('.mark-page-break') as HTMLElement | null;
      if (breakEl && e.detail === 2) {
        selectMediaElement(null);
        breakEl.remove();
        emitMarkdownNow();
        return;
      }

      const mediaEl = target.closest('img, svg') as HTMLElement | null;
      if (
        mediaEl &&
        editorRef.current?.contains(mediaEl) &&
        !mediaEl.closest('.mark-latex-inline, .mark-latex-block, .mark-field-chip')
      ) {
        selectMediaElement(mediaEl);
        return;
      }

      selectMediaElement(null);
    };

    const removePrecedingTabNode = (): boolean => {
      const sel = window.getSelection();
      if (!sel || !sel.isCollapsed || sel.rangeCount === 0 || !editorRef.current) return false;
      const range = sel.getRangeAt(0);
      const container = range.startContainer;
      const offset = range.startOffset;

      let candidate: Node | null = null;
      if (container.nodeType === Node.TEXT_NODE) {
        if (offset === 0) {
          candidate = container.previousSibling;
        } else {
          // Ignore zero-width chars if any
          const beforeText = (container.textContent || '').slice(0, offset).replace(/\u200B/g, '');
          if (beforeText.length === 0) {
            candidate = container.previousSibling;
          }
        }
      } else if (container.nodeType === Node.ELEMENT_NODE && offset > 0) {
        candidate = container.childNodes[offset - 1] || null;
      }

      if (
        candidate &&
        candidate.nodeType === Node.ELEMENT_NODE &&
        (candidate as HTMLElement).classList.contains('mark-tab')
      ) {
        const parent = candidate.parentNode;
        if (!parent) return false;
        const idx = Array.prototype.indexOf.call(parent.childNodes, candidate);
        candidate.parentNode?.removeChild(candidate);
        const nextRange = document.createRange();
        nextRange.setStart(parent, Math.max(0, Math.min(idx, parent.childNodes.length)));
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
        emitMarkdownNow();
        return true;
      }
      return false;
    };

    const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        if (selectedMediaElRef.current) {
          selectMediaElement(null);
        }
        const sel = window.getSelection();
        const anchorNode = sel?.anchorNode;
        const anchorEl =
          anchorNode?.nodeType === Node.ELEMENT_NODE
            ? (anchorNode as HTMLElement)
            : anchorNode?.parentElement;

        if (anchorEl?.closest('pre')) {
          if (!e.shiftKey) {
            document.execCommand('insertText', false, '  ');
            emitMarkdownNow();
          }
          return;
        }

        if (e.shiftKey) {
          if (!removePrecedingTabNode() && anchorEl?.closest('li')) {
            document.execCommand('outdent');
            emitMarkdownNow();
          }
          return;
        }

        saveSelection();
        insertHtmlAtCursor(buildTabHtml());
        return;
      }

      const mediaEl = selectedMediaElRef.current;
      if (mediaEl && editorRef.current?.contains(mediaEl)) {
        if (e.key === 'Escape') {
          selectMediaElement(null);
          return;
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target as HTMLElement)?.closest('figcaption')) {
          e.preventDefault();
          const figure = mediaEl.closest('figure');
          if (figure && editorRef.current.contains(figure)) {
            figure.remove();
          } else {
            mediaEl.remove();
          }
          selectMediaElement(null);
          emitMarkdownNow();
          return;
        }
      }

      if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (removePrecedingTabNode()) {
          e.preventDefault();
        }
      }
    };

    const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      const mediaEl = target.closest('img, svg') as HTMLElement | null;
      if (
        mediaEl &&
        editorRef.current?.contains(mediaEl) &&
        !mediaEl.closest('.mark-latex-inline, .mark-latex-block, .mark-field-chip')
      ) {
        e.preventDefault();
        selectMediaElement(mediaEl);
        setContextMenu({
          position: { x: e.clientX, y: e.clientY },
          mode: 'media',
          hasTable: false,
          mediaInfo: getMediaInfo(mediaEl),
        });
        return;
      }

      const sel = window.getSelection();
      if (
        sel &&
        !sel.isCollapsed &&
        sel.rangeCount > 0 &&
        editorRef.current?.contains(sel.anchorNode) &&
        sel.toString().length > 0
      ) {
        e.preventDefault();
        const range = sel.getRangeAt(0);
        savedRangeRef.current = range.cloneRange();
        const selectedStr = sel.toString();
        const words = selectedStr.trim() ? selectedStr.trim().split(/\s+/).length : 0;
        const anchorEl =
          sel.anchorNode?.nodeType === Node.ELEMENT_NODE
            ? (sel.anchorNode as HTMLElement)
            : sel.anchorNode?.parentElement;
        const hasTable = Boolean(anchorEl?.closest('table'));
        setContextMenu({
          position: { x: e.clientX, y: e.clientY },
          mode: 'text',
          hasTable,
          selectionStats: { words, chars: selectedStr.length },
        });
      }
    };

    const handleContextAction = (action: ContextMenuAction) => {
      const mediaEl = selectedMediaElRef.current;

      // Media-specific actions
      if (action.type.startsWith('media') && mediaEl && editorRef.current?.contains(mediaEl)) {
        switch (action.type) {
          case 'mediaWidth':
            mediaEl.setAttribute('width', action.value);
            mediaEl.removeAttribute('height');
            mediaEl.style.width = action.value;
            mediaEl.style.height = 'auto';
            emitMarkdownNow();
            syncMediaRect();
            return;
          case 'mediaResetSize':
            mediaEl.removeAttribute('width');
            mediaEl.removeAttribute('height');
            mediaEl.style.width = '';
            mediaEl.style.height = '';
            emitMarkdownNow();
            syncMediaRect();
            return;
          case 'mediaAlign': {
            const parentBlock = mediaEl.closest('figure, div[align], div[data-align]') as HTMLElement | null;
            if (parentBlock && editorRef.current.contains(parentBlock) && parentBlock !== editorRef.current) {
              parentBlock.setAttribute('align', action.value);
              parentBlock.setAttribute('data-align', action.value);
              parentBlock.style.textAlign = action.value;
            } else {
              mediaEl.setAttribute('align', action.value);
              mediaEl.setAttribute('data-align', action.value);
              if (action.value === 'center') {
                mediaEl.style.float = '';
                mediaEl.style.display = 'block';
                mediaEl.style.marginLeft = 'auto';
                mediaEl.style.marginRight = 'auto';
              } else {
                mediaEl.style.display = '';
                mediaEl.style.marginLeft = '';
                mediaEl.style.marginRight = '';
                mediaEl.style.float = action.value;
              }
            }
            emitMarkdownNow();
            syncMediaRect();
            return;
          }
          case 'mediaToggleRounded': {
            const currentlyRounded = parseFloat(mediaEl.style.borderRadius || '0') >= 6;
            mediaEl.style.borderRadius = currentlyRounded ? '0px' : '10px';
            emitMarkdownNow();
            return;
          }
          case 'mediaCaption': {
            const existingFig = mediaEl.closest('figure');
            const currentCap = existingFig?.querySelector('figcaption')?.textContent || '';
            const nextCap = window.prompt('Figure caption (leave blank to remove):', currentCap);
            if (nextCap === null) return;
            if (existingFig && editorRef.current.contains(existingFig)) {
              const capEl = existingFig.querySelector('figcaption');
              if (!nextCap.trim()) {
                capEl?.remove();
              } else if (capEl) {
                capEl.textContent = nextCap.trim();
              } else {
                const fc = document.createElement('figcaption');
                fc.textContent = nextCap.trim();
                existingFig.appendChild(fc);
              }
            } else if (nextCap.trim()) {
              const fig = document.createElement('figure');
              fig.setAttribute('align', 'center');
              mediaEl.parentNode?.insertBefore(fig, mediaEl);
              fig.appendChild(mediaEl);
              const fc = document.createElement('figcaption');
              fc.textContent = nextCap.trim();
              fig.appendChild(fc);
            }
            emitMarkdownNow();
            syncMediaRect();
            return;
          }
          case 'mediaAlt': {
            const curAlt = mediaEl.getAttribute('alt') || '';
            const nextAlt = window.prompt('Image alt text:', curAlt);
            if (nextAlt !== null) {
              mediaEl.setAttribute('alt', nextAlt);
              emitMarkdownNow();
            }
            return;
          }
          case 'mediaCopyMarkup': {
            const markup = htmlToMarkdown(mediaEl.closest('figure')?.outerHTML || mediaEl.outerHTML).trim();
            navigator.clipboard?.writeText(markup).catch(() => {});
            return;
          }
          case 'mediaReplace':
            onOpenImageModal?.();
            return;
          case 'mediaDelete': {
            const fig = mediaEl.closest('figure');
            if (fig && editorRef.current.contains(fig)) {
              fig.remove();
            } else {
              mediaEl.remove();
            }
            selectMediaElement(null);
            emitMarkdownNow();
            return;
          }
          default:
            return;
        }
      }

      // Text / Selection actions
      restoreSelection();
      const sel = window.getSelection();
      const selectedText = sel?.toString() || '';

      switch (action.type) {
        case 'bold':
        case 'italic':
        case 'underline':
        case 'strike':
        case 'clearFormat':
        case 'paragraph':
        case 'blockquote':
        case 'ul':
        case 'ol':
        case 'codeInline':
        case 'kbd':
          executeCommand(action);
          return;
        case 'heading':
          executeCommand({ type: 'heading', value: action.value });
          return;
        case 'align':
          executeCommand({ type: 'align', value: action.value });
          return;
        case 'highlight':
          wrapSelectionWithFont({ bgcolor: '#FEF08A' });
          return;
        case 'textColor':
          executeCommand({ type: 'textColor', value: action.value });
          return;
        case 'fontSizeStep':
          onStepFontSize?.(action.dir);
          return;
        case 'cut':
          if (selectedText) navigator.clipboard?.writeText(selectedText).catch(() => {});
          document.execCommand('cut');
          emitMarkdownNow();
          return;
        case 'copy':
          if (selectedText) navigator.clipboard?.writeText(selectedText).catch(() => {});
          document.execCommand('copy');
          return;
        case 'copyMarkdown': {
          if (sel && sel.rangeCount > 0) {
            const temp = document.createElement('div');
            temp.appendChild(sel.getRangeAt(0).cloneContents());
            const md = htmlToMarkdown(temp.innerHTML).trim() || selectedText;
            navigator.clipboard?.writeText(md).catch(() => {});
          }
          return;
        }
        case 'paste':
        case 'pastePlain':
          navigator.clipboard?.readText().then((txt) => {
            if (txt) {
              document.execCommand('insertText', false, txt);
              emitMarkdownNow();
            }
          }).catch(() => {});
          return;
        case 'selectAll':
          if (editorRef.current && sel) {
            const range = document.createRange();
            range.selectNodeContents(editorRef.current);
            sel.removeAllRanges();
            sel.addRange(range);
            savedRangeRef.current = range.cloneRange();
            inspectSelectionFormats();
          }
          return;
        case 'deleteSelection':
          document.execCommand('delete');
          emitMarkdownNow();
          return;
        case 'case': {
          if (!selectedText) return;
          const next =
            action.value === 'upper'
              ? selectedText.toUpperCase()
              : action.value === 'lower'
                ? selectedText.toLowerCase()
                : selectedText.replace(/\b\w/g, (ch) => ch.toUpperCase());
          document.execCommand('insertText', false, next);
          emitMarkdownNow();
          return;
        }
        case 'link':
          executeCommand({ type: 'link' });
          return;
        case 'wrapLatex': {
          const tex = selectedText.trim() || 'x^2 + y^2 = r^2';
          const rendered = katex.renderToString(tex, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
          insertHtmlAtCursor(
            `<span class="mark-latex-inline" data-latex="${tex.replace(/"/g, '&quot;')}" contenteditable="false">${rendered}</span>&nbsp;`
          );
          return;
        }
        case 'wrapBox': {
          const content = selectedText.trim() || 'Callout content';
          insertHtmlAtCursor(
            `<div bgcolor="#F5F2EB" border-color="#14532D" border-radius="8px" padding="12px">${content}</div><p><br/></p>`
          );
          return;
        }
        case 'aiFindImage':
          onOpenAiMedia?.('finder', selectedText.trim());
          return;
        case 'aiGenerateImage':
          onOpenAiMedia?.('generator', selectedText.trim());
          return;
        case 'aiCopilotEdit':
          onOpenAiCopilot?.(selectedText.trim());
          return;
        case 'tableRowAbove':
        case 'tableRowBelow':
        case 'tableColRight':
        case 'tableDeleteRow':
        case 'tableDeleteTable': {
          const anchor = sel?.anchorNode;
          const cell = (anchor?.nodeType === 1 ? (anchor as HTMLElement) : anchor?.parentElement)?.closest(
            'td, th'
          ) as HTMLTableCellElement | null;
          const row = cell?.closest('tr') as HTMLTableRowElement | null;
          const table = row?.closest('table') as HTMLTableElement | null;
          if (!table || !row || !cell) return;

          if (action.type === 'tableDeleteTable') {
            table.remove();
            emitMarkdownNow();
            return;
          }
          if (action.type === 'tableDeleteRow') {
            if (table.querySelectorAll('tr').length <= 1) table.remove();
            else row.remove();
            emitMarkdownNow();
            return;
          }
          if (action.type === 'tableRowAbove' || action.type === 'tableRowBelow') {
            const newRow = document.createElement('tr');
            const colCount = row.children.length || 1;
            for (let i = 0; i < colCount; i += 1) {
              const td = document.createElement('td');
              td.textContent = 'Cell';
              newRow.appendChild(td);
            }
            if (action.type === 'tableRowAbove') row.parentNode?.insertBefore(newRow, row);
            else row.parentNode?.insertBefore(newRow, row.nextSibling);
            emitMarkdownNow();
            return;
          }
          if (action.type === 'tableColRight') {
            const colIdx = Array.from(row.children).indexOf(cell);
            table.querySelectorAll('tr').forEach((r) => {
              const isHeader = r.parentElement?.tagName === 'THEAD';
              const newCell = document.createElement(isHeader ? 'th' : 'td');
              newCell.textContent = isHeader ? 'Header' : 'Cell';
              const refChild = r.children[colIdx + 1] || null;
              r.insertBefore(newCell, refChild);
            });
            emitMarkdownNow();
          }
          return;
        }
        default:
          return;
      }
    };

    useAndroidPinchZoom(scrollerRef, zoom, onZoomChange);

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
      <div className="desk-scroller" ref={scrollerRef}>
        <div
          style={{
            width: Math.round(dims.widthPx * zoom),
            minHeight:
              zoom > 1
                ? Math.round(
                    Math.max(
                      dims.heightPx,
                      sheetHeightPx + dims.marginTopPx + dims.marginBottomPx + 40
                    ) * zoom
                  )
                : undefined,
            margin: '0 auto',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: dims.widthPx,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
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

            {/* Header Preview (Click to customize) */}
            {header.enabled && (
              <div
                className="doc-page-header"
                onClick={() => onOpenHeaderFooterModal?.()}
                title="Click to edit or disable Page Header"
                style={{
                  fontSize: `${header.fontSizePt}pt`,
                  color: header.color,
                  borderBottom: header.showBorder ? '1px solid #E5E7EB' : 'none',
                  marginBottom: 10,
                  cursor: onOpenHeaderFooterModal ? 'pointer' : 'default',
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
            <div ref={canvasLayerRef} style={{ position: 'relative', flex: 1 }}>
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
                onKeyDown={handleEditorKeyDown}
                onMouseUp={saveSelection}
                onClick={handleCanvasClick}
                onContextMenu={handleContextMenu}
                onLoadCapture={() => {
                  updateHeightGuide();
                  syncMediaRect();
                }}
                style={{
                  minHeight: dims.bodyHeightPx,
                  fontFamily: pageConfig.defaultFontFamily,
                  fontSize: `${pageConfig.defaultFontSizePt}pt`,
                  lineHeight: pageConfig.lineHeight,
                }}
              />

              {/* MS Word-style Mouse Resize Handles for Selected Images / Vectors */}
              {mediaRect && (
                <div
                  className="no-print mark-media-resizer"
                  contentEditable={false}
                  style={{
                    left: mediaRect.left,
                    top: mediaRect.top,
                    width: mediaRect.width,
                    height: mediaRect.height,
                  }}
                >
                  {(
                    [
                      { id: 'nw', left: '0%', top: '0%', cursor: 'nwse-resize' },
                      { id: 'n', left: '50%', top: '0%', cursor: 'ns-resize' },
                      { id: 'ne', left: '100%', top: '0%', cursor: 'nesw-resize' },
                      { id: 'e', left: '100%', top: '50%', cursor: 'ew-resize' },
                      { id: 'se', left: '100%', top: '100%', cursor: 'nwse-resize' },
                      { id: 's', left: '50%', top: '100%', cursor: 'ns-resize' },
                      { id: 'sw', left: '0%', top: '100%', cursor: 'nesw-resize' },
                      { id: 'w', left: '0%', top: '50%', cursor: 'ew-resize' },
                    ] as const
                  ).map((h) => (
                    <div
                      key={h.id}
                      className="mark-resize-handle"
                      data-resize-handle={h.id}
                      style={{ left: h.left, top: h.top, cursor: h.cursor }}
                      onPointerDown={(ev) => startMediaResize(h.id, ev)}
                    />
                  ))}
                  <div className="mark-resize-badge">
                    {Math.round(mediaRect.width)} x {Math.round(mediaRect.height)} px
                  </div>
                </div>
              )}
            </div>

            {/* Footer Preview (Click to customize or disable) */}
            {footer.enabled && (
              <div
                className="doc-page-footer"
                onClick={() => onOpenHeaderFooterModal?.()}
                title="Click to customize or disable Footer (including 'Mark Document')"
                style={{
                  fontSize: `${footer.fontSizePt}pt`,
                  color: footer.color,
                  borderTop: footer.showBorder ? '1px solid #E5E7EB' : 'none',
                  marginTop: 12,
                  cursor: onOpenHeaderFooterModal ? 'pointer' : 'default',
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
        <EditorContextMenu
          position={contextMenu?.position || null}
          mode={contextMenu?.mode || 'text'}
          editorKind="wysiwyg"
          selectionStats={contextMenu?.selectionStats}
          hasTable={contextMenu?.hasTable}
          mediaInfo={contextMenu?.mediaInfo}
          onAction={handleContextAction}
          onClose={() => setContextMenu(null)}
        />
      </div>
    );
  }
);
WysiwygEditor.displayName = 'WysiwygEditor';
