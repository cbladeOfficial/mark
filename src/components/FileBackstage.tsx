import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  FilePlus2,
  FolderOpen,
  FileDown,
  Printer,
  FileCode2,
  Trash2,
  Copy,
  Upload,
  Search,
  CheckCircle2,
  FileText,
  Info,
} from 'lucide-react';
import type { MarkProject } from '../types/document';
import { DOCUMENT_TEMPLATES, type DocumentTemplate } from '../storage/projectStore';

interface FileBackstageProps {
  open: boolean;
  onClose: () => void;
  projects: MarkProject[];
  activeProject: MarkProject;
  onSelectProject: (id: string) => void;
  onCreateFromTemplate: (template: DocumentTemplate) => void;
  onDuplicateProject: (project: MarkProject) => void;
  onDeleteProject: (id: string) => void;
  onImportFile: (file: File) => void;
  onOpenPdfStudio: () => void;
  onPrint: () => void;
  onExportMarkdown: () => void;
  onExportHtml: () => void;
  onExportProjectJson: () => void;
  onOpenAbout: () => void;
}

export const FileBackstage: React.FC<FileBackstageProps> = ({
  open,
  onClose,
  projects,
  activeProject,
  onSelectProject,
  onCreateFromTemplate,
  onDuplicateProject,
  onDeleteProject,
  onImportFile,
  onOpenPdfStudio,
  onPrint,
  onExportMarkdown,
  onExportHtml,
  onExportProjectJson,
  onOpenAbout,
}) => {
  const [section, setSection] = useState<'projects' | 'new' | 'export'>('projects');
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(query.toLowerCase()) ||
    p.content.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="no-print"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        background: 'var(--ui-surface)',
        color: 'var(--ui-text)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="File & Project Manager"
    >
      {/* Left Navigation Rail */}
      <div
        style={{
          width: 240,
          background: 'var(--ui-ribbon-bg)',
          color: 'var(--ui-ribbon-text)',
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
          gap: 6,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="qat-btn"
          style={{ justifyContent: 'flex-start', padding: '8px 10px', marginBottom: 12 }}
          onClick={onClose}
        >
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>Back to Document</span>
        </button>

        <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 600, padding: '0 10px 10px' }}>
          Mark
        </div>

        <button
          type="button"
          className={`qat-btn ${section === 'projects' ? 'active' : ''}`}
          style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
          onClick={() => setSection('projects')}
        >
          <FolderOpen size={16} strokeWidth={1.75} />
          <span>Saved Projects ({projects.length})</span>
        </button>

        <button
          type="button"
          className={`qat-btn ${section === 'new' ? 'active' : ''}`}
          style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
          onClick={() => setSection('new')}
        >
          <FilePlus2 size={16} strokeWidth={1.75} />
          <span>New from Template</span>
        </button>

        <button
          type="button"
          className={`qat-btn ${section === 'export' ? 'active' : ''}`}
          style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
          onClick={() => setSection('export')}
        >
          <FileDown size={16} strokeWidth={1.75} />
          <span>Export &amp; Print</span>
        </button>

        <div style={{ margin: '10px 0', borderTop: '1px solid rgba(255,255,255,0.16)' }} />

        <button
          type="button"
          className="qat-btn"
          style={{ justifyContent: 'flex-start', padding: '10px 12px' }}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={16} strokeWidth={1.75} />
          <span>Open File (.md / .json)</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.markdown,.txt,.html,.htm,.json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              onImportFile(f);
              onClose();
            }
            e.target.value = '';
          }}
        />

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: 10 }}>
          <button
            type="button"
            className="qat-btn"
            style={{ justifyContent: 'flex-start', padding: '9px 12px', width: '100%' }}
            onClick={() => {
              onClose();
              onOpenAbout();
            }}
          >
            <Info size={16} strokeWidth={1.75} />
            <span>About Mark</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px', background: 'var(--ui-desk-bg)' }}>
        {section === 'projects' && (
          <div style={{ maxWidth: 920 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
              <div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: 0 }}>
                  Auto-Saved Projects
                </h1>
                <p style={{ margin: '4px 0 0', color: 'var(--ui-text-muted)', fontSize: 13 }}>
                  Every edit is persisted automatically. Open any saved project to continue editing or export.
                </p>
              </div>
              <div style={{ position: 'relative' }}>
                <Search
                  size={14}
                  strokeWidth={1.75}
                  style={{ position: 'absolute', left: 10, top: 9, color: 'var(--ui-text-muted)' }}
                />
                <input
                  type="text"
                  className="ribbon-input"
                  placeholder="Search projects..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={{ paddingLeft: 30, width: 230, height: 32 }}
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div
                style={{
                  padding: 36,
                  textAlign: 'center',
                  background: 'var(--ui-surface)',
                  border: '1px dashed var(--ui-border)',
                  borderRadius: 'var(--radius-lg)',
                  color: 'var(--ui-text-muted)',
                }}
              >
                No matching projects found. Create a new document from Templates or import a Markdown file.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
                  gap: 14,
                }}
              >
                {filtered.map((proj) => {
                  const isCurrent = proj.id === activeProject.id;
                  const wordEstimate = proj.content.trim().split(/\s+/).filter(Boolean).length;
                  return (
                    <div
                      key={proj.id}
                      style={{
                        background: 'var(--ui-surface-elevated)',
                        border: isCurrent ? '2px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 12,
                        boxShadow: isCurrent ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 14.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <FileText size={15} strokeWidth={1.75} style={{ color: 'var(--ui-primary)' }} />
                            {proj.title || 'Untitled'}
                          </span>
                          {isCurrent && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: 'var(--ui-primary)',
                              }}
                            >
                              <CheckCircle2 size={12} /> Active
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ui-text-muted)', marginTop: 6 }}>
                          Updated {new Date(proj.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ~{wordEstimate} words · {proj.pageConfig.size}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <button
                          type="button"
                          className="ui-btn ui-btn-solid"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onClose();
                          }}
                        >
                          {isCurrent ? 'Continue Editing' : 'Open Project'}
                        </button>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="ui-btn"
                            title="Duplicate Project"
                            onClick={() => onDuplicateProject(proj)}
                          >
                            <Copy size={14} strokeWidth={1.75} />
                          </button>
                          {projects.length > 1 && (
                            <button
                              type="button"
                              className="ui-btn"
                              title="Delete Project"
                              onClick={() => onDeleteProject(proj.id)}
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'new' && (
          <div style={{ maxWidth: 860 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 6px' }}>
              Create New Document
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--ui-text-muted)', fontSize: 13 }}>
              Start from a clean canvas or a structured template with LaTeX, HTML containers, and page breaks.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16 }}>
              {DOCUMENT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  style={{
                    background: 'var(--ui-surface-elevated)',
                    border: '1px solid var(--ui-border)',
                    borderRadius: 'var(--radius-md)',
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600 }}>
                      {tpl.name}
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 6 }}>
                      {tpl.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ui-btn ui-btn-solid"
                    onClick={() => {
                      onCreateFromTemplate(tpl);
                      onClose();
                    }}
                  >
                    <FilePlus2 size={15} strokeWidth={1.75} />
                    <span>Use Template</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'export' && (
          <div style={{ maxWidth: 780 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 6px' }}>
              Export &amp; Print Studio
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--ui-text-muted)', fontSize: 13 }}>
              All exports preserve your exact page breaks, KaTeX equations, custom CSS styles, and resolved page numbers.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div style={exportCardStyle}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>PDF Studio &amp; Direct Download</div>
                  <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                    Preview every paginated sheet, edit if needed, or download a multi-page <code>.pdf</code> file directly.
                  </p>
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-solid"
                  onClick={() => {
                    onClose();
                    onOpenPdfStudio();
                  }}
                >
                  <FileDown size={15} strokeWidth={1.75} />
                  <span>Open PDF Studio</span>
                </button>
              </div>

              <div style={exportCardStyle}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Print / Vector PDF</div>
                  <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                    Print directly from the app with exact <code>@page</code> dimensions and crisp vector math &amp; fonts.
                  </p>
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-accent"
                  onClick={() => {
                    onClose();
                    setTimeout(onPrint, 120);
                  }}
                >
                  <Printer size={15} strokeWidth={1.75} />
                  <span>Print Document</span>
                </button>
              </div>

              <div style={exportCardStyle}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Export Markdown (.md)</div>
                  <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                    Download portable source with HTML, LaTeX, CSS attributes, and page break markers intact.
                  </p>
                </div>
                <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={onExportMarkdown}>
                  <FileCode2 size={15} strokeWidth={1.75} />
                  <span>Download .md</span>
                </button>
              </div>

              <div style={exportCardStyle}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Export Standalone HTML / Project</div>
                  <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                    Save a self-contained printable HTML file or full <code>.markproj.json</code> backup.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={onExportHtml}>
                    <span>Download .html</span>
                  </button>
                  <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={onExportProjectJson}>
                    <span>Save .markproj</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const exportCardStyle: React.CSSProperties = {
  background: 'var(--ui-surface-elevated)',
  border: '1px solid var(--ui-border)',
  borderRadius: 'var(--radius-md)',
  padding: 18,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 14,
  boxShadow: 'var(--shadow-sm)',
};
