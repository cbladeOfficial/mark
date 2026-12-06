import React from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Superscript,
  Subscript,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code,
  FilePlus2,
  SeparatorHorizontal,
  Table,
  Image as ImageIcon,
  Link2,
  Sigma,
  Box,
  Hash,
  FileText,
  Columns2,
  Code2,
  Eye,
  Ruler,
  PanelLeft,
  ZoomIn,
  ZoomOut,
  Printer,
  FileDown,
  Palette,
  Highlighter,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  ChevronUp,
  ChevronDown,
  PanelTop,
  PanelBottom,
  Sparkles,
  Copy,
  ClipboardPaste,
  Minus,
  Keyboard,
  Images,
  SlidersHorizontal,
  SpellCheck,
  Shapes,
  Wand2,
  BookOpen,
  IndentIncrease,
  Search,
  Settings,
} from 'lucide-react';
import { FontPickerDropdown } from './FontPickerDropdown';
import type {
  RibbonTab,
  ViewMode,
  PageConfig,
  HeaderFooterConfig,
  UIThemeConfig,
  PageSizeKey,
  MarginPreset,
} from '../types/document';
import { PAGE_SIZES_MM } from '../styles/themes';

export interface RibbonCommand {
  type:
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strike'
    | 'sup'
    | 'sub'
    | 'clearFormat'
    | 'fontFamily'
    | 'fontSize'
    | 'textColor'
    | 'highlightColor'
    | 'align'
    | 'ul'
    | 'ol'
    | 'task'
    | 'blockquote'
    | 'heading'
    | 'paragraph'
    | 'codeInline'
    | 'codeBlock'
    | 'kbd'
    | 'hr'
    | 'pageBreak'
    | 'tab'
    | 'link'
    | 'image'
    | 'insertHtml'
    | 'insertMarkdown'
    | 'insertField'
    | 'copy'
    | 'paste';
  value?: string;
}

interface RibbonProps {
  headerBar?: React.ReactNode;
  activeTab: RibbonTab;
  onTabChange: (tab: RibbonTab) => void;
  visibleTabs: Exclude<RibbonTab, 'file'>[];
  onOpenCustomizeToolbar: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenFileBackstage: () => void;
  onCommand: (cmd: RibbonCommand) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  pageConfig: PageConfig;
  onPageConfigChange: (patch: Partial<PageConfig>) => void;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  onOpenHeaderFooterModal: () => void;
  onOpenLatexModal: (displayMode: boolean) => void;
  onOpenStyledBoxModal: () => void;
  onOpenTableModal: () => void;
  onOpenJsFieldModal: () => void;
  onOpenImageModal: () => void;
  onOpenStockMediaModal: () => void;
  onOpenShapesModal: () => void;
  onOpenAiMediaModal: () => void;
  onOpenCopilot: () => void;
  onOpenThemeDialog: () => void;
  uiTheme: UIThemeConfig;
  showRuler: boolean;
  onToggleRuler: () => void;
  showOutline: boolean;
  onToggleOutline: () => void;
  showFormattingGuides: boolean;
  onToggleFormattingGuides: () => void;
  spellcheckEnabled: boolean;
  onOpenSpellcheck: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onPrint: () => void;
  onOpenPdfStudio: () => void;
  onOpenDocs: () => void;
  onOpenFind?: () => void;
  onOpenSettings?: () => void;
  activeFormats: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    align: string;
    fontFamily: string;
    fontSize: string;
    textColor?: string;
  };
}

const FONT_SIZES = ['8pt', '9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt', '20pt', '22pt', '24pt', '28pt', '36pt', '48pt', '72pt'];

