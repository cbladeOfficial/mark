import React, { useState } from 'react';
import { ListTree, Files, FileText } from 'lucide-react';
import type { PaginatedPage } from '../types/document';

interface OutlineSidebarProps {
  headings: { id: string; level: number; text: string; pageNumber: number }[];
  pages: PaginatedPage[];
  activePage: number;
  onJumpToPage: (pageNum: number) => void;
}

export const OutlineSidebar: React.FC<OutlineSidebarProps> = ({
  headings,
  pages,
  activePage,
  onJumpToPage,
}) => {
  const [tab, setTab] = useState<'outline' | 'pages'>('outline');

  return (
    <aside className="outline-sidebar no-print" aria-label="Document Navigator">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          borderBottom: '1px solid var(--ui-border)',
          background: 'var(--ui-surface)',
        }}
      >
        <button
          type="button"
          className={`ui-btn ${tab === 'outline' ? 'active' : ''}`}
          style={{ borderRadius: 0, padding: '8px 6px', border: 'none' }}
          onClick={() => setTab('outline')}
        >
          <ListTree size={14} strokeWidth={1.75} />
          <span>Outline</span>
        </button>
        <button
          type="button"
          className={`ui-btn ${tab === 'pages' ? 'active' : ''}`}
          style={{ borderRadius: 0, padding: '8px 6px', border: 'none' }}
          onClick={() => setTab('pages')}
        >
          <Files size={14} strokeWidth={1.75} />
          <span>Pages ({pages.length})</span>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 10 }}>
        {tab === 'outline' ? (
          headings.length === 0 ? (
            <div style={{ padding: 14, color: 'var(--ui-text-muted)', fontSize: 12, textAlign: 'center' }}>
              Add headings (<code># Heading</code>) to see your document outline here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {headings.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className="ui-btn"
                  onClick={() => onJumpToPage(h.pageNumber)}
                  style={{
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    paddingLeft: 8 + (h.level - 1) * 12,
                    paddingRight: 8,
                    paddingTop: 5,
                    paddingBottom: 5,
                    width: '100%',
                  }}
                >
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontWeight: h.level === 1 ? 600 : 500,
                      fontSize: h.level === 1 ? 12.5 : 12,
                    }}
                  >
                    {h.text}
                  </span>
                  <span
                    style={{
                      fontSize: 10.5,
                      color: 'var(--ui-text-muted)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    p.{h.pageNumber}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pages.map((p) => {
              const isActive = p.pageNumber === activePage;
              const previewText = p.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => onJumpToPage(p.pageNumber)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '8px 10px',
                    textAlign: 'left',
                    background: 'var(--ui-surface-elevated)',
                    border: isActive ? '1.5px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    color: 'var(--ui-text)',
                    boxShadow: isActive ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                    transition: 'border-color 140ms var(--ease-spring), box-shadow 140ms var(--ease-spring)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 600 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: isActive ? 'var(--ui-primary)' : 'var(--ui-text)' }}>
                      <FileText size={13} strokeWidth={1.75} />
                      Page {p.pageNumber}
                    </span>
                    <span style={{ fontSize: 10.5, color: 'var(--ui-text-muted)' }}>of {p.totalPages}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ui-text-muted)', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {previewText || '(Empty page)'}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
