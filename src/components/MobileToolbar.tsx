import React, { useState } from 'react';
import {
  Menu,
  X,
  Undo2,
  Redo2,
  Sparkles,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  SeparatorHorizontal,
  Image as ImageIcon,
  Shapes,
  Wand2,
  Sigma,
  Table,
  Box,
  FolderOpen,
  Printer,
  FileDown,
  Palette,
  SpellCheck,
  PanelLeft,
  PanelTop,
  BookOpen,
  Info,
  ZoomIn,
  ZoomOut,
  FileText,
  Columns2,
  Code2,
  Eye,
  Keyboard,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  ChevronRight,
  IndentIncrease,
  Settings,
} from 'lucide-react';
import type {
  PageConfig,
  PageSizeKey,
  MarginPreset,
  ViewMode,
} from '../types/document';
import type { RibbonCommand } from './Ribbon';

interface MobileToolbarProps {
  title: string;
  onTitleChange: (next: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  pageConfig: PageConfig;
  onPageConfigChange: (patch: Partial<PageConfig>) => void;
  onCommand: (cmd: RibbonCommand) => void;
  onOpenFileBackstage: () => void;
  onOpenCopilot: () => void;
  onOpenAiMedia: () => void;
  onOpenShapes: () => void;
  onOpenImage: () => void;
  onOpenStockMedia: () => void;
  onOpenTable: () => void;
  onOpenStyledBox: () => void;
  onOpenLatex: () => void;
  onOpenJsField: () => void;
  onOpenHeaderFooter: () => void;
  onOpenTheme: () => void;
  onOpenSpellcheck: () => void;
  onToggleOutline: () => void;
  onToggleRuler: () => void;
  onToggleGuides: () => void;
  onOpenPdfStudio: () => void;
  onPrint: () => void;
  onOpenDocs: () => void;
  onOpenSettings?: () => void;
  onOpenAbout: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
}

const VIEW_CYCLE: { id: ViewMode; label: string }[] = [
  { id: 'wysiwyg', label: 'Edit' },
  { id: 'split', label: 'Split' },
  { id: 'markdown', label: 'MD' },
  { id: 'preview', label: 'Pages' },
];

export const MobileToolbar: React.FC<MobileToolbarProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  viewMode,
  onViewModeChange,
  pageConfig,
  onPageConfigChange,
  onCommand,
  onOpenFileBackstage,
  onOpenCopilot,
  onOpenAiMedia,
  onOpenShapes,
  onOpenImage,
  onOpenStockMedia,
  onOpenTable,
  onOpenStyledBox,
  onOpenLatex,
  onOpenJsField,
  onOpenHeaderFooter,
  onOpenTheme,
  onOpenSpellcheck,
  onToggleOutline,
  onToggleRuler,
  onToggleGuides,
  onOpenPdfStudio,
  onPrint,
  onOpenDocs,
  onOpenSettings,
  onOpenAbout,
  zoom,
  onZoomChange,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openSection, setOpenSection] = useState<'format' | 'insert' | 'layout' | 'view' | 'file'>('format');

  const currentIdx = VIEW_CYCLE.findIndex((v) => v.id === viewMode);
  const nextMode = VIEW_CYCLE[(currentIdx + 1) % VIEW_CYCLE.length];
  const currentViewLabel = VIEW_CYCLE[currentIdx]?.label || 'Edit';

  const runCmd = (cmd: RibbonCommand, closeAfter = false) => {
    onCommand(cmd);
    if (closeAfter) setDrawerOpen(false);
  };

  return (
    <>
      {/* Phone Top Header */}
      <header className="mobile-header-bar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="qat-btn"
            aria-label="Open App Menu"
            onClick={() => setDrawerOpen(true)}
            style={{ padding: '6px 8px' }}
          >
            <Menu size={19} strokeWidth={2} />
          </button>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
            Mark
          </span>
        </div>

        <input
          type="text"
          className="mobile-title-input"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Document Title"
          placeholder="Untitled Document"
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <button
            type="button"
            className="qat-btn"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="qat-btn"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
          >
            <Redo2 size={16} />
          </button>
          <button
            type="button"
            className="qat-btn active"
            onClick={onOpenCopilot}
            aria-label="AI Copilot"
            title="AI Document Copilot"
            style={{ padding: '4px 7px', fontSize: 11.5 }}
          >
            <Sparkles size={14} />
          </button>
          <button
            type="button"
            className="qat-btn"
            onClick={() => onViewModeChange(nextMode.id)}
            aria-label={`View Mode: ${currentViewLabel}`}
            style={{
              padding: '4px 8px',
              fontSize: 11,
              fontWeight: 700,
              background: 'rgba(255,255,255,0.16)',
            }}
          >
            {currentViewLabel}
          </button>
        </div>
      </header>

      {/* Phone Sticky Bottom Quick Dock */}
      <nav className="mobile-bottom-dock no-print" aria-label="Mobile Formatting & Tools Dock">
        <DockBtn label="Menu" onClick={() => setDrawerOpen(true)}>
          <Menu size={16} />
        </DockBtn>
        <DockBtn label="Files" onClick={onOpenFileBackstage}>
          <FolderOpen size={16} />
        </DockBtn>
        <DockBtn label="Copilot" accent onClick={onOpenCopilot}>
          <Sparkles size={16} />
        </DockBtn>
        <DockBtn label="Bold" onClick={() => runCmd({ type: 'bold' })}>
          <Bold size={16} />
        </DockBtn>
        <DockBtn label="Italic" onClick={() => runCmd({ type: 'italic' })}>
          <Italic size={16} />
        </DockBtn>
        <DockBtn label="H1" onClick={() => runCmd({ type: 'heading', value: '1' })}>
          <Heading1 size={16} />
        </DockBtn>
        <DockBtn label="List" onClick={() => runCmd({ type: 'ul' })}>
          <List size={16} />
        </DockBtn>
        <DockBtn label="Break" onClick={() => runCmd({ type: 'pageBreak' })}>
          <SeparatorHorizontal size={16} />
        </DockBtn>
        <DockBtn label="Tab" onClick={() => runCmd({ type: 'tab' })}>
          <IndentIncrease size={16} />
        </DockBtn>
        <DockBtn label="Shapes" onClick={onOpenShapes}>
          <Shapes size={16} />
        </DockBtn>
        <DockBtn label="AI Art" onClick={onOpenAiMedia}>
          <Wand2 size={16} />
        </DockBtn>
        <DockBtn label="Preview" onClick={onOpenPdfStudio}>
          <Eye size={16} />
        </DockBtn>
      </nav>

      {/* Slide-Over Phone Navigation Drawer (Replaces Desktop Ribbon on Mobile) */}
      {drawerOpen && (
        <div
          className="no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Tools Menu"
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 90,
            background: 'rgba(15, 14, 10, 0.45)',
            display: 'flex',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '86vw',
              maxWidth: 330,
              height: '100%',
              background: 'var(--ui-surface)',
              color: 'var(--ui-text)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-modal)',
              borderRight: '1px solid var(--ui-border)',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                background: 'var(--ui-ribbon-bg)',
                color: 'var(--ui-ribbon-text)',
              }}
            >
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>
                Mark Menu
              </div>
              <button type="button" className="qat-btn" onClick={() => setDrawerOpen(false)} aria-label="Close Menu">
                <X size={18} />
              </button>
            </div>

            {/* Mode Pills */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, padding: 10, borderBottom: '1px solid var(--ui-border)' }}>
              {[
                { id: 'wysiwyg' as ViewMode, label: 'Edit', icon: <FileText size={13} /> },
                { id: 'split' as ViewMode, label: 'Split', icon: <Columns2 size={13} /> },
                { id: 'markdown' as ViewMode, label: 'MD', icon: <Code2 size={13} /> },
                { id: 'preview' as ViewMode, label: 'Pages', icon: <Eye size={13} /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`ui-btn ${viewMode === m.id ? 'ui-btn-solid' : ''}`}
                  style={{ padding: '6px 4px', fontSize: 11.5, border: '1px solid var(--ui-border)' }}
                  onClick={() => {
                    onViewModeChange(m.id);
                    setDrawerOpen(false);
                  }}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {/* Accordion Sections */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Primary Action: AI Copilot */}
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                style={{ justifyContent: 'flex-start', padding: '10px 12px', width: '100%' }}
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenCopilot();
                }}
              >
                <Sparkles size={15} />
                <span>Mark AI Copilot (Enhance &amp; Edit)</span>
              </button>

              <DrawerSection
                title="Formatting & Typography"
                expanded={openSection === 'format'}
                onToggle={() => setOpenSection('format')}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  <MenuBtn onClick={() => runCmd({ type: 'bold' })} label="Bold"><Bold size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'italic' })} label="Italic"><Italic size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'underline' })} label="Under"><Underline size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'strike' })} label="Strike"><Strikethrough size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'heading', value: '1' })} label="H1"><Heading1 size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'heading', value: '2' })} label="H2"><Heading2 size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'heading', value: '3' })} label="H3"><Heading3 size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'kbd' })} label="Key"><Keyboard size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'ul' })} label="Bullets"><List size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'ol' })} label="Numbers"><ListOrdered size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'align', value: 'left' })} label="Left"><AlignLeft size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'align', value: 'center' })} label="Center"><AlignCenter size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'align', value: 'right' })} label="Right"><AlignRight size={14} /></MenuBtn>
                  <MenuBtn onClick={() => runCmd({ type: 'codeInline' })} label="Code"><Code2 size={14} /></MenuBtn>
                </div>
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--ui-border)' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ui-text-muted)', marginBottom: 6 }}>
                    Text Forecolor
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="ui-btn"
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={() => runCmd({ type: 'textColor', value: '' })}
                    >
                      Auto
                    </button>
                    {['#1A1916', '#14532D', '#1D4ED8', '#B91C1C', '#B45309', '#7E22CE'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        title={`Text Forecolor ${hex}`}
                        onClick={() => runCmd({ type: 'textColor', value: hex })}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: hex,
                          border: '1px solid rgba(0,0,0,0.22)',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 7px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--ui-border)',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <span>Custom</span>
                      <input
                        type="color"
                        defaultValue="#B91C1C"
                        onChange={(e) => runCmd({ type: 'textColor', value: e.target.value })}
                        style={{ width: 18, height: 16, border: 'none', padding: 0, background: 'transparent' }}
                      />
                    </label>
                  </div>
                </div>
              </DrawerSection>

              <DrawerSection
                title="Insert Media, Shapes & Math"
                expanded={openSection === 'insert'}
                onToggle={() => setOpenSection('insert')}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <MenuAction icon={<SeparatorHorizontal size={14} />} label="Page Break" onClick={() => runCmd({ type: 'pageBreak' }, true)} />
                  <MenuAction icon={<IndentIncrease size={14} />} label="Tab Stop (<tab>)" onClick={() => runCmd({ type: 'tab' }, true)} />
                  <MenuAction icon={<Shapes size={14} />} label="Shapes & Diagrams" onClick={() => { setDrawerOpen(false); onOpenShapes(); }} />
                  <MenuAction icon={<Wand2 size={14} />} label="AI Media / Diagram" onClick={() => { setDrawerOpen(false); onOpenAiMedia(); }} />
                  <MenuAction icon={<ImageIcon size={14} />} label="Insert Image" onClick={() => { setDrawerOpen(false); onOpenImage(); }} />
                  <MenuAction icon={<ImageIcon size={14} />} label="Stock & Clipart" onClick={() => { setDrawerOpen(false); onOpenStockMedia(); }} />
                  <MenuAction icon={<Table size={14} />} label="Insert Table" onClick={() => { setDrawerOpen(false); onOpenTable(); }} />
                  <MenuAction icon={<Sigma size={14} />} label="LaTeX Math" onClick={() => { setDrawerOpen(false); onOpenLatex(); }} />
                  <MenuAction icon={<Box size={14} />} label="Styled CSS Box" onClick={() => { setDrawerOpen(false); onOpenStyledBox(); }} />
                  <MenuAction icon={<FileText size={14} />} label="Dynamic Page #" onClick={() => { setDrawerOpen(false); onOpenJsField(); }} />
                </div>
              </DrawerSection>

              <DrawerSection
                title="Page Setup & Footer"
                expanded={openSection === 'layout'}
                onToggle={() => setOpenSection('layout')}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <MenuAction icon={<PanelTop size={14} />} label="Header & Footer Preferences" onClick={() => { setDrawerOpen(false); onOpenHeaderFooter(); }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <select
                      className="ribbon-select"
                      value={pageConfig.size}
                      onChange={(e) => onPageConfigChange({ size: e.target.value as PageSizeKey })}
                    >
                      <option value="A4">A4</option>
                      <option value="Letter">Letter</option>
                      <option value="Legal">Legal</option>
                      <option value="A5">A5</option>
                    </select>
                    <select
                      className="ribbon-select"
                      value={pageConfig.orientation}
                      onChange={(e) => onPageConfigChange({ orientation: e.target.value as 'portrait' | 'landscape' })}
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>
                  <select
                    className="ribbon-select"
                    value={pageConfig.marginPreset}
                    onChange={(e) => {
                      const p = e.target.value as MarginPreset;
                      const m = {
                        normal: { top: 22, right: 22, bottom: 22, left: 22 },
                        narrow: { top: 12, right: 12, bottom: 12, left: 12 },
                        wide: { top: 25, right: 32, bottom: 25, left: 32 },
                      };
                      if (p === 'normal' || p === 'narrow' || p === 'wide') {
                        onPageConfigChange({ marginPreset: p, margins: m[p] });
                      }
                    }}
                  >
                    <option value="normal">Margins: Normal</option>
                    <option value="narrow">Margins: Narrow</option>
                    <option value="wide">Margins: Wide</option>
                  </select>
                </div>
              </DrawerSection>

              <DrawerSection
                title="View, Zoom & Theme"
                expanded={openSection === 'view'}
                onToggle={() => setOpenSection('view')}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={() => onZoomChange(Math.max(0.4, Number((zoom - 0.1).toFixed(2))))}>
                      <ZoomOut size={14} />
                    </button>
                    <span style={{ flex: 1, textAlign: 'center', fontWeight: 600, fontSize: 12 }}>
                      {Math.round(zoom * 100)}%
                    </span>
                    <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={() => onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}>
                      <ZoomIn size={14} />
                    </button>
                    <button type="button" className="ui-btn ui-btn-solid" style={{ fontSize: 11 }} onClick={() => onZoomChange(1)}>
                      100%
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <MenuAction icon={<PanelLeft size={14} />} label="Outline" onClick={() => { onToggleOutline(); setDrawerOpen(false); }} />
                    <MenuAction icon={<Palette size={14} />} label="Design & Theme" onClick={() => { setDrawerOpen(false); onOpenTheme(); }} />
                    <MenuAction icon={<SpellCheck size={14} />} label="Spellcheck" onClick={() => { setDrawerOpen(false); onOpenSpellcheck(); }} />
                    <MenuAction icon={<FileText size={14} />} label="Ruler / Guides" onClick={() => { onToggleRuler(); onToggleGuides(); }} />
                  </div>
                </div>
              </DrawerSection>

              <DrawerSection
                title="Projects, Print & Guide"
                expanded={openSection === 'file'}
                onToggle={() => setOpenSection('file')}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                  <MenuAction icon={<FolderOpen size={14} />} label="Saved Projects & Templates" onClick={() => { setDrawerOpen(false); onOpenFileBackstage(); }} />
                  <MenuAction icon={<FileDown size={14} />} label="Print Preview" onClick={() => { setDrawerOpen(false); onOpenPdfStudio(); }} />
                  <MenuAction icon={<Printer size={14} />} label="Print Document" onClick={() => { setDrawerOpen(false); onPrint(); }} />
                  {onOpenSettings && (
                    <MenuAction icon={<Settings size={14} />} label="Settings & OTA Updates" onClick={() => { setDrawerOpen(false); onOpenSettings(); }} />
                  )}
                  <MenuAction icon={<BookOpen size={14} />} label="Documentation & Guide" onClick={() => { setDrawerOpen(false); onOpenDocs(); }} />
                  <MenuAction icon={<Info size={14} />} label="About Mark" onClick={() => { setDrawerOpen(false); onOpenAbout(); }} />
                </div>
              </DrawerSection>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const DockBtn: React.FC<{
  label: string;
  accent?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, accent, onClick, children }) => (
  <button
    type="button"
    className={`mobile-dock-btn ${accent ? 'accent' : ''}`}
    onClick={onClick}
  >
    {children}
    <span>{label}</span>
  </button>
);

const DrawerSection: React.FC<{
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, expanded, onToggle, children }) => (
  <div style={{ border: '1px solid var(--ui-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'var(--ui-surface-elevated)' }}>
    <button
      type="button"
      onClick={onToggle}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '9px 12px',
        background: 'transparent',
        border: 'none',
        color: 'var(--ui-text)',
        fontWeight: 700,
        fontSize: 12.5,
        cursor: 'pointer',
      }}
    >
      <span>{title}</span>
      {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
    </button>
    {expanded && <div style={{ padding: '0 10px 10px' }}>{children}</div>}
  </div>
);

const MenuBtn: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, onClick, children }) => (
  <button
    type="button"
    className="ui-btn"
    onClick={onClick}
    style={{
      flexDirection: 'column',
      gap: 3,
      padding: '6px 4px',
      border: '1px solid var(--ui-border)',
      fontSize: 10.5,
    }}
  >
    {children}
    <span>{label}</span>
  </button>
);

const MenuAction: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ icon, label, onClick }) => (
  <button
    type="button"
    className="ui-btn"
    onClick={onClick}
    style={{
      justifyContent: 'flex-start',
      border: '1px solid var(--ui-border)',
      background: 'var(--ui-surface)',
      padding: '7px 9px',
      fontSize: 12,
    }}
  >
    {icon}
    <span>{label}</span>
  </button>
);