const FORECOLOR_SWATCHES = [
  { hex: '#1A1916', label: 'Ink Black' },
  { hex: '#4B5563', label: 'Slate Gray' },
  { hex: '#14532D', label: 'Forest Green' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#1D4ED8', label: 'Cobalt Blue' },
  { hex: '#4F46E5', label: 'Indigo' },
  { hex: '#7E22CE', label: 'Royal Purple' },
  { hex: '#BE185D', label: 'Crimson Rose' },
  { hex: '#B91C1C', label: 'Deep Red' },
  { hex: '#B45309', label: 'Warm Amber' },
  { hex: '#0F766E', label: 'Deep Teal' },
  { hex: '#FFFFFF', label: 'White' },
];

const HIGHLIGHT_SWATCHES = [
  { hex: '#FEF08A', label: 'Sunny Yellow' },
  { hex: '#BBF7D0', label: 'Mint Green' },
  { hex: '#BFDBFE', label: 'Sky Blue' },
  { hex: '#FDE68A', label: 'Warm Peach' },
  { hex: '#FBCFE8', label: 'Soft Rose' },
  { hex: '#DDD6FE', label: 'Lavender' },
  { hex: '#E5E7EB', label: 'Light Gray' },
  { hex: '#FEE2E2', label: 'Soft Coral' },
];

export const Ribbon: React.FC<RibbonProps> = ({
  headerBar,
  activeTab,
  onTabChange,
  visibleTabs,
  onOpenCustomizeToolbar,
  collapsed,
  onToggleCollapse,
  onOpenFileBackstage,
  onCommand,
  viewMode,
  onViewModeChange,
  pageConfig,
  onPageConfigChange,
  header,
  footer,
  onOpenHeaderFooterModal,
  onOpenLatexModal,
  onOpenStyledBoxModal,
  onOpenTableModal,
  onOpenJsFieldModal,
  onOpenImageModal,
  onOpenStockMediaModal,
  onOpenShapesModal,
  onOpenAiMediaModal,
  onOpenCopilot,
  onOpenThemeDialog,
  uiTheme,
  showRuler,
  onToggleRuler,
  showOutline,
  onToggleOutline,
  showFormattingGuides,
  onToggleFormattingGuides,
  spellcheckEnabled,
  onOpenSpellcheck,
  zoom,
  onZoomChange,
  onPrint,
  onOpenPdfStudio,
  onOpenDocs,
  onOpenFind,
  onOpenSettings,
  activeFormats,
}) => {
  const [textColor, setTextColor] = React.useState('#B91C1C');
  const [hlColor, setHlColor] = React.useState('#FEF08A');
  const [openColorMenu, setOpenColorMenu] = React.useState<'forecolor' | 'highlight' | null>(null);
  const [colorMenuCoords, setColorMenuCoords] = React.useState<{ top: number; left: number }>({ top: 120, left: 320 });
  const colorMenuRef = React.useRef<HTMLDivElement | null>(null);

  const toggleColorMenu = (kind: 'forecolor' | 'highlight', triggerEl: HTMLElement | null) => {
    if (openColorMenu === kind) {
      setOpenColorMenu(null);
      return;
    }
    if (triggerEl) {
      const rect = triggerEl.getBoundingClientRect();
      const maxLeft = Math.max(8, window.innerWidth - 210);
      setColorMenuCoords({
        top: rect.bottom + 6,
        left: Math.min(rect.left, maxLeft),
      });
    }
    setOpenColorMenu(kind);
  };

  React.useEffect(() => {
    if (!openColorMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target as Node)) {
        setOpenColorMenu(null);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [openColorMenu]);

  const tabs: { id: Exclude<RibbonTab, 'file'>; label: string }[] = (
    [
      { id: 'home', label: 'Home' },
      { id: 'insert', label: 'Insert' },
      { id: 'layout', label: 'Layout' },
      { id: 'view', label: 'View' },
    ] as { id: Exclude<RibbonTab, 'file'>; label: string }[]
  ).filter((t) => visibleTabs.includes(t.id));

  return (
    <nav className="ribbon-wrapper no-print" aria-label="Word Processor Ribbon">
      {/* Unified Seamless Top Chrome (Merged Title Bar + Ribbon Tabs) */}
      <div className="ribbon-header-chrome">
        {headerBar}

        {/* Ribbon Tab Strip */}
        <div className="ribbon-tabs-row">
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2 }}>
            <button
              type="button"
              className="ribbon-tab file-tab"
              onClick={onOpenFileBackstage}
            >
              File
            </button>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ribbon-tab ${!collapsed && activeTab === t.id ? 'active' : ''}`}
                onClick={() => {
                  if (collapsed) onToggleCollapse();
                  onTabChange(t.id);
                }}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              className="ribbon-tab"
              onClick={onOpenThemeDialog}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              title="Open Design & Theme Dialog"
            >
              <Palette size={13} strokeWidth={1.75} />
              <span>Design &amp; Theme</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginBottom: 3 }}>
            <button
              type="button"
              className="qat-btn"
              onClick={onOpenCustomizeToolbar}
              title="Customize Quick Access Toolbar & Ribbon Tabs"
              aria-label="Customize Ribbon"
            >
              <SlidersHorizontal size={13} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="qat-btn"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand Ribbon' : 'Collapse Ribbon'}
            >
              {collapsed ? <ChevronDown size={14} strokeWidth={1.75} /> : <ChevronUp size={14} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
      </div>

      {/* Ribbon Body */}
      {!collapsed && (
        <div className="ribbon-body">
          {activeTab === 'home' && (
            <>
              {/* Clipboard */}
              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'paste' })}
                    title="Paste from Clipboard"
                  >
                    <ClipboardPaste size={18} strokeWidth={1.75} />
                    <span>Paste</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'copy' })}
                    title="Copy Selection"
                  >
                    <Copy size={18} strokeWidth={1.75} />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Clipboard</div>
              </div>

              {/* Font */}
              <div className="ribbon-group">
                <div className="ribbon-group-stack">
                  <div className="ribbon-row" style={{ width: '100%' }}>
                    <FontPickerDropdown
                      value={activeFormats.fontFamily}
                      onChange={(fontVal) => onCommand({ type: 'fontFamily', value: fontVal })}
                    />
                    <select
                      className="ribbon-select"
                      style={{ width: 64, flexShrink: 0 }}
                      aria-label="Font Size"
                      value={activeFormats.fontSize || '12pt'}
                      onChange={(e) => onCommand({ type: 'fontSize', value: e.target.value })}
                    >
                      {FONT_SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="ribbon-row">
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.bold ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'bold' })}
                      title="Bold (Ctrl+B)"
                    >
                      <Bold size={15} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.italic ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'italic' })}
                      title="Italic (Ctrl+I)"
                    >
                      <Italic size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.underline ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'underline' })}
                      title="Underline (Ctrl+U)"
                    >
                      <Underline size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.strike ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'strike' })}
                      title="Strikethrough"
                    >
                      <Strikethrough size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'sup' })}
                      title="Superscript"
                    >
                      <Superscript size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'sub' })}
                      title="Subscript"
                    >
                      <Subscript size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'codeInline' })}
                      title="Inline Code"
                    >
                      <Code size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'kbd' })}
                      title="Keyboard Shortcut (<kbd>)"
                    >
                      <Keyboard size={15} strokeWidth={1.75} />
                    </button>

                    <div
                      ref={colorMenuRef}
                      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                    >
                      {/* Split Forecolor Control: click A to apply immediately, caret to open swatch palette */}
                      <div style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 'var(--radius-sm)' }}>
                        <button
                          type="button"
                          className="ribbon-icon-btn"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setOpenColorMenu(null);
                            onCommand({ type: 'textColor', value: textColor });
                          }}
                          title={`Text Forecolor (${textColor}) — Apply color`}
                          aria-label="Apply Text Forecolor"
                          style={{
                            width: 24,
                            flexDirection: 'column',
                            gap: 1,
                            padding: '2px 3px',
                            borderTopRightRadius: 0,
                            borderBottomRightRadius: 0,
                          }}
                        >
                          <span style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1 }}>A</span>
                          <span
                            style={{
                              width: 14,
                              height: 3,
                              borderRadius: 1,
                              background: activeFormats.textColor || textColor,
                              border: '1px solid rgba(0,0,0,0.18)',
                            }}
                          />
                        </button>
                        <button
                          type="button"
                          className="ribbon-icon-btn"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => toggleColorMenu('forecolor', e.currentTarget.parentElement)}
                          title="Choose Text Forecolor"
                          aria-label="Choose Text Forecolor"
                          style={{
                            width: 14,
                            padding: 0,
                            borderTopLeftRadius: 0,
                            borderBottomLeftRadius: 0,
                          }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      {/* Split Highlight Control */}
                      <div style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 'var(--radius-sm)' }}>
                        <button
                          type="button"
                          className="ribbon-icon-btn"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setOpenColorMenu(null);
                            onCommand({ type: 'highlightColor', value: hlColor });
                          }}
                          title={`Highlight Color (${hlColor}) — Apply highlight`}
                          aria-label="Apply Highlight Color"
                          style={{
                            width: 24,
                            flexDirection: 'column',
                            gap: 1,
                            padding: '2px 3px',
                            borderTopRightRadius: 0,
                            borderBottomRightRadius: 0,
                          }}
                        >
                          <Highlighter size={11.5} strokeWidth={2} />
                          <span
                            style={{
                              width: 14,
                              height: 3,
                              borderRadius: 1,
                              background: hlColor,
                              border: '1px solid rgba(0,0,0,0.18)',
                            }}
                          />
                        </button>
                        <button
                          type="button"
                          className="ribbon-icon-btn"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => toggleColorMenu('highlight', e.currentTarget.parentElement)}
                          title="Choose Highlight Color"
                          aria-label="Choose Highlight Color"
                          style={{
                            width: 14,
                            padding: 0,
                            borderTopLeftRadius: 0,
                            borderBottomLeftRadius: 0,
                          }}
                        >
                          <ChevronDown size={10} />
                        </button>
                      </div>

                      {openColorMenu === 'forecolor' && (
                        <div
                          role="dialog"
                          aria-label="Text Forecolor Palette"
                          onMouseDown={(e) => e.preventDefault()}
                          style={{
                            position: 'fixed',
                            top: colorMenuCoords.top,
                            left: colorMenuCoords.left,
                            width: 196,
                            background: 'var(--ui-surface-elevated)',
                            color: 'var(--ui-text)',
                            border: '1px solid var(--ui-border)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: 'var(--shadow-modal)',
                            padding: 10,
                            zIndex: 220,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ui-text-muted)' }}>
                              Text Forecolor
                            </span>
                            <button
                              type="button"
                              className="ui-btn"
                              style={{ padding: '2px 6px', fontSize: 10.5 }}
                              onClick={() => {
                                setOpenColorMenu(null);
                                onCommand({ type: 'textColor', value: '' });
                              }}
                            >
                              Automatic
                            </button>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5, marginBottom: 8 }}>
                            {FORECOLOR_SWATCHES.map((sw) => (
                              <button
                                key={sw.hex}
                                type="button"
                                title={`${sw.label} (${sw.hex})`}
                                onClick={() => {
                                  setTextColor(sw.hex);
                                  setOpenColorMenu(null);
                                  onCommand({ type: 'textColor', value: sw.hex });
                                }}
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 4,
                                  background: sw.hex,
                                  border: textColor.toLowerCase() === sw.hex.toLowerCase()
                                    ? '2px solid var(--ui-primary)'
                                    : '1px solid rgba(0,0,0,0.22)',
                                  cursor: 'pointer',
                                  padding: 0,
                                }}
                              />
                            ))}
                          </div>
                          <label
                            onMouseDown={(e) => e.stopPropagation()}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '5px 8px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--ui-border)',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: 'var(--ui-surface)',
                            }}
                          >
                            <span>Custom Color...</span>
                            <input
                              type="color"
                              value={textColor}
                              onChange={(e) => {
                                setTextColor(e.target.value);
                                onCommand({ type: 'textColor', value: e.target.value });
                              }}
                              style={{ width: 22, height: 18, border: 'none', padding: 0, background: 'transparent', cursor: 'pointer' }}
                            />
                          </label>
                        </div>
                      )}

                      {openColorMenu === 'highlight' && (
                        <div
                          role="dialog"
                          aria-label="Highlight Color Palette"
                          onMouseDown={(e) => e.preventDefault()}
                          style={{
                            position: 'fixed',
                            top: colorMenuCoords.top,
                            left: colorMenuCoords.left,
                            width: 180,
                            background: 'var(--ui-surface-elevated)',
                            color: 'var(--ui-text)',
                            border: '1px solid var(--ui-border)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: 'var(--shadow-modal)',
                            padding: 10,
                            zIndex: 220,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ui-text-muted)' }}>
                              Highlight
                            </span>
                            <button
                              type="button"
                              className="ui-btn"
                              style={{ padding: '2px 6px', fontSize: 10.5 }}
                              onClick={() => {
                                setOpenColorMenu(null);
                                onCommand({ type: 'highlightColor', value: '' });
                              }}
                            >
                              None
                            </button>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 8 }}>
                            {HIGHLIGHT_SWATCHES.map((sw) => (
                              <button
                                key={sw.hex}
                                type="button"
                                title={`${sw.label} (${sw.hex})`}
                                onClick={() => {
                                  setHlColor(sw.hex);
                                  setOpenColorMenu(null);
                                  onCommand({ type: 'highlightColor', value: sw.hex });
                                }}
                                style={{
                                  width: '100%',
                                  height: 22,
                                  borderRadius: 4,
                                  background: sw.hex,
                                  border: hlColor.toLowerCase() === sw.hex.toLowerCase()
                                    ? '2px solid var(--ui-primary)'
                                    : '1px solid rgba(0,0,0,0.18)',
                                  cursor: 'pointer',
                                  padding: 0,
                                }}
                              />
                            ))}
                          </div>
                          <label
                            onMouseDown={(e) => e.stopPropagation()}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '5px 8px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--ui-border)',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              background: 'var(--ui-surface)',
                            }}
                          >
                            <span>Custom...</span>
                            <input
                              type="color"
                              value={hlColor}
                              onChange={(e) => {
                                setHlColor(e.target.value);
                                onCommand({ type: 'highlightColor', value: e.target.value });
                              }}
                              style={{ width: 22, height: 18, border: 'none', padding: 0, background: 'transparent', cursor: 'pointer' }}
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'clearFormat' })}
                      title="Clear Formatting"
                    >
                      <Eraser size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-label">Font</div>
              </div>

              {/* Paragraph */}
              <div className="ribbon-group">
                <div className="ribbon-group-stack">
                  <div className="ribbon-row">
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.align === 'left' ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'align', value: 'left' })}
                      title="Align Left"
                    >
                      <AlignLeft size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.align === 'center' ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'align', value: 'center' })}
                      title="Align Center (<div align=center>)"
                    >
                      <AlignCenter size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.align === 'right' ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'align', value: 'right' })}
                      title="Align Right"
                    >
                      <AlignRight size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className={`ribbon-icon-btn ${activeFormats.align === 'justify' ? 'active' : ''}`}
                      onClick={() => onCommand({ type: 'align', value: 'justify' })}
                      title="Justify"
                    >
                      <AlignJustify size={15} strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="ribbon-row">
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'ul' })}
                      title="Bulleted List"
                    >
                      <List size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'ol' })}
                      title="Numbered List"
                    >
                      <ListOrdered size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'task' })}
                      title="Task Checklist"
                    >
                      <ListChecks size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      className="ribbon-icon-btn"
                      onClick={() => onCommand({ type: 'blockquote' })}
                      title="Blockquote"
                    >
                      <Quote size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
                <div className="ribbon-group-label">Paragraph</div>
              </div>

              {/* Styles */}
              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'paragraph' })}
                    title="Normal Paragraph"
                  >
                    <Pilcrow size={17} strokeWidth={1.75} />
                    <span>Normal</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'heading', value: '1' })}
                    title="Heading 1"
                  >
                    <Heading1 size={17} strokeWidth={1.75} />
                    <span>Heading 1</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'heading', value: '2' })}
                    title="Heading 2"
                  >
                    <Heading2 size={17} strokeWidth={1.75} />
                    <span>Heading 2</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'heading', value: '3' })}
                    title="Heading 3"
                  >
                    <Heading3 size={17} strokeWidth={1.75} />
                    <span>Heading 3</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Styles</div>
              </div>

              {/* Quick Insert */}
              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'pageBreak' })}
                    title="Insert Page Break (Ctrl+Enter)"
                  >
                    <SeparatorHorizontal size={17} strokeWidth={1.75} />
                    <span>Page Break</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onOpenLatexModal(true)}
                    title="Insert LaTeX Equation"
                  >
                    <Sigma size={17} strokeWidth={1.75} />
                    <span>Equation</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenStyledBoxModal}
                    title="Insert Styled HTML/CSS Container"
                  >
                    <Box size={17} strokeWidth={1.75} />
                    <span>CSS Box</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall active"
                    onClick={onOpenCopilot}
                    title="Mark AI Document Copilot (Enhance, Page Breaks, Custom Edits)"
                  >
                    <Sparkles size={17} strokeWidth={1.75} />
                    <span>AI Copilot</span>
                  </button>
                  {onOpenFind && (
                    <button
                      type="button"
                      className="ribbon-tool-tall"
                      onClick={onOpenFind}
                      title="Find & Replace across Document (Ctrl+F)"
                    >
                      <Search size={17} strokeWidth={1.75} />
                      <span>Find</span>
                    </button>
                  )}
                </div>
                <div className="ribbon-group-label">Quick Insert &amp; AI</div>
              </div>
            </>
          )}

          {activeTab === 'insert' && (
            <>
              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'pageBreak' })}
                    title="Insert Explicit Page Break"
                  >
                    <SeparatorHorizontal size={18} strokeWidth={1.75} />
                    <span>Page Break</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'hr' })}
                    title="Horizontal Divider"
                  >
                    <Minus size={18} strokeWidth={1.75} />
                    <span>Divider</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'tab' })}
                    title="Insert Tab Stop (<tab>, or press Tab key)"
                  >
                    <IndentIncrease size={18} strokeWidth={1.75} />
                    <span>Tab Stop</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Pages</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenTableModal}
                    title="Insert Table"
                  >
                    <Table size={18} strokeWidth={1.75} />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenImageModal}
                    title="Insert Image (URL or SVG/PNG/JPG File)"
                  >
                    <ImageIcon size={18} strokeWidth={1.75} />
                    <span>Image</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenStockMediaModal}
                    title="Insert Online Stock Photos, Clipart & Vector Illustrations"
                  >
                    <Images size={18} strokeWidth={1.75} />
                    <span>Stock &amp; Art</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenShapesModal}
                    title="Insert Drawing Shapes & Custom Diagrams"
                  >
                    <Shapes size={18} strokeWidth={1.75} />
                    <span>Shapes</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenAiMediaModal}
                    title="AI Image Finder, Generator & Diagram Synthesizer"
                  >
                    <Wand2 size={18} strokeWidth={1.75} />
                    <span>AI Media</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'link' })}
                    title="Insert Hyperlink"
                  >
                    <Link2 size={18} strokeWidth={1.75} />
                    <span>Link</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'codeBlock' })}
                    title="Insert Code Block"
                  >
                    <Code2 size={18} strokeWidth={1.75} />
                    <span>Code Block</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Elements</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenStyledBoxModal}
                    title="Insert Styled HTML/CSS Container"
                  >
                    <Box size={18} strokeWidth={1.75} />
                    <span>Styled Box</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() =>
                      onCommand({
                        type: 'insertHtml',
                        value: `<font family="Arial" size="18pt" style="bold" color="${uiTheme.primary}">Styled Font Text</font>`,
                      })
                    }
                    title="Insert Styled Font Text"
                  >
                    <Sparkles size={18} strokeWidth={1.75} />
                    <span>Font Text</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'kbd' })}
                    title="Insert Keyboard Key (<kbd>)"
                  >
                    <Keyboard size={18} strokeWidth={1.75} />
                    <span>Key</span>
                  </button>
                </div>
                <div className="ribbon-group-label">HTML &amp; CSS</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onOpenLatexModal(false)}
                    title="Insert Inline LaTeX ($...$)"
                  >
                    <Sigma size={18} strokeWidth={1.75} />
                    <span>Inline LaTeX</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onOpenLatexModal(true)}
                    title="Insert Display LaTeX Block ($$...$$)"
                  >
                    <Sigma size={18} strokeWidth={2.2} />
                    <span>Block LaTeX</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Math (KaTeX)</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'insertField', value: 'page' })}
                    title="Insert Current Page Number ({{page}})"
                  >
                    <Hash size={18} strokeWidth={1.75} />
                    <span>Page No.</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={() => onCommand({ type: 'insertField', value: 'totalPages' })}
                    title="Insert Total Pages Count ({{totalPages}})"
                  >
                    <FilePlus2 size={18} strokeWidth={1.75} />
                    <span>Total Pages</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenJsFieldModal}
                    title="Custom JS Page Expression Builder"
                  >
                    <Code size={18} strokeWidth={1.75} />
                    <span>JS Field</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Dynamic JS Fields</div>
              </div>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <div className="ribbon-group">
                <div className="ribbon-group-controls" style={{ gap: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>Paper Size</span>
                    <select
                      className="ribbon-select"
                      value={pageConfig.size}
                      onChange={(e) => onPageConfigChange({ size: e.target.value as PageSizeKey })}
                    >
                      {(Object.keys(PAGE_SIZES_MM) as PageSizeKey[]).map((key) => (
                        <option key={key} value={key}>
                          {PAGE_SIZES_MM[key].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>Orientation</span>
                    <select
                      className="ribbon-select"
                      value={pageConfig.orientation}
                      onChange={(e) =>
                        onPageConfigChange({ orientation: e.target.value as 'portrait' | 'landscape' })
                      }
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>Margins</span>
                    <select
                      className="ribbon-select"
                      value={pageConfig.marginPreset}
                      onChange={(e) => {
                        const preset = e.target.value as MarginPreset;
                        if (preset === 'normal') {
                          onPageConfigChange({
                            marginPreset: preset,
                            margins: { top: 22, right: 22, bottom: 22, left: 22 },
                          });
                        } else if (preset === 'narrow') {
                          onPageConfigChange({
                            marginPreset: preset,
                            margins: { top: 12.7, right: 12.7, bottom: 12.7, left: 12.7 },
                          });
                        } else if (preset === 'wide') {
                          onPageConfigChange({
                            marginPreset: preset,
                            margins: { top: 25.4, right: 38.1, bottom: 25.4, left: 38.1 },
                          });
                        }
                      }}
                    >
                      <option value="normal">Normal (22 mm)</option>
                      <option value="narrow">Narrow (12.7 mm)</option>
                      <option value="wide">Wide (25 × 38 mm)</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                </div>
                <div className="ribbon-group-label">Page Setup</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls" style={{ gap: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>Line Height</span>
                    <select
                      className="ribbon-select"
                      value={String(pageConfig.lineHeight)}
                      onChange={(e) => onPageConfigChange({ lineHeight: Number(e.target.value) })}
                    >
                      <option value="1.25">Compact (1.25)</option>
                      <option value="1.45">Standard (1.45)</option>
                      <option value="1.55">Editorial (1.55)</option>
                      <option value="1.8">Relaxed (1.80)</option>
                      <option value="2.0">Double (2.00)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>Page Paper Color</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="color"
                        value={pageConfig.pageBgColor}
                        onChange={(e) => onPageConfigChange({ pageBgColor: e.target.value })}
                        style={{ width: 32, height: 27, border: '1px solid var(--ui-border)', borderRadius: 4, cursor: 'pointer' }}
                        aria-label="Page Background Color"
                      />
                      <button
                        type="button"
                        className="ui-btn"
                        onClick={() => onPageConfigChange({ pageBgColor: '#FFFFFF' })}
                      >
                        Reset White
                      </button>
                    </div>
                  </div>
                </div>
                <div className="ribbon-group-label">Document Spacing &amp; Paper</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${header.enabled ? 'active' : ''}`}
                    onClick={onOpenHeaderFooterModal}
                    title="Configure Page Header & {{page}} Fields"
                  >
                    <PanelTop size={18} strokeWidth={1.75} />
                    <span>Header</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${footer.enabled ? 'active' : ''}`}
                    onClick={onOpenHeaderFooterModal}
                    title="Configure Page Footer & {{totalPages}} Fields"
                  >
                    <PanelBottom size={18} strokeWidth={1.75} />
                    <span>Footer</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenThemeDialog}
                    title="Open Design & Theme Dialog"
                  >
                    <Palette size={18} strokeWidth={1.75} />
                    <span>Theme</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Header, Footer &amp; Theme</div>
              </div>
            </>
          )}

          {activeTab === 'view' && (
            <>
              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${viewMode === 'wysiwyg' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('wysiwyg')}
                  >
                    <FileText size={18} strokeWidth={1.75} />
                    <span>WYSIWYG</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${viewMode === 'split' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('split')}
                  >
                    <Columns2 size={18} strokeWidth={1.75} />
                    <span>Split View</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${viewMode === 'markdown' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('markdown')}
                  >
                    <Code2 size={18} strokeWidth={1.75} />
                    <span>Markdown</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${viewMode === 'preview' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('preview')}
                  >
                    <Eye size={18} strokeWidth={1.75} />
                    <span>Paginated</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Workspace Modes</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${showRuler ? 'active' : ''}`}
                    onClick={onToggleRuler}
                  >
                    <Ruler size={18} strokeWidth={1.75} />
                    <span>Ruler</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${showOutline ? 'active' : ''}`}
                    onClick={onToggleOutline}
                  >
                    <PanelLeft size={18} strokeWidth={1.75} />
                    <span>Navigator</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${showFormattingGuides ? 'active' : ''}`}
                    onClick={onToggleFormattingGuides}
                    title="Show Margin & Page Overflow Guides"
                  >
                    <Pilcrow size={18} strokeWidth={1.75} />
                    <span>Guides</span>
                  </button>
                  <button
                    type="button"
                    className={`ribbon-tool-tall ${spellcheckEnabled ? 'active' : ''}`}
                    onClick={onOpenSpellcheck}
                    title="English Spell Checking & Locale"
                  >
                    <SpellCheck size={18} strokeWidth={1.75} />
                    <span>Spellcheck</span>
                  </button>
                </div>
                <div className="ribbon-group-label">Show</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-icon-btn"
                    onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))}
                    title="Zoom Out (Ctrl+- or Ctrl+Wheel)"
                  >
                    <ZoomOut size={16} strokeWidth={1.75} />
                  </button>
                  <span
                    title="Current Zoom Level"
                    style={{
                      minWidth: 46,
                      textAlign: 'center',
                      fontWeight: 600,
                      fontSize: 12,
                      fontVariantNumeric: 'tabular-nums',
                      color: 'var(--ui-text-muted)',
                    }}
                  >
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    className="ribbon-icon-btn"
                    onClick={() => onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}
                    title="Zoom In (Ctrl+= or Ctrl+Wheel)"
                  >
                    <ZoomIn size={16} strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn-solid"
                    style={{ fontSize: 11.5, padding: '4px 10px', fontWeight: 600 }}
                    onClick={() => onZoomChange(1)}
                    title="Reset Document Zoom to 100% (Ctrl+0)"
                  >
                    Reset 100%
                  </button>
                </div>
                <div className="ribbon-group-label">Zoom</div>
              </div>

              <div className="ribbon-group">
                <div className="ribbon-group-controls">
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenPdfStudio}
                    title="Open Full-Screen Print Preview"
                  >
                    <Eye size={18} strokeWidth={1.75} />
                    <span>Print Preview</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onPrint}
                    title="Open OS Print Dialog (Ctrl+P)"
                  >
                    <Printer size={18} strokeWidth={1.75} />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenPdfStudio}
                    title="Export Multi-Page PDF"
                  >
                    <FileDown size={18} strokeWidth={1.75} />
                    <span>Export PDF</span>
                  </button>
                  <button
                    type="button"
                    className="ribbon-tool-tall"
                    onClick={onOpenDocs}
                    title="Open Complete Local Documentation & User Guide"
                  >
                    <BookOpen size={18} strokeWidth={1.75} />
                    <span>User Guide</span>
                  </button>
                  {onOpenSettings && (
                    <button
                      type="button"
                      className="ribbon-tool-tall"
                      onClick={onOpenSettings}
                      title="Open Settings & Automatic OTA Updates"
                    >
                      <Settings size={18} strokeWidth={1.75} />
                      <span>Settings</span>
                    </button>
                  )}
                </div>
                <div className="ribbon-group-label">Output &amp; Help</div>
              </div>
            </>
          )}
        </div>
      )}
    </nav>
  );
};
