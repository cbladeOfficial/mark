import React, { useEffect, useRef, useState } from 'react';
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
  Pencil,
  Check,
  X,
  Plus,
  BookOpen,
  Settings,
} from 'lucide-react';
import type { MarkProject } from '../types/document';
import { DOCUMENT_TEMPLATES, type DocumentTemplate } from '../storage/projectStore';

interface FileBackstageProps {
  open: boolean;
  onClose: () => void;
  projects: MarkProject[];
  activeProject?: MarkProject;
  onSelectProject: (id: string) => void;
  onCreateFromTemplate: (template: DocumentTemplate) => void;
  onDuplicateProject: (project: MarkProject) => void;
  onRenameProject: (id: string, title: string) => void;
  onDeleteProject: (id: string) => void;
  onImportFile: (file: File) => void;
  onOpenPdfStudio: () => void;
  onPrint: () => void;
  onExportMarkdown: () => void;
  onExportHtml: () => void;
  onExportProjectJson: () => void;
  onOpenAbout: () => void;
  onOpenDocs: () => void;
  onOpenSettings?: () => void;
}

export const FileBackstage: React.FC<FileBackstageProps> = ({
  open,
  onClose,
  projects,
  activeProject,
  onSelectProject,
  onCreateFromTemplate,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
  onImportFile,
  onOpenPdfStudio,
  onPrint,
  onExportMarkdown,
  onExportHtml,
  onExportProjectJson,
  onOpenAbout,
  onOpenDocs,
  onOpenSettings,
}) => {
  const [section, setSection] = useState<'projects' | 'new' | 'export'>('projects');
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) {
          setEditingId(null);
          return;
        }
        if (confirmDeleteId) {
          setConfirmDeleteId(null);
          return;
        }
        if (activeProject) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, editingId, confirmDeleteId, onClose, activeProject]);

  if (!open) return null;

  const commitRename = () => {
    if (!editingId) return;
    onRenameProject(editingId, editingTitle);
    setEditingId(null);
  };

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(query.toLowerCase()) ||
    p.content.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="no-print backstage-shell"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'var(--ui-surface)',
        color: 'var(--ui-text)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="File & Project Manager"
    >
      {/* Subtle draggable top window bar region for Electron frameless window */}
      <div className="backstage-drag-strip" aria-hidden="true" />

      {/* Left Navigation Rail */}
      <div
        className="backstage-rail"
        style={{
          background: 'var(--ui-ribbon-bg)',
          color: 'var(--ui-ribbon-text)',
        }}
      >
        {activeProject && (
          <button
            type="button"
            className="qat-btn"
            style={{ justifyContent: 'flex-start', padding: '8px 10px', marginBottom: 12 }}
            onClick={onClose}
          >
            <ArrowLeft size={16} strokeWidth={1.75} />
            <span>Back to Document</span>
          </button>
        )}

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
          disabled={!activeProject}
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

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {onOpenSettings && (
            <button
              type="button"
              className="qat-btn"
              style={{ justifyContent: 'flex-start', padding: '9px 12px', width: '100%' }}
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
            >
              <Settings size={16} strokeWidth={1.75} />
              <span>Settings &amp; Updates</span>
            </button>
          )}
          <button
            type="button"
            className="qat-btn"
            style={{ justifyContent: 'flex-start', padding: '9px 12px', width: '100%' }}
            onClick={() => {
              onClose();
              onOpenDocs();
            }}
          >
            <BookOpen size={16} strokeWidth={1.75} />
            <span>Documentation &amp; Guide</span>
          </button>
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
      <div className="backstage-content" style={{ background: 'var(--ui-desk-bg)' }}>
        {section === 'projects' && (
          <div style={{ maxWidth: 1120 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
              <div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: 0 }}>
                  Auto-Saved Projects
                </h1>
                <p style={{ margin: '4px 0 0', color: 'var(--ui-text-muted)', fontSize: 13 }}>
                  Every edit is persisted automatically. Open, rename, duplicate, or delete any saved project.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                    style={{ paddingLeft: 30, width: 210, height: 32 }}
                  />
                </div>
                <button
                  type="button"
                  className="ui-btn ui-btn-solid"
                  style={{ height: 32 }}
                  onClick={() => {
                    onCreateFromTemplate({ id: 'blank', name: 'Untitled Document', description: '', content: '' });
                    onClose();
                  }}
                >
                  <Plus size={14} strokeWidth={2} />
                  <span>New Blank</span>
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div
                style={{
                  padding: 40,
                  textAlign: 'center',
                  background: 'var(--ui-surface)',
                  border: '1px dashed var(--ui-border)',
                  borderRadius: 'var(--radius-lg)',
                  color: 'var(--ui-text-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: 'var(--ui-text)' }}>
                  No Saved Documents
                </div>
                <p style={{ margin: 0, maxWidth: 440, fontSize: 13.5, lineHeight: 1.5 }}>
                  Click <strong>New Blank</strong> to create a fresh document, start from a template, or open an existing Markdown/project file.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="ui-btn ui-btn-solid"
                    style={{ height: 34, padding: '0 14px' }}
                    onClick={() => {
                      onCreateFromTemplate({ id: 'blank', name: 'Untitled Document', description: '', content: '' });
                      onClose();
                    }}
                  >
                    <Plus size={15} strokeWidth={2} />
                    <span>New Blank</span>
                  </button>
                  <button
                    type="button"
                    className="ui-btn"
                    style={{ height: 34, padding: '0 12px', border: '1px solid var(--ui-border)' }}
                    onClick={() => setSection('new')}
                  >
                    <FilePlus2 size={15} strokeWidth={1.75} />
                    <span>Browse Templates</span>
                  </button>
                  <button
                    type="button"
                    className="ui-btn"
                    style={{ height: 34, padding: '0 12px', border: '1px solid var(--ui-border)' }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={15} strokeWidth={1.75} />
                    <span>Open File</span>
                  </button>
                </div>
              </div>
            ) : filtered.length === 0 ? (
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
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
                  gap: 14,
                }}
              >
                {filtered.map((proj) => {
                  const isCurrent = Boolean(activeProject && proj.id === activeProject.id);
                  const isConfirmingDelete = confirmDeleteId === proj.id;
                  const isEditing = editingId === proj.id;
                  const plainText = proj.content
                    .replace(/<!--[\s\S]*?-->/g, ' ')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/[#>*_`~$-]+/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                  const wordEstimate = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
                  const snippet = plainText.slice(0, 95);
                  return (
                    <div
                      key={proj.id}
                      style={{
                        background: 'var(--ui-surface-elevated)',
                        border: isConfirmingDelete
                          ? '1.5px solid #DC2626'
                          : isCurrent
                            ? '2px solid var(--ui-primary)'
                            : '1px solid var(--ui-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 12,
                        minWidth: 0,
                        overflow: 'hidden',
                        boxShadow: isCurrent ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          {isEditing ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                              <input
                                type="text"
                                className="ribbon-input"
                                value={editingTitle}
                                autoFocus
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename();
                                  if (e.key === 'Escape') setEditingId(null);
                                }}
                                style={{ flex: 1, height: 28, fontSize: 13 }}
                                aria-label="Project name"
                              />
                              <button
                                type="button"
                                className="ui-btn ui-btn-solid"
                                style={{ padding: '4px 6px', height: 28 }}
                                title="Save Name"
                                onClick={commitRename}
                              >
                                <Check size={13} strokeWidth={2} />
                              </button>
                              <button
                                type="button"
                                className="ui-btn"
                                style={{ padding: '4px 6px', height: 28 }}
                                title="Cancel Rename"
                                onClick={() => setEditingId(null)}
                              >
                                <X size={13} strokeWidth={1.75} />
                              </button>
                            </div>
                          ) : (
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: 14.5,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                minWidth: 0,
                              }}
                            >
                              <FileText size={15} strokeWidth={1.75} style={{ color: 'var(--ui-primary)', flexShrink: 0 }} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {proj.title || 'Untitled'}
                              </span>
                            </span>
                          )}
                          {isCurrent && !isEditing && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: 'var(--ui-primary)',
                                flexShrink: 0,
                              }}
                            >
                              <CheckCircle2 size={12} /> Active
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ui-text-muted)', marginTop: 6 }}>
                          Updated {new Date(proj.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · {wordEstimate} {wordEstimate === 1 ? 'word' : 'words'} · {proj.pageConfig.size}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--ui-text-muted)',
                            marginTop: 6,
                            lineHeight: 1.4,
                            minHeight: 17,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontStyle: snippet ? 'normal' : 'italic',
                          }}
                        >
                          {snippet || 'Blank document'}
                        </div>
                      </div>

                      {isConfirmingDelete ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#B91C1C' }}>
                            Delete project?
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="ui-btn"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="ui-btn"
                              style={{
                                background: '#DC2626',
                                color: '#FFFFFF',
                                borderColor: '#B91C1C',
                                fontWeight: 600,
                              }}
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDeleteProject(proj.id);
                              }}
                            >
                              <Trash2 size={13} strokeWidth={1.75} />
                              <span>Confirm</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                          <button
                            type="button"
                            className="ui-btn ui-btn-solid"
                            style={{ padding: '5px 10px', whiteSpace: 'nowrap' }}
                            onClick={() => {
                              onSelectProject(proj.id);
                              onClose();
                            }}
                          >
                            {isCurrent ? 'Continue Editing' : 'Open Project'}
                          </button>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                            <button
                              type="button"
                              className="ui-btn"
                              style={{ padding: '5px 7px' }}
                              title="Rename Project"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingId(proj.id);
                                setEditingTitle(proj.title);
                              }}
                            >
                              <Pencil size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              className="ui-btn"
                              style={{ padding: '5px 7px' }}
                              title="Duplicate Project"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDuplicateProject(proj);
                              }}
                            >
                              <Copy size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              className="ui-btn"
                              title="Delete Project"
                              aria-label={`Delete ${proj.title || 'project'}`}
                              style={{ color: '#B91C1C', borderColor: 'rgba(185, 28, 28, 0.25)', padding: '5px 8px', whiteSpace: 'nowrap' }}
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(proj.id);
                              }}
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )}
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 16 }}>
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

        {section === 'export' && activeProject && (
          <div style={{ maxWidth: 860 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 6px' }}>
              Export &amp; Print Studio
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--ui-text-muted)', fontSize: 13 }}>
              All exports preserve your exact page breaks, KaTeX equations, custom CSS styles, and resolved page numbers.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
              <div style={exportCardStyle}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Print Preview</div>
                  <p style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                    Inspect every paginated sheet side-by-side before printing on Windows 11, adjust page setup, or export a multi-page <code>.pdf</code>.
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
                  <span>Open Print Preview</span>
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
