import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Keyboard,
  Highlighter,
  RemoveFormatting,
  Scissors,
  Copy,
  ClipboardPaste,
  FileCode2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link2,
  Sigma,
  SquareCode,
  Trash2,
  CaseUpper,
  CaseLower,
  Type,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  Quote,
  List,
  ListOrdered,
  Table2,
  Image as ImageIcon,
  Captions,
  RefreshCw,
  Square,
  CheckSquare,
  AArrowUp,
  AArrowDown,
  Wand2,
  Sparkles,
} from 'lucide-react';

export type ContextMenuAction =
  | { type: 'bold' }
  | { type: 'italic' }
  | { type: 'underline' }
  | { type: 'strike' }
  | { type: 'codeInline' }
  | { type: 'kbd' }
  | { type: 'highlight' }
  | { type: 'textColor'; value: string }
  | { type: 'clearFormat' }
  | { type: 'cut' }
  | { type: 'copy' }
  | { type: 'copyMarkdown' }
  | { type: 'paste' }
  | { type: 'pastePlain' }
  | { type: 'selectAll' }
  | { type: 'deleteSelection' }
  | { type: 'paragraph' }
  | { type: 'heading'; value: '1' | '2' | '3' }
  | { type: 'blockquote' }
  | { type: 'ul' }
  | { type: 'ol' }
  | { type: 'align'; value: 'left' | 'center' | 'right' | 'justify' }
  | { type: 'case'; value: 'upper' | 'lower' | 'title' }
  | { type: 'fontSizeStep'; dir: 1 | -1 }
  | { type: 'link' }
  | { type: 'wrapLatex' }
  | { type: 'wrapBox' }
  | { type: 'aiFindImage' }
  | { type: 'aiGenerateImage' }
  | { type: 'aiCopilotEdit' }
  | { type: 'tableRowAbove' }
  | { type: 'tableRowBelow' }
  | { type: 'tableColRight' }
  | { type: 'tableDeleteRow' }
  | { type: 'tableDeleteTable' }
  | { type: 'mediaAlign'; value: 'left' | 'center' | 'right' }
  | { type: 'mediaWidth'; value: string }
  | { type: 'mediaResetSize' }
  | { type: 'mediaToggleRounded' }
  | { type: 'mediaCaption' }
  | { type: 'mediaAlt' }
  | { type: 'mediaCopyMarkup' }
  | { type: 'mediaReplace' }
  | { type: 'mediaDelete' };

export interface MediaSelectionInfo {
  tagName: 'IMG' | 'SVG';
  widthLabel: string;
  align: string;
  rounded: boolean;
  hasCaption: boolean;
}

export interface ContextMenuProps {
  position: { x: number; y: number } | null;
  mode: 'text' | 'media';
  editorKind: 'wysiwyg' | 'markdown';
  selectionStats?: { words: number; chars: number };
  hasTable?: boolean;
  mediaInfo?: MediaSelectionInfo;
  onAction: (action: ContextMenuAction) => void;
  onClose: () => void;
}

