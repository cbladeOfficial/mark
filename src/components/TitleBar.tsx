import React from 'react';
import {
  Undo2,
  Redo2,
  Printer,
  FileDown,
  Eye,
  Columns2,
  Code2,
  FileText,
  Palette,
  CheckCircle2,
  Clock,
  PanelLeft,
  Info,
  FilePlus2,
  Save,
  SeparatorHorizontal,
  SlidersHorizontal,
  Settings,
} from 'lucide-react';
import type { QatItemId, ViewMode } from '../types/document';

interface TitleBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  saveState: 'saved' | 'saving';
  lastSavedAt: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  showOutline: boolean;
  onToggleOutline: () => void;
  onNewBlankDoc: () => void;
  onExportMd: () => void;
  onInsertPageBreak: () => void;
  onOpenPdfStudio: () => void;
  onPrint: () => void;
  onOpenThemeDrawer: () => void;
  onOpenSettings: () => void;
  hasUpdateReady?: boolean;
  onOpenAbout: () => void;
  qatItems: QatItemId[];
  onOpenCustomizeToolbar: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  title,
  onTitleChange,
  saveState,
  lastSavedAt,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  viewMode,
  onViewModeChange,
  showOutline,
  onToggleOutline,
  onNewBlankDoc,
  onExportMd,
  onInsertPageBreak,
  onOpenPdfStudio,
  onPrint,
  onOpenThemeDrawer,
  onOpenSettings,
  hasUpdateReady = false,
  onOpenAbout,
  qatItems,
  onOpenCustomizeToolbar,
}) => {
  const formattedTime = React.useMemo(() => {
    try {
      return new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }, [lastSavedAt]);

  const renderQatButton = (id: QatItemId) => {
    switch (id) {
      case 'outline':
        return (
          <button
            key={id}
            type="button"
            className={`qat-btn ${showOutline ? 'active' : ''}`}
            onClick={onToggleOutline}
            title="Toggle Document Outline & Pages"
          >
            <PanelLeft size={15} strokeWidth={1.75} />
          </button>
        );
      case 'undo':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} strokeWidth={1.75} />
          </button>
        );
      case 'redo':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={15} strokeWidth={1.75} />
          </button>
        );
      case 'newDoc':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onNewBlankDoc}
            title="New Blank Document"
          >
            <FilePlus2 size={15} strokeWidth={1.75} />
          </button>
        );
      case 'saveMd':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onExportMd}
            title="Download Markdown (.md)"
          >
            <Save size={15} strokeWidth={1.75} />
          </button>
        );
      case 'pageBreak':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onInsertPageBreak}
            title="Insert Page Break (Ctrl+Enter)"
          >
            <SeparatorHorizontal size={15} strokeWidth={1.75} />
          </button>
        );
      case 'print':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onPrint}
            title="Print Document (Ctrl+P)"
          >
            <Printer size={15} strokeWidth={1.75} />
          </button>
        );
      case 'pdf':
        return (
          <button
            key={id}
            type="button"
            className="qat-btn"
            onClick={onOpenPdfStudio}
            title="PDF Preview & Export"
          >
            <FileDown size={15} strokeWidth={1.75} />
            <span>PDF</span>
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <header className="title-bar no-print">
      {/* Left: Brand Mark + Customizable Quick Access Toolbar */}
      <div className="title-bar-left">
        <div className="brand-lockup" title="Mark — Rich Word & Markdown Studio">
          <svg width="21" height="21" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="3" y="2" width="22" height="28" rx="4" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" />
            <path d="M9 10h10M9 15h10M9 20h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="23.5" cy="23.5" r="6" fill="var(--ui-secondary)" />
            <path d="M21 23.5l1.6 1.6 3.1-3.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Mark</span>
        </div>

        <div style={{ width: 1, height: 18, background: 'currentColor', opacity: 0.22 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }} role="toolbar" aria-label="Quick Access Toolbar">
          {qatItems.map((id) => renderQatButton(id))}
          <button
            type="button"
            className="qat-btn"
            onClick={onOpenCustomizeToolbar}
            title="Customize Quick Access Toolbar & Ribbon"
            aria-label="Customize Quick Access Toolbar"
          >
            <SlidersHorizontal size={13} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Center: View Modes + Design & Theme + About */}
      <div className="title-bar-center">
        <div
          role="group"
          aria-label="Editor View Mode"
          style={{
            display: 'inline-flex',
            background: 'color-mix(in srgb, var(--ui-ribbon-text) 12%, transparent)',
            padding: 2,
            borderRadius: 'var(--radius-sm)',
            gap: 2,
          }}
        >
          <button
            type="button"
            className={`qat-btn ${viewMode === 'wysiwyg' ? 'active' : ''}`}
            onClick={() => onViewModeChange('wysiwyg')}
            title="WYSIWYG Word Editor"
          >
            <FileText size={14} strokeWidth={1.75} />
            <span>WYSIWYG</span>
          </button>
          <button
            type="button"
            className={`qat-btn ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => onViewModeChange('split')}
            title="Markdown Source + Live Paginated Viewer"
          >
            <Columns2 size={14} strokeWidth={1.75} />
            <span>Split</span>
          </button>
          <button
            type="button"
            className={`qat-btn ${viewMode === 'markdown' ? 'active' : ''}`}
            onClick={() => onViewModeChange('markdown')}
            title="Markdown & HTML Source Mode (Paste from other sources)"
          >
            <Code2 size={14} strokeWidth={1.75} />
            <span>Markdown</span>
          </button>
          <button
            type="button"
            className={`qat-btn ${viewMode === 'preview' ? 'active' : ''}`}
            onClick={() => onViewModeChange('preview')}
            title="Paginated Print & Reader Preview"
          >
            <Eye size={14} strokeWidth={1.75} />
            <span>Pages</span>
          </button>
        </div>

        <button
          type="button"
          className="qat-btn"
          onClick={onOpenThemeDrawer}
          title="Open Design & Theme Dialog"
        >
          <Palette size={15} strokeWidth={1.75} />
          <span>Design &amp; Theme</span>
        </button>

        <button
          type="button"
          className="qat-btn"
          onClick={onOpenSettings}
          title="Settings & Automatic OTA Updates"
          aria-label="Settings and Updates"
          style={{ position: 'relative' }}
        >
          <Settings size={15} strokeWidth={1.75} />
          {hasUpdateReady && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'var(--ui-secondary)',
              }}
            />
          )}
        </button>

        <button
          type="button"
          className="qat-btn"
          onClick={onOpenAbout}
          title="About Mark"
          aria-label="About Mark"
        >
          <Info size={15} strokeWidth={1.75} />
        </button>
      </div>

      {/* Right: Project Name Box utilizing remaining right space */}
      <div className="title-input-box">
        <input
          type="text"
          className="title-input"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Document Title"
          placeholder="Untitled Document"
        />
        <span
          className="autosave-label"
          title="Projects are saved automatically"
        >
          {saveState === 'saving' ? (
            <>
              <Clock size={12} strokeWidth={1.75} />
              <span className="autosave-text">Saving</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={12} strokeWidth={1.75} />
              <span className="autosave-text">{formattedTime}</span>
            </>
          )}
        </span>
      </div>
    </header>
  );
};
