import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ClipboardPaste, Search, Plus } from 'lucide-react';
import type { RibbonCommand } from './Ribbon';
import { EditorContextMenu, type ContextMenuAction } from './EditorContextMenu';
import { FindReplaceBar } from './FindReplaceBar';
import { findTextIndices } from '../engine/findHighlight';

export interface MarkdownHandle {
  applyCommand: (cmd: RibbonCommand) => void;
  insertSnippet: (snippet: string) => void;
  focus: () => void;
  openFind: () => void;
}

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
  spellcheckEnabled?: boolean;
  spellcheckLocale?: string;
  onStepFontSize?: (dir: 1 | -1) => void;
  onOpenAiMedia?: (tab: 'finder' | 'generator' | 'diagram', contextText: string) => void;
  onOpenAiCopilot?: (selectedText: string) => void;
}

export const MarkdownEditor = React.forwardRef<MarkdownHandle, MarkdownEditorProps>(
  ({ value, onChange, spellcheckEnabled = true, spellcheckLocale = 'en-US', onStepFontSize, onOpenAiMedia, onOpenAiCopilot }, ref) => {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const gutterRef = useRef<HTMLDivElement | null>(null);
    const highlightLayerRef = useRef<HTMLDivElement | null>(null);
    const findInputRef = useRef<HTMLInputElement | null>(null);
    const [showFind, setShowFind] = useState(false);
    const [findQuery, setFindQuery] = useState('');
    const [replaceQuery, setReplaceQuery] = useState('');
    const [caseSensitive, setCaseSensitive] = useState(false);
    const [activeMatchIdx, setActiveMatchIdx] = useState(0);
    const [contextMenu, setContextMenu] = useState<{
      position: { x: number; y: number };
      selectionStats: { words: number; chars: number };
    } | null>(null);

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

    const lineCount = React.useMemo(() => Math.max(1, value.split('\n').length), [value]);

    const wrapSelection = (before: string, after: string, placeholder = 'text') => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const prevScrollTop = ta.scrollTop;
      const prevScrollLeft = ta.scrollLeft;
      const selected = value.slice(start, end) || placeholder;
      const next = value.slice(0, start) + before + selected + after + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(start + before.length, start + before.length + selected.length);
        ta.scrollTop = prevScrollTop;
        ta.scrollLeft = prevScrollLeft;
        if (gutterRef.current) gutterRef.current.scrollTop = prevScrollTop;
      });
    };

    const insertAtCursor = (snippet: string) => {
      const ta = textareaRef.current;
      if (!ta) {
        onChange(value + snippet);
        return;
      }
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const prevScrollTop = ta.scrollTop;
      const prevScrollLeft = ta.scrollLeft;
      const next = value.slice(0, start) + snippet + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.focus({ preventScroll: true });
        const pos = start + snippet.length;
        ta.setSelectionRange(pos, pos);
        ta.scrollTop = prevScrollTop;
        ta.scrollLeft = prevScrollLeft;
        if (gutterRef.current) gutterRef.current.scrollTop = prevScrollTop;
      });
    };

    const openFindBar = () => {
      const ta = textareaRef.current;
      if (ta && ta.selectionEnd > ta.selectionStart) {
        const selected = value.slice(ta.selectionStart, ta.selectionEnd);
        if (selected && !selected.includes('\n') && selected.length <= 80) {
          setFindQuery(selected);
        }
      }
      setShowFind(true);
      requestAnimationFrame(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      });
    };

    const matches = useMemo(
      () => (showFind ? findTextIndices(value, findQuery, caseSensitive) : []),
      [showFind, value, findQuery, caseSensitive]
    );
    const clampedMatchIdx = matches.length > 0 ? Math.min(activeMatchIdx, matches.length - 1) : 0;

    useEffect(() => {
      setActiveMatchIdx(0);
    }, [findQuery, caseSensitive]);

    useEffect(() => {
      if (!showFind || matches.length === 0) return;
      const layer = highlightLayerRef.current;
      const ta = textareaRef.current;
      if (!layer || !ta) return;

      const raf = requestAnimationFrame(() => {
        const activeMark = layer.querySelector('mark[data-active-find="true"]') as HTMLElement | null;
        if (!activeMark) return;
        const markTop = activeMark.offsetTop;
        const viewTop = ta.scrollTop;
        const viewBottom = viewTop + ta.clientHeight;
        if (markTop < viewTop + 32 || markTop > viewBottom - 56) {
          const nextTop = Math.max(0, markTop - ta.clientHeight * 0.35);
          ta.scrollTop = nextTop;
          layer.scrollTop = nextTop;
          if (gutterRef.current) gutterRef.current.scrollTop = nextTop;
        }
      });
      return () => cancelAnimationFrame(raf);
    }, [showFind, clampedMatchIdx, matches.length, findQuery]);

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      openFind: () => openFindBar(),
      insertSnippet: (snippet: string) => insertAtCursor(snippet),
      applyCommand: (cmd: RibbonCommand) => {
        switch (cmd.type) {
          case 'bold':
            wrapSelection('**', '**', 'bold text');
            break;
          case 'italic':
            wrapSelection('*', '*', 'italic text');
            break;
          case 'underline':
            wrapSelection('<u>', '</u>', 'underlined text');
            break;
          case 'strike':
            wrapSelection('~~', '~~', 'strikethrough');
            break;
          case 'sup':
            wrapSelection('<sup>', '</sup>', '2');
            break;
          case 'sub':
            wrapSelection('<sub>', '</sub>', 'i');
            break;
          case 'codeInline':
            wrapSelection('`', '`', 'code');
            break;
          case 'kbd':
            wrapSelection('<kbd>', '</kbd>', 'Ctrl+S');
            break;
          case 'tab':
            insertAtCursor('<tab>');
            break;
          case 'codeBlock':
            insertAtCursor('\n```typescript\n// code\n```\n');
            break;
          case 'fontFamily':
            wrapSelection(`<font family="${cmd.value || 'Arial'}">`, '</font>', 'Styled text');
            break;
          case 'fontSize':
            wrapSelection(`<font size="${cmd.value || '14pt'}">`, '</font>', 'Sized text');
            break;
          case 'textColor':
            if (!cmd.value) {
              if (textareaRef.current) {
                const start = textareaRef.current.selectionStart;
                const end = textareaRef.current.selectionEnd;
                const sel = value.slice(start, end);
                const stripped = sel.replace(/<\/?font\b[^>]*>/gi, '');
                if (stripped !== sel) replaceSelectedRange(stripped);
              }
              break;
            }
            wrapSelection(`<font color="${cmd.value}">`, '</font>', 'Colored text');
            break;
          case 'highlightColor':
            if (!cmd.value) {
              if (textareaRef.current) {
                const start = textareaRef.current.selectionStart;
                const end = textareaRef.current.selectionEnd;
                const sel = value.slice(start, end);
                const stripped = sel.replace(/<\/?span\b[^>]*>/gi, '');
                if (stripped !== sel) replaceSelectedRange(stripped);
              }
              break;
            }
            wrapSelection(`<span bgcolor="${cmd.value}">`, '</span>', 'Highlighted text');
            break;
          case 'align':
            wrapSelection(`\n<div align="${cmd.value || 'center'}">\n\n`, '\n\n</div>\n', 'Aligned block');
            break;
          case 'heading':
            insertAtCursor(`\n${'#'.repeat(Number(cmd.value || 1))} Heading\n`);
            break;
          case 'ul':
            insertAtCursor('\n- List item\n- List item\n');
            break;
          case 'ol':
            insertAtCursor('\n1. First item\n2. Second item\n');
            break;
          case 'task':
            insertAtCursor('\n- [ ] Task item\n- [x] Completed item\n');
            break;
          case 'blockquote':
            insertAtCursor('\n> Quoted insight\n');
            break;
          case 'hr':
            insertAtCursor('\n---\n');
            break;
          case 'pageBreak':
            insertAtCursor('\n<!-- pagebreak -->\n\n');
            break;
          case 'link':
            wrapSelection('[', '](https://example.com)', 'Link text');
            break;
          case 'insertHtml':
            if (cmd.value) insertAtCursor(cmd.value);
            break;
          case 'insertMarkdown':
            if (cmd.value) insertAtCursor(cmd.value);
            break;
          case 'insertField':
            insertAtCursor(`{{${cmd.value || 'page'}}}`);
            break;
          case 'paste':
            navigator.clipboard?.readText().then((txt) => {
              if (txt) insertAtCursor(txt);
            }).catch(() => {});
            break;
          case 'copy':
            if (textareaRef.current) {
              const s = textareaRef.current.selectionStart;
              const e = textareaRef.current.selectionEnd;
              const sel = value.slice(s, e);
              if (sel) navigator.clipboard?.writeText(sel).catch(() => {});
            }
            break;
          default:
            break;
        }
      },
    }));

    const handleScroll = () => {
      const ta = textareaRef.current;
      if (!ta) return;
      if (gutterRef.current) {
        gutterRef.current.scrollTop = ta.scrollTop;
      }
      if (highlightLayerRef.current) {
        highlightLayerRef.current.scrollTop = ta.scrollTop;
        highlightLayerRef.current.scrollLeft = ta.scrollLeft;
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopPropagation();
        openFindBar();
        return;
      }
      if (e.key === 'Escape' && showFind) {
        setShowFind(false);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const ta = textareaRef.current;
        if (!ta) {
          if (!e.shiftKey) insertAtCursor('<tab>');
          return;
        }
        const before = value.slice(0, ta.selectionStart);
        const lineStart = before.lastIndexOf('\n') + 1;
        const linePrefix = before.slice(lineStart);
        const inFence = ((before.match(/^(?:```|~~~)/gm) || []).length % 2) === 1;

        if (e.shiftKey) {
          if (before.endsWith('<tab/>')) {
            const start = ta.selectionStart - 6;
            onChange(value.slice(0, start) + value.slice(ta.selectionStart));
            requestAnimationFrame(() => {
              ta.focus();
              ta.setSelectionRange(start, start);
            });
            return;
          }
          if (before.endsWith('<tab>')) {
            const start = ta.selectionStart - 5;
            onChange(value.slice(0, start) + value.slice(ta.selectionStart));
            requestAnimationFrame(() => {
              ta.focus();
              ta.setSelectionRange(start, start);
            });
            return;
          }
          if (linePrefix.startsWith('  ')) {
            const next = value.slice(0, lineStart) + value.slice(lineStart + 2);
            const pos = Math.max(lineStart, ta.selectionStart - 2);
            onChange(next);
            requestAnimationFrame(() => {
              ta.focus();
              ta.setSelectionRange(pos, pos);
            });
          }
          return;
        }

        // Preserve Markdown indentation inside code fences and list item prefixes; insert <tab> everywhere else
        if (inFence || /^\s*(?:[-*+]|\d+\.)\s/.test(linePrefix)) {
          insertAtCursor('  ');
        } else {
          insertAtCursor('<tab>');
        }
      }
    };

    const handlePrevMatch = () => {
      if (matches.length === 0) return;
      setActiveMatchIdx((clampedMatchIdx - 1 + matches.length) % matches.length);
    };

    const handleNextMatch = () => {
      if (matches.length === 0) return;
      setActiveMatchIdx((clampedMatchIdx + 1) % matches.length);
    };

    const handleReplaceCurrent = () => {
      if (matches.length === 0) return;
      const target = matches[clampedMatchIdx];
      if (!target) return;
      const next = value.slice(0, target.start) + replaceQuery + value.slice(target.end);
      onChange(next);
      setActiveMatchIdx((idx) => Math.max(0, Math.min(idx, Math.max(0, matches.length - 2))));
    };

    const handleReplaceAll = () => {
      if (!findQuery || matches.length === 0) return;
      let cursor = 0;
      const chunks: string[] = [];
      for (const m of matches) {
        chunks.push(value.slice(cursor, m.start), replaceQuery);
        cursor = m.end;
      }
      chunks.push(value.slice(cursor));
      onChange(chunks.join(''));
      setActiveMatchIdx(0);
    };

    const highlightedMirrorNodes = useMemo(() => {
      if (!showFind || matches.length === 0) return null;
      const renderedMatches = matches.length <= 1000 ? matches : matches.slice(0, 1000);
      const nodes: React.ReactNode[] = [];
      let cursor = 0;
      renderedMatches.forEach((m, idx) => {
        if (m.start > cursor) {
          nodes.push(value.slice(cursor, m.start));
        }
        const isActive = idx === clampedMatchIdx;
        nodes.push(
          <mark
            key={`${m.start}-${idx}`}
            data-active-find={isActive ? 'true' : undefined}
            style={{
              backgroundColor: isActive ? 'rgba(249, 115, 22, 0.56)' : 'rgba(250, 204, 21, 0.45)',
              color: 'transparent',
              borderRadius: 2,
              boxShadow: isActive ? '0 0 0 1px rgba(234, 88, 12, 0.85)' : undefined,
            }}
          >
            {value.slice(m.start, m.end)}
          </mark>
        );
        cursor = m.end;
      });
      if (cursor < value.length) {
        nodes.push(value.slice(cursor));
      }
      if (value.endsWith('\n')) {
        nodes.push(' ');
      }
      return nodes;
    }, [showFind, matches, clampedMatchIdx, value]);

    const handleContextMenu = (e: React.MouseEvent<HTMLTextAreaElement>) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      if (end <= start) return;

      e.preventDefault();
      const selected = value.slice(start, end);
      const words = selected.trim() ? selected.trim().split(/\s+/).length : 0;
      setContextMenu({
        position: { x: e.clientX, y: e.clientY },
        selectionStats: { words, chars: selected.length },
      });
    };

    const replaceSelectedRange = (replacement: string) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const prevScrollTop = ta.scrollTop;
      const prevScrollLeft = ta.scrollLeft;
      const next = value.slice(0, start) + replacement + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(start, start + replacement.length);
        ta.scrollTop = prevScrollTop;
        ta.scrollLeft = prevScrollLeft;
        if (gutterRef.current) gutterRef.current.scrollTop = prevScrollTop;
      });
    };

    const handleContextAction = (action: ContextMenuAction) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = value.slice(start, end);

      switch (action.type) {
        case 'bold':
          wrapSelection('**', '**', 'bold text');
          return;
        case 'italic':
          wrapSelection('*', '*', 'italic text');
          return;
        case 'underline':
          wrapSelection('<u>', '</u>', 'underlined text');
          return;
        case 'strike':
          wrapSelection('~~', '~~', 'strikethrough');
          return;
        case 'codeInline':
          wrapSelection('`', '`', 'code');
          return;
        case 'kbd':
          wrapSelection('<kbd>', '</kbd>', 'Ctrl+S');
          return;
        case 'highlight':
          wrapSelection('==', '==', 'Highlighted text');
          return;
        case 'textColor':
          if (!action.value) {
            replaceSelectedRange(selected.replace(/<\/?font\b[^>]*>/gi, ''));
          } else {
            wrapSelection(`<font color="${action.value}">`, '</font>', 'Colored text');
          }
          return;
        case 'paragraph':
          replaceSelectedRange(selected.replace(/^#{1,6}\s+|^>\s+|^[-*+]\s+|^\d+\.\s+/gm, ''));
          return;
        case 'heading': {
          const hashes = '#'.repeat(Number(action.value));
          const cleaned = selected.replace(/^#{1,6}\s+/gm, '');
          replaceSelectedRange(
            cleaned
              .split('\n')
              .map((line) => (line.trim() ? `${hashes} ${line}` : line))
              .join('\n')
          );
          return;
        }
        case 'blockquote':
          replaceSelectedRange(
            selected
              .split('\n')
              .map((line) => `> ${line}`)
              .join('\n')
          );
          return;
        case 'ul':
          replaceSelectedRange(
            selected
              .split('\n')
              .map((line) => (line.trim() ? `- ${line}` : line))
              .join('\n')
          );
          return;
        case 'ol':
          replaceSelectedRange(
            selected
              .split('\n')
              .map((line, i) => (line.trim() ? `${i + 1}. ${line}` : line))
              .join('\n')
          );
          return;
        case 'align':
          wrapSelection(`\n<div align="${action.value}">\n\n`, '\n\n</div>\n', 'Aligned block');
          return;
        case 'fontSizeStep':
          onStepFontSize?.(action.dir);
          return;
        case 'case':
          replaceSelectedRange(
            action.value === 'upper'
              ? selected.toUpperCase()
              : action.value === 'lower'
                ? selected.toLowerCase()
                : selected.replace(/\b\w/g, (c) => c.toUpperCase())
          );
          return;
        case 'cut':
          if (selected) navigator.clipboard?.writeText(selected).catch(() => {});
          replaceSelectedRange('');
          return;
        case 'copy':
          if (selected) navigator.clipboard?.writeText(selected).catch(() => {});
          return;
        case 'paste':
        case 'pastePlain':
          navigator.clipboard?.readText().then((txt) => {
            if (txt) replaceSelectedRange(txt);
          }).catch(() => {});
          return;
        case 'selectAll':
          ta.focus();
          ta.setSelectionRange(0, value.length);
          return;
        case 'deleteSelection':
          replaceSelectedRange('');
          return;
        case 'link': {
          const url = window.prompt('Enter URL:', 'https://');
          if (url) wrapSelection('[', `](${url})`, 'link text');
          return;
        }
        case 'wrapLatex':
          wrapSelection('$', '$', 'x^2 + y^2');
          return;
        case 'wrapBox':
          wrapSelection(
            '\n<div bgcolor="#F5F2EB" border-color="#14532D" border-radius="8px" padding="12px">\n',
            '\n</div>\n',
            'Callout text'
          );
          return;
        case 'aiFindImage':
          onOpenAiMedia?.('finder', selected.trim());
          return;
        case 'aiGenerateImage':
          onOpenAiMedia?.('generator', selected.trim());
          return;
        case 'aiCopilotEdit':
          onOpenAiCopilot?.(selected.trim());
          return;
        default:
          return;
      }
    };

    const quickSnippets = [
      { label: 'Page Break (Ctrl+Enter)', code: '\n<!-- pagebreak -->\n\n' },
      { label: '<tab>', code: '<tab>' },
      { label: '<div align="center">', code: '\n<div align="center">\n  Centered content\n</div>\n' },
      { label: '<font>', code: '<font family="Arial" size="18pt" style="bold">Styled Heading</font>' },
      { label: 'CSS Box', code: '\n<div bgcolor="#F5F2EB" border-color="#14532D" border-radius="10px" padding="14px">\n  Callout text\n</div>\n' },
      { label: '$$LaTeX$$', code: '\n$$\n\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)\n$$\n' },
      { label: 'Page X/Y', code: 'Page {{page}} of {{totalPages}}' },
    ];

    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
          overflow: 'hidden',
          background: 'var(--ui-surface-elevated)',
          borderRight: '1px solid var(--ui-border)',
        }}
      >
        {/* Source Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '6px 12px',
            background: 'var(--ui-surface)',
            borderBottom: '1px solid var(--ui-border)',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ui-text-muted)', marginRight: 4 }}>
              Snippets:
            </span>
            {quickSnippets.map((s) => (
              <button
                key={s.label}
                type="button"
                className="ui-btn"
                style={{
                  fontSize: 11,
                  lineHeight: 1,
                  padding: '5px 8px',
                  gap: 4,
                  border: '1px solid var(--ui-border)',
                  background: 'var(--ui-surface-elevated)',
                }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(s.code)}
              >
                <Plus size={11} strokeWidth={2.25} aria-hidden="true" />
                <span>{s.label}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="ui-btn"
              onClick={() => {
                navigator.clipboard?.readText().then((txt) => {
                  if (txt) insertAtCursor(txt);
                }).catch(() => {});
              }}
              title="Paste Markdown or HTML from clipboard"
            >
              <ClipboardPaste size={13} strokeWidth={1.75} />
              <span>Paste</span>
            </button>
            <button
              type="button"
              className={`ui-btn ${showFind ? 'active' : ''}`}
              onClick={() => {
                if (showFind) {
                  setShowFind(false);
                } else {
                  openFindBar();
                }
              }}
              title="Find & Replace (Ctrl+F)"
            >
              <Search size={13} strokeWidth={1.75} />
              <span>Find</span>
            </button>
          </div>
        </div>

        {/* Find & Replace Bar */}
        {showFind && (
          <FindReplaceBar
            findQuery={findQuery}
            onFindQueryChange={setFindQuery}
            replaceQuery={replaceQuery}
            onReplaceQueryChange={setReplaceQuery}
            caseSensitive={caseSensitive}
            onToggleCaseSensitive={() => setCaseSensitive((v) => !v)}
            totalMatches={matches.length}
            activeMatchIndex={clampedMatchIdx}
            onPrev={handlePrevMatch}
            onNext={handleNextMatch}
            onReplaceOne={handleReplaceCurrent}
            onReplaceAll={handleReplaceAll}
            onClose={() => {
              setShowFind(false);
              textareaRef.current?.focus({ preventScroll: true });
            }}
            inputRef={findInputRef}
          />
        )}

        {/* Code Editor Surface */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
          <div
            ref={gutterRef}
            aria-hidden="true"
            style={{
              width: 46,
              padding: '16px 8px 16px 0',
              textAlign: 'right',
              fontFamily: 'var(--font-mono)',
              fontSize: 12.5,
              lineHeight: '21px',
              color: 'var(--ui-text-muted)',
              background: 'var(--ui-surface)',
              borderRight: '1px solid var(--ui-border)',
              overflow: 'hidden',
              userSelect: 'none',
              flexShrink: 0,
            }}
          >
            {Array.from({ length: lineCount }).map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>

          <div
            style={{
              position: 'relative',
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              height: '100%',
              background: 'var(--ui-surface-elevated)',
            }}
          >
            <div
              ref={highlightLayerRef}
              aria-hidden="true"
              className="markdown-highlight-mirror"
              style={{
                position: 'absolute',
                inset: 0,
                padding: '16px 18px',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                lineHeight: '21px',
                tabSize: 2,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'break-word',
                wordBreak: 'normal',
                color: 'transparent',
                background: 'transparent',
                overflow: 'auto',
                scrollbarGutter: 'stable',
                pointerEvents: 'none',
                userSelect: 'none',
                zIndex: 0,
              }}
            >
              {highlightedMirrorNodes}
            </div>

            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onScroll={handleScroll}
              onKeyDown={handleKeyDown}
              onContextMenu={handleContextMenu}
              spellCheck={spellcheckEnabled}
              lang={spellcheckLocale}
              aria-label="Markdown, HTML, and LaTeX Source Editor"
              placeholder="Paste or type Markdown, HTML (<div align=center>, <font family='arial' size='18pt' style='bold'>), CSS styles, LaTeX ($...$, $$...$$), <!-- pagebreak --> or Ctrl+Enter, or {{page}}..."
              style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                height: '100%',
                minHeight: 0,
                overflow: 'auto',
                scrollbarGutter: 'stable',
                border: 'none',
                outline: 'none',
                resize: 'none',
                padding: '16px 18px',
                background: 'transparent',
                color: 'var(--ui-text)',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                lineHeight: '21px',
                tabSize: 2,
              }}
            />
          </div>
        </div>

        <EditorContextMenu
          position={contextMenu?.position || null}
          mode="text"
          editorKind="markdown"
          selectionStats={contextMenu?.selectionStats}
          onAction={handleContextAction}
          onClose={() => setContextMenu(null)}
        />
      </div>
    );
  }
);
MarkdownEditor.displayName = 'MarkdownEditor';