export const EditorContextMenu: React.FC<ContextMenuProps> = ({
  position,
  mode,
  editorKind,
  selectionStats,
  hasTable = false,
  mediaInfo,
  onAction,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!position || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 10;
    const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
    setCoords({
      left: Math.min(Math.max(pad, position.x), maxLeft),
      top: Math.min(Math.max(pad, position.y), maxTop),
    });
  }, [position, mode, hasTable, editorKind]);

  if (!position) return null;

  const trigger = (action: ContextMenuAction) => {
    onClose();
    onAction(action);
  };

  return (
    <div
      ref={menuRef}
      className="no-print mark-context-menu"
      role="menu"
      aria-label="Selection Context Menu"
      style={{
        position: 'fixed',
        left: coords.left,
        top: coords.top,
        zIndex: 120,
        width: mode === 'media' ? 256 : 268,
        background: 'var(--ui-surface-elevated)',
        color: 'var(--ui-text)',
        border: '1px solid var(--ui-border)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-lg)',
        padding: 6,
        fontSize: 12.5,
        userSelect: 'none',
      }}
      onMouseDown={(e) => {
        // Prevent losing the document text/image selection when clicking menu items
        e.preventDefault();
        e.stopPropagation();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {mode === 'media' && mediaInfo ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={headerLabelStyle}>
            <ImageIcon size={12} strokeWidth={2} />
            <span>
              {mediaInfo.tagName === 'SVG' ? 'Vector Graphic' : 'Image'} ({mediaInfo.widthLabel})
            </span>
          </div>

          {/* Width Presets */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, padding: '2px 2px 4px' }}>
            {['25%', '50%', '75%', '100%'].map((pct) => (
              <button
                key={pct}
                type="button"
                className="ctx-mini-btn"
                title={`Resize to ${pct} width`}
                onClick={() => trigger({ type: 'mediaWidth', value: pct })}
              >
                {pct}
              </button>
            ))}
          </div>

          {/* Alignment Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, padding: '0 2px 4px' }}>
            <button
              type="button"
              className={`ctx-mini-btn ${mediaInfo.align === 'left' ? 'active' : ''}`}
              title="Align Left"
              onClick={() => trigger({ type: 'mediaAlign', value: 'left' })}
            >
              <AlignLeft size={13} />
            </button>
            <button
              type="button"
              className={`ctx-mini-btn ${mediaInfo.align === 'center' ? 'active' : ''}`}
              title="Align Center"
              onClick={() => trigger({ type: 'mediaAlign', value: 'center' })}
            >
              <AlignCenter size={13} />
            </button>
            <button
              type="button"
              className={`ctx-mini-btn ${mediaInfo.align === 'right' ? 'active' : ''}`}
              title="Align Right"
              onClick={() => trigger({ type: 'mediaAlign', value: 'right' })}
            >
              <AlignRight size={13} />
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="Reset Original Size"
              onClick={() => trigger({ type: 'mediaResetSize' })}
            >
              <RefreshCw size={12} />
            </button>
          </div>

          <div style={dividerStyle} />

          <MenuItemRow
            icon={<Captions size={14} />}
            label={mediaInfo.hasCaption ? 'Edit Figure Caption' : 'Add Figure Caption'}
            onClick={() => trigger({ type: 'mediaCaption' })}
          />
          {mediaInfo.tagName === 'IMG' && (
            <>
              <MenuItemRow
                icon={<Type size={14} />}
                label="Edit Alt Text"
                onClick={() => trigger({ type: 'mediaAlt' })}
              />
              <MenuItemRow
                icon={mediaInfo.rounded ? <CheckSquare size={14} /> : <Square size={14} />}
                label="Rounded Corners"
                onClick={() => trigger({ type: 'mediaToggleRounded' })}
              />
            </>
          )}
          <MenuItemRow
            icon={<Copy size={14} />}
            label="Copy Image Markup"
            onClick={() => trigger({ type: 'mediaCopyMarkup' })}
          />
          <MenuItemRow
            icon={<ImageIcon size={14} />}
            label="Replace Image..."
            onClick={() => trigger({ type: 'mediaReplace' })}
          />

          <div style={dividerStyle} />

          <MenuItemRow
            icon={<Trash2 size={14} />}
            label="Delete Graphic"
            shortcut="Del"
            danger
            onClick={() => trigger({ type: 'mediaDelete' })}
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Mini Formatting Toolbar (MS Word style) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: editorKind === 'wysiwyg' ? 'repeat(8, 1fr)' : 'repeat(7, 1fr)',
              gap: 3,
              paddingBottom: 5,
              borderBottom: '1px solid var(--ui-border)',
              marginBottom: 2,
            }}
          >
            <MiniIconBtn title="Bold (Ctrl+B)" onClick={() => trigger({ type: 'bold' })}>
              <Bold size={13} strokeWidth={2.1} />
            </MiniIconBtn>
            <MiniIconBtn title="Italic (Ctrl+I)" onClick={() => trigger({ type: 'italic' })}>
              <Italic size={13} strokeWidth={2} />
            </MiniIconBtn>
            <MiniIconBtn title="Underline (Ctrl+U)" onClick={() => trigger({ type: 'underline' })}>
              <Underline size={13} strokeWidth={2} />
            </MiniIconBtn>
            <MiniIconBtn title="Strikethrough" onClick={() => trigger({ type: 'strike' })}>
              <Strikethrough size={13} strokeWidth={2} />
            </MiniIconBtn>
            <MiniIconBtn title="Inline Code" onClick={() => trigger({ type: 'codeInline' })}>
              <Code size={13} strokeWidth={2} />
            </MiniIconBtn>
            <MiniIconBtn title="Keyboard Key (<kbd>)" onClick={() => trigger({ type: 'kbd' })}>
              <Keyboard size={13} strokeWidth={1.85} />
            </MiniIconBtn>
            <MiniIconBtn title="Highlight Selection" onClick={() => trigger({ type: 'highlight' })}>
              <Highlighter size={13} strokeWidth={1.85} />
            </MiniIconBtn>
            {editorKind === 'wysiwyg' && (
              <MiniIconBtn title="Clear Formatting" onClick={() => trigger({ type: 'clearFormat' })}>
                <RemoveFormatting size={13} strokeWidth={1.85} />
              </MiniIconBtn>
            )}
          </div>

          {/* Text Forecolor Quick Swatches */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 4,
              padding: '3px 4px 5px',
              borderBottom: '1px solid var(--ui-border)',
              marginBottom: 2,
            }}
          >
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ui-text-muted)', letterSpacing: '0.03em' }}>
              Forecolor
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="ctx-mini-btn"
                style={{ height: 20, padding: '0 5px', fontSize: 10 }}
                title="Reset to default text color"
                onClick={() => trigger({ type: 'textColor', value: '' })}
              >
                Auto
              </button>
              {['#1A1916', '#14532D', '#1D4ED8', '#B91C1C', '#B45309', '#7E22CE'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  title={`Apply text forecolor ${hex}`}
                  onClick={() => trigger({ type: 'textColor', value: hex })}
                  style={{
                    width: 15,
                    height: 15,
                    borderRadius: '50%',
                    border: '1px solid rgba(0,0,0,0.22)',
                    background: hex,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                />
              ))}
              <label
                title="Choose custom text forecolor"
                style={{
                  width: 17,
                  height: 17,
                  borderRadius: 4,
                  border: '1px solid var(--ui-border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  fontWeight: 800,
                  cursor: 'pointer',
                  position: 'relative',
                  background: 'var(--ui-surface)',
                }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                A
                <input
                  type="color"
                  defaultValue="#B91C1C"
                  onChange={(e) => trigger({ type: 'textColor', value: e.target.value })}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                />
              </label>
            </div>
          </div>

          {/* Clipboard */}
          <MenuItemRow icon={<Scissors size={14} />} label="Cut" shortcut="Ctrl+X" onClick={() => trigger({ type: 'cut' })} />
          <MenuItemRow icon={<Copy size={14} />} label="Copy" shortcut="Ctrl+C" onClick={() => trigger({ type: 'copy' })} />
          {editorKind === 'wysiwyg' && (
            <MenuItemRow
              icon={<FileCode2 size={14} />}
              label="Copy as Markdown"
              onClick={() => trigger({ type: 'copyMarkdown' })}
            />
          )}
          <MenuItemRow icon={<ClipboardPaste size={14} />} label="Paste" shortcut="Ctrl+V" onClick={() => trigger({ type: 'paste' })} />
          <MenuItemRow
            icon={<ClipboardPaste size={14} />}
            label="Paste Plain Text"
            onClick={() => trigger({ type: 'pastePlain' })}
          />

          <div style={dividerStyle} />

          {/* Block Style / Alignment / Size Strip */}
          <div style={subLabelStyle}>Turn Into &amp; Align</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, padding: '0 2px' }}>
            <MiniIconBtn title="Paragraph" onClick={() => trigger({ type: 'paragraph' })}>
              <Pilcrow size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Heading 1" onClick={() => trigger({ type: 'heading', value: '1' })}>
              <Heading1 size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Heading 2" onClick={() => trigger({ type: 'heading', value: '2' })}>
              <Heading2 size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Heading 3" onClick={() => trigger({ type: 'heading', value: '3' })}>
              <Heading3 size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Quote" onClick={() => trigger({ type: 'blockquote' })}>
              <Quote size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Bulleted List" onClick={() => trigger({ type: 'ul' })}>
              <List size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Numbered List" onClick={() => trigger({ type: 'ol' })}>
              <ListOrdered size={13} />
            </MiniIconBtn>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 3, padding: '2px 2px 0' }}>
            <MiniIconBtn title="Align Left" onClick={() => trigger({ type: 'align', value: 'left' })}>
              <AlignLeft size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Align Center" onClick={() => trigger({ type: 'align', value: 'center' })}>
              <AlignCenter size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Align Right" onClick={() => trigger({ type: 'align', value: 'right' })}>
              <AlignRight size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Justify" onClick={() => trigger({ type: 'align', value: 'justify' })}>
              <AlignJustify size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Increase Font Size" onClick={() => trigger({ type: 'fontSizeStep', dir: 1 })}>
              <AArrowUp size={13} />
            </MiniIconBtn>
            <MiniIconBtn title="Decrease Font Size" onClick={() => trigger({ type: 'fontSizeStep', dir: -1 })}>
              <AArrowDown size={13} />
            </MiniIconBtn>
          </div>

          <div style={dividerStyle} />

          {/* Text Case Transform */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, padding: '0 2px' }}>
            <button
              type="button"
              className="ctx-mini-btn"
              title="Convert to UPPERCASE"
              onClick={() => trigger({ type: 'case', value: 'upper' })}
            >
              <CaseUpper size={13} />
              <span>UPPER</span>
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="Convert to lowercase"
              onClick={() => trigger({ type: 'case', value: 'lower' })}
            >
              <CaseLower size={13} />
              <span>lower</span>
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="Convert to Title Case"
              onClick={() => trigger({ type: 'case', value: 'title' })}
            >
              <Type size={12} />
              <span>Title</span>
            </button>
          </div>

          <div style={dividerStyle} />

          {/* Wrap Selection */}
          <MenuItemRow icon={<Link2 size={14} />} label="Insert / Edit Link" shortcut="Ctrl+K" onClick={() => trigger({ type: 'link' })} />
          <MenuItemRow icon={<Sigma size={14} />} label="Wrap as LaTeX Equation" onClick={() => trigger({ type: 'wrapLatex' })} />
          <MenuItemRow icon={<SquareCode size={14} />} label="Wrap in Callout Box" onClick={() => trigger({ type: 'wrapBox' })} />

          <div style={dividerStyle} />

          {/* AI Context Media & Copilot Actions */}
          <MenuItemRow icon={<Sparkles size={14} />} label="AI Copilot: Edit / Enhance..." onClick={() => trigger({ type: 'aiCopilotEdit' })} />
          <MenuItemRow icon={<ImageIcon size={14} />} label="AI Find Image for Selection..." onClick={() => trigger({ type: 'aiFindImage' })} />
          <MenuItemRow icon={<Wand2 size={14} />} label="AI Generate Image / Diagram..." onClick={() => trigger({ type: 'aiGenerateImage' })} />

          {editorKind === 'wysiwyg' && hasTable && (
            <>
              <div style={dividerStyle} />
              <div style={subLabelStyle}>
                <Table2 size={11} /> Table Operations
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, padding: '0 2px' }}>
                <button type="button" className="ctx-mini-btn" onClick={() => trigger({ type: 'tableRowAbove' })}>
                  + Row Above
                </button>
                <button type="button" className="ctx-mini-btn" onClick={() => trigger({ type: 'tableRowBelow' })}>
                  + Row Below
                </button>
                <button type="button" className="ctx-mini-btn" onClick={() => trigger({ type: 'tableColRight' })}>
                  + Col Right
                </button>
                <button
                  type="button"
                  className="ctx-mini-btn"
                  style={{ color: '#B91C1C' }}
                  onClick={() => trigger({ type: 'tableDeleteRow' })}
                >
                  Delete Row
                </button>
              </div>
              <MenuItemRow
                icon={<Trash2 size={14} />}
                label="Delete Entire Table"
                danger
                onClick={() => trigger({ type: 'tableDeleteTable' })}
              />
            </>
          )}

          <div style={dividerStyle} />

          <MenuItemRow label="Select All" shortcut="Ctrl+A" onClick={() => trigger({ type: 'selectAll' })} />
          <MenuItemRow
            icon={<Trash2 size={14} />}
            label="Delete Selection"
            shortcut="Del"
            danger
            onClick={() => trigger({ type: 'deleteSelection' })}
          />

          {selectionStats && (
            <div
              style={{
                borderTop: '1px solid var(--ui-border)',
                marginTop: 2,
                padding: '5px 8px 2px',
                fontSize: 11,
                color: 'var(--ui-text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>Selection</span>
              <span>
                {selectionStats.words} {selectionStats.words === 1 ? 'word' : 'words'} · {selectionStats.chars} chars
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const MiniIconBtn: React.FC<{
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, onClick, children }) => (
  <button type="button" className="ctx-mini-btn" title={title} onClick={onClick}>
    {children}
  </button>
);

const MenuItemRow: React.FC<{
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  danger?: boolean;
  onClick: () => void;
}> = ({ icon, label, shortcut, danger, onClick }) => (
  <button
    type="button"
    className={`ctx-row-btn ${danger ? 'danger' : ''}`}
    role="menuitem"
    onClick={onClick}
  >
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', opacity: 0.85 }}>
        {icon}
      </span>
      <span>{label}</span>
    </span>
    {shortcut && <span style={{ fontSize: 11, color: 'var(--ui-text-muted)', fontFamily: 'var(--font-mono)' }}>{shortcut}</span>}
  </button>
);

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: 'var(--ui-border)',
  margin: '2px 0',
};

const headerLabelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 8px 2px',
  fontSize: 11,
  fontWeight: 700,
  color: 'var(--ui-primary)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const subLabelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '2px 8px 1px',
  fontSize: 10.5,
  fontWeight: 700,
  color: 'var(--ui-text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};
