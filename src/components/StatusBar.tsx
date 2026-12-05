import React from 'react';
import { FileText, Columns2, Code2, Eye, Minus, Plus, SpellCheck } from 'lucide-react';
import type { ViewMode } from '../types/document';

interface StatusBarProps {
  currentPage: number;
  totalPages: number;
  words: number;
  characters: number;
  readingTimeMin: number;
  spellcheckEnabled: boolean;
  spellcheckLocale: string;
  onOpenSpellcheck: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  currentPage,
  totalPages,
  words,
  characters,
  readingTimeMin,
  spellcheckEnabled,
  spellcheckLocale,
  onOpenSpellcheck,
  viewMode,
  onViewModeChange,
  zoom,
  onZoomChange,
}) => {
  return (
    <footer className="status-bar no-print">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontWeight: 600, color: 'var(--ui-text)', fontVariantNumeric: 'tabular-nums' }}>
          Page {currentPage} of {totalPages}
        </span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{words} words</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{characters} chars</span>
        <span>~{readingTimeMin} min read</span>
        <button
          type="button"
          onClick={onOpenSpellcheck}
          title="English Spell Checking & Locale Settings"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: 'transparent',
            border: 'none',
            padding: '2px 6px',
            borderRadius: 'var(--radius-sm)',
            color: spellcheckEnabled ? 'var(--ui-primary)' : 'var(--ui-text-muted)',
            fontFamily: 'var(--font-ui)',
            fontSize: 11.5,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <SpellCheck size={13} strokeWidth={1.75} />
          <span>{spellcheckEnabled ? `English (${spellcheckLocale})` : 'Spellcheck Off'}</span>
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className={`ribbon-icon-btn ${viewMode === 'wysiwyg' ? 'active' : ''}`}
            style={{ width: 22, height: 22 }}
            onClick={() => onViewModeChange('wysiwyg')}
            title="WYSIWYG Mode"
          >
            <FileText size={13} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`ribbon-icon-btn ${viewMode === 'split' ? 'active' : ''}`}
            style={{ width: 22, height: 22 }}
            onClick={() => onViewModeChange('split')}
            title="Split View"
          >
            <Columns2 size={13} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`ribbon-icon-btn ${viewMode === 'markdown' ? 'active' : ''}`}
            style={{ width: 22, height: 22 }}
            onClick={() => onViewModeChange('markdown')}
            title="Markdown Source"
          >
            <Code2 size={13} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`ribbon-icon-btn ${viewMode === 'preview' ? 'active' : ''}`}
            style={{ width: 22, height: 22 }}
            onClick={() => onViewModeChange('preview')}
            title="Paginated Preview"
          >
            <Eye size={13} strokeWidth={1.75} />
          </button>
        </div>

        <div style={{ width: 1, height: 14, background: 'var(--ui-border)' }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="ribbon-icon-btn"
            style={{ width: 20, height: 20 }}
            onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))}
            title="Zoom Out"
          >
            <Minus size={12} strokeWidth={2} />
          </button>
          <input
            type="range"
            min={0.5}
            max={1.6}
            step={0.05}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            aria-label="Page Zoom"
            style={{ width: 78, accentColor: 'var(--ui-primary)' }}
          />
          <button
            type="button"
            className="ribbon-icon-btn"
            style={{ width: 20, height: 20 }}
            onClick={() => onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}
            title="Zoom In"
          >
            <Plus size={12} strokeWidth={2} />
          </button>
          <span style={{ minWidth: 36, textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>
    </footer>
  );
};
