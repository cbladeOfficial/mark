import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import type {
  HeaderFooterConfig,
  MarkProject,
  OtaUpdatePreferences,
  OtaUpdateState,
  PageConfig,
  RibbonTab,
  SpellcheckPreferences,
  ToolbarPreferences,
  UIThemeConfig,
  ViewMode,
} from './types/document';
import { applyThemeToRoot } from './styles/themes';
import {
  createProject,
  getDetectedSystemLocale,
  loadActiveProjectId,
  loadOtaPrefs,
  loadProjects,
  loadSpellcheckPrefs,
  loadToolbarPrefs,
  loadUITheme,
  resolveEnglishSpellcheckLocale,
  saveActiveProjectId,
  saveOtaPrefs,
  saveProjects,
  saveSpellcheckPrefs,
  saveToolbarPrefs,
  saveUITheme,
  type DocumentTemplate,
} from './storage/projectStore';
import { paginateDocument, computeDocumentStats } from './engine/paginationEngine';
import { htmlToMarkdown } from './engine/htmlToMarkdown';
import {
  downloadMarkdownFile,
  downloadProjectJson,
  downloadStandaloneHtml,
  exportPagesToPdf,
  openSystemPdfPreview,
  printDocument,
  type DesktopPrintOptions,
} from './engine/pdfExporter';
import { TitleBar } from './components/TitleBar';
import { Ribbon, type RibbonCommand } from './components/Ribbon';
import { WysiwygEditor, type WysiwygHandle } from './components/WysiwygEditor';
import { MarkdownEditor, type MarkdownHandle } from './components/MarkdownEditor';
import { PaginatedViewer, PrintExportSheets } from './components/PaginatedViewer';
import { OutlineSidebar } from './components/OutlineSidebar';
import { FileBackstage } from './components/FileBackstage';
import { StatusBar } from './components/StatusBar';
import {
  AboutModal,
  CustomizeToolbarModal,
  DesignThemeModal,
  HeaderFooterModal,
  ImageModal,
  JsFieldModal,
  LatexModal,
  PdfStudioModal,
  SpellcheckModal,
  StockMediaModal,
  StyledBoxModal,
  TableModal,
} from './components/Modals';
import { ShapesModal } from './components/ShapesModal';
import { AIMediaModal } from './components/AIMediaModal';
import { AICopilotModal } from './components/AICopilotModal';
import { MobileToolbar } from './components/MobileToolbar';
import { FindReplaceBar } from './components/FindReplaceBar';
import {
  applyCssFindHighlights,
  clearCssFindHighlights,
  collectDomFindRanges,
  replaceDomRangeText,
  scrollFindRangeIntoView,
} from './engine/findHighlight';
import { renderSectionToHtml } from './engine/markdownEngine';
import type { AICopilotResult } from './engine/aiDocumentEngine';
import { isAndroidNative } from './utils/androidZoom';
import { SettingsModal } from './components/SettingsModal';
import {
  checkForOtaUpdates,
  getInitialOtaState,
  triggerOtaInstallOrDownload,
} from './engine/otaUpdater';

export function App() {
  const [projects, setProjects] = useState<MarkProject[]>(() => loadProjects());
  const [activeId, setActiveId] = useState<string>(() => loadActiveProjectId(loadProjects()));
  const [uiTheme, setUiTheme] = useState<UIThemeConfig>(() => loadUITheme());
  const [toolbarPrefs, setToolbarPrefs] = useState<ToolbarPreferences>(() => loadToolbarPrefs());
  const [spellcheckPrefs, setSpellcheckPrefs] = useState<SpellcheckPreferences>(() => loadSpellcheckPrefs());
  const [otaPrefs, setOtaPrefs] = useState<OtaUpdatePreferences>(() => loadOtaPrefs());
  const [otaState, setOtaState] = useState<OtaUpdateState>(() => getInitialOtaState(loadOtaPrefs()));
  const [systemLocale, setSystemLocale] = useState<string>(() => getDetectedSystemLocale());

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeId) || projects[0],
    [projects, activeId]
  );

  // UI Navigation & Panels
  const [viewMode, setViewMode] = useState<ViewMode>('wysiwyg');
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>('home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [showOutline, setShowOutline] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [showRuler, setShowRuler] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [showFormattingGuides, setShowFormattingGuides] = useState(false);
  const [zoom, setZoom] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      return Number(Math.max(0.42, Math.min(0.85, (window.innerWidth - 28) / 800)).toFixed(2));
    }
    return 0.95;
  });
  const [activePage, setActivePage] = useState(1);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  // Modals & Drawers
  const [fileBackstageOpen, setFileBackstageOpen] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [pdfStudioOpen, setPdfStudioOpen] = useState(false);
  const [exportingProgress, setExportingProgress] = useState<string | null>(null);
  const [headerFooterOpen, setHeaderFooterOpen] = useState(false);
  const [styledBoxOpen, setStyledBoxOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [stockMediaOpen, setStockMediaOpen] = useState(false);
  const [shapesModalOpen, setShapesModalOpen] = useState(false);
  const [aiMediaState, setAiMediaState] = useState<{
    open: boolean;
    tab: 'finder' | 'generator' | 'diagram';
    contextText: string;
  }>({ open: false, tab: 'finder', contextText: '' });
  const [aiCopilotState, setAiCopilotState] = useState<{
    open: boolean;
    selectedText: string;
  }>({ open: false, selectedText: '' });
  const [aboutOpen, setAboutOpen] = useState(false);
  const [customizeToolbarOpen, setCustomizeToolbarOpen] = useState(false);
  const [spellcheckModalOpen, setSpellcheckModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [otaBannerDismissed, setOtaBannerDismissed] = useState(false);
  const [docFindOpen, setDocFindOpen] = useState(false);
  const [docFindQuery, setDocFindQuery] = useState('');
  const [docReplaceQuery, setDocReplaceQuery] = useState('');
  const [docFindCaseSensitive, setDocFindCaseSensitive] = useState(false);
  const [docFindActiveIdx, setDocFindActiveIdx] = useState(0);
  const [docFindMatchesCount, setDocFindMatchesCount] = useState(0);
  const docFindInputRef = useRef<HTMLInputElement | null>(null);
  const editorPaneRef = useRef<HTMLDivElement | null>(null);
  const docFindRangesRef = useRef<Range[]>([]);

  // LaTeX Modal state (supports both new insert and editing existing WYSIWYG chip)
  const [latexModalState, setLatexModalState] = useState<{
    open: boolean;
    initialTex: string;
    displayMode: boolean;
  }>({ open: false, initialTex: '', displayMode: true });

  // JS Field Modal state
  const [jsFieldModalState, setJsFieldModalState] = useState<{
    open: boolean;
    initialExpr: string;
  }>({ open: false, initialExpr: 'page + " of " + totalPages' });

  // Active WYSIWYG formatting indicator state
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    align: 'left',
    fontFamily: '',
    fontSize: '11pt',
    textColor: '',
  });

  // Undo / Redo Stacks per session
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const wysiwygRef = useRef<WysiwygHandle | null>(null);
  const markdownRef = useRef<MarkdownHandle | null>(null);
  const latexTargetRef = useRef<HTMLElement | null>(null);
  const jsFieldTargetRef = useRef<HTMLElement | null>(null);
  const exportSheetsRef = useRef<HTMLDivElement | null>(null);
  const previewScrollerRef = useRef<HTMLDivElement | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  // Apply UI Theme CSS variables to :root and sync native desktop window controls
  useEffect(() => {
    applyThemeToRoot(uiTheme);
    saveUITheme(uiTheme);
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('electron') === 'win32') {
      document.documentElement.dataset.electron = 'true';
      document.documentElement.dataset.platform = 'win32';
    }
    if (window.markDesktop?.isElectron) {
      document.documentElement.dataset.electron = 'true';
      document.documentElement.dataset.platform = window.markDesktop.platform || 'win32';
      // Make Windows caption buttons prominent black whenever light FileBackstage covers the top bar
      const lightOverlayTop = (fileBackstageOpen || projects.length === 0) && uiTheme.mode !== 'dark';
      const symbolColor = lightOverlayTop ? '#000000' : uiTheme.ribbonText;
      window.markDesktop.setTitleBarOverlay?.({ symbolColor }).catch(() => {});
    } else if (isAndroidNative()) {
      document.documentElement.dataset.platform = 'android';
      const viewportMeta = document.querySelector('meta[name="viewport"]');
      if (viewportMeta) {
        viewportMeta.setAttribute(
          'content',
          'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no'
        );
      }
    }
  }, [uiTheme, fileBackstageOpen, projects.length]);

  // Persist Toolbar & Ribbon Preferences
  useEffect(() => {
    saveToolbarPrefs(toolbarPrefs);
  }, [toolbarPrefs]);

  // Fetch system locale from Electron (if desktop) and sync English spellchecker
  useEffect(() => {
    window.markDesktop?.getSpellcheckInfo?.()
      .then((info) => {
        if (info?.systemLocale) {
          setSystemLocale(info.systemLocale);
        }
      })
      .catch(() => {});
  }, []);

  const activeSpellLocale = useMemo(
    () => resolveEnglishSpellcheckLocale(spellcheckPrefs.localeMode, systemLocale),
    [spellcheckPrefs.localeMode, systemLocale]
  );

  useEffect(() => {
    saveSpellcheckPrefs(spellcheckPrefs);
    document.documentElement.lang = activeSpellLocale;
    window.markDesktop?.setSpellcheckConfig?.({
      enabled: spellcheckPrefs.enabled,
      locale: activeSpellLocale,
    }).catch(() => {});
  }, [spellcheckPrefs, activeSpellLocale]);

  // Persist OTA update preferences & keep Electron background updater synced
  const updateOtaPrefs = useCallback((patch: Partial<OtaUpdatePreferences>) => {
    setOtaPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveOtaPrefs(next);
      window.markDesktop?.setOtaConfig?.({
        autoCheck: next.autoCheck,
        autoDownloadAndInstall: next.autoDownloadAndInstall,
      }).catch(() => {});
      return next;
    });
  }, []);

  useEffect(() => {
    const unsub = window.markDesktop?.onOtaStatus?.((nextState) => {
      setOtaState(nextState);
      if (nextState.lastCheckedAt) {
        setOtaPrefs((prev) => {
          const next = { ...prev, lastCheckedAt: nextState.lastCheckedAt };
          saveOtaPrefs(next);
          return next;
        });
      }
      if (nextState.stage === 'ready') {
        setOtaBannerDismissed(false);
      }
    });

    if (window.markDesktop?.isElectron) {
      window.markDesktop.setOtaConfig?.({
        autoCheck: otaPrefs.autoCheck,
        autoDownloadAndInstall: otaPrefs.autoDownloadAndInstall,
      }).catch(() => {});
      window.markDesktop.getOtaInfo?.()
        .then((info) => {
          if (info?.state) setOtaState(info.state);
        })
        .catch(() => {});
    }

    return () => {
      unsub?.();
    };
    // Run subscription once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatic OTA update check on Android & Web when enabled (Electron runs checks in main process)
  useEffect(() => {
    if (window.markDesktop?.isElectron) return;
    if (!otaPrefs.autoCheck) {
      return;
    }

    const runAutoCheck = () => {
      void checkForOtaUpdates(otaPrefs, setOtaState, (patch) => updateOtaPrefs(patch));
    };

    const initialTimer = window.setTimeout(runAutoCheck, 4500);
    const periodicTimer = window.setInterval(runAutoCheck, 6 * 60 * 60 * 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(periodicTimer);
    };
  }, [otaPrefs, updateOtaPrefs]);

  // Persist active project ID
  useEffect(() => {
    saveActiveProjectId(activeProject ? activeProject.id : '');
  }, [activeProject]);

  // Auto-save projects to localStorage with brief "Saving..." feedback
  const persistProjects = useCallback((nextProjects: MarkProject[]) => {
    setSaveState('saving');
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      saveProjects(nextProjects);
      setSaveState('saved');
    }, 260);
  }, []);

  const updateActiveProject = useCallback(
    (updater: (prev: MarkProject) => MarkProject) => {
      const targetId = activeProject?.id;
      setProjects((prevList) => {
        const nextList = prevList.map((p) =>
          p.id === targetId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        );
        persistProjects(nextList);
        return nextList;
      });
    },
    [activeProject?.id, persistProjects]
  );

  const handleContentChange = useCallback(
    (newContent: string, pushHistory = true) => {
      if (!activeProject || newContent === activeProject.content) return;
      if (pushHistory) {
        setUndoStack((prev) => [...prev.slice(-49), activeProject.content]);
        setRedoStack([]);
      }
      updateActiveProject((p) => ({ ...p, content: newContent }));
    },
    [activeProject, updateActiveProject]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || !activeProject) return;
    const prevContent = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, activeProject.content]);
    updateActiveProject((p) => ({ ...p, content: prevContent }));
  }, [undoStack, activeProject, updateActiveProject]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0 || !activeProject) return;
    const nextContent = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, activeProject.content]);
    updateActiveProject((p) => ({ ...p, content: nextContent }));
  }, [redoStack, activeProject, updateActiveProject]);

  // Live Pagination Computation
  const pagination = useMemo(() => {
    if (!activeProject) {
      return { pages: [], headings: [], words: 0 };
    }
    return paginateDocument(
      activeProject.content,
      activeProject.title,
      activeProject.pageConfig,
      activeProject.header,
      activeProject.footer
    );
  }, [activeProject]);

  const stats = useMemo(
    () => computeDocumentStats(activeProject?.content || '', pagination.pages.length),
    [activeProject?.content, pagination.pages.length]
  );

  const clampedActivePage = Math.min(activePage, Math.max(1, pagination.pages.length));

  // Dispatch Ribbon Command to the currently active editor
  const dispatchRibbonCommand = useCallback(
    (cmd: RibbonCommand) => {
      if (viewMode === 'wysiwyg') {
        wysiwygRef.current?.applyCommand(cmd);
      } else if (viewMode === 'markdown' || viewMode === 'split') {
        markdownRef.current?.applyCommand(cmd);
      } else {
        // In Preview mode, switch to WYSIWYG if user triggers an editing command
        setViewMode('wysiwyg');
        requestAnimationFrame(() => wysiwygRef.current?.applyCommand(cmd));
      }
    },
    [viewMode]
  );

  const FONT_SIZE_STEPS = useMemo(
    () => [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36, 48, 72],
    []
  );

  const stepFontSize = useCallback(
    (direction: 1 | -1) => {
      const parsed = parseFloat(activeFormats.fontSize || '');
      const basePt = Number.isFinite(parsed)
        ? parsed
        : activeProject?.pageConfig.defaultFontSizePt || 11;

      let nextPt = basePt;
      if (direction > 0) {
        nextPt = FONT_SIZE_STEPS.find((s) => s > basePt) ?? Math.min(96, basePt + 4);
      } else {
        const rev = [...FONT_SIZE_STEPS].reverse();
        nextPt = rev.find((s) => s < basePt) ?? Math.max(6, basePt - 1);
      }
      const nextStr = `${nextPt}pt`;
      setActiveFormats((prev) => ({ ...prev, fontSize: nextStr }));
      dispatchRibbonCommand({ type: 'fontSize', value: nextStr });
    },
    [FONT_SIZE_STEPS, activeFormats.fontSize, activeProject?.pageConfig.defaultFontSizePt, dispatchRibbonCommand]
  );

  const handleCreateFromTemplate = useCallback(
    (tpl: DocumentTemplate) => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      const created = createProject(tpl.name, tpl.content);
      setProjects((prev) => {
        const next = [created, ...prev];
        saveProjects(next);
        return next;
      });
      setActiveId(created.id);
      setUndoStack([]);
      setRedoStack([]);
      setSaveState('saved');
    },
    []
  );

  // Global Keyboard Shortcuts (Zoom, Font Size, MS Word Formatting, Navigation & Export)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const lower = e.key.toLowerCase();
      if (!activeProject) {
        if (e.altKey && lower === 'n') {
          e.preventDefault();
          handleCreateFromTemplate({ id: 'blank', name: 'Untitled Document', description: '', content: '' });
          setFileBackstageOpen(false);
        }
        return;
      }
      const target = e.target as HTMLElement | null;
      const inPlainInput =
        target instanceof HTMLInputElement ||
        (target instanceof HTMLTextAreaElement && !target.closest('.editor-pane'));

      // 1. Zoom Shortcuts: Ctrl + + / Ctrl + = , Ctrl + - , Ctrl + 0
      if (!e.altKey && (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))));
        return;
      }
      if (!e.altKey && (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-')) {
        e.preventDefault();
        setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))));
        return;
      }
      if (!e.altKey && (e.code === 'Digit0' || e.code === 'Numpad0')) {
        e.preventDefault();
        setZoom(1);
        return;
      }

      // 2. Font Size Shortcuts: Ctrl+Shift+> / Ctrl+Shift+< / Ctrl+] / Ctrl+[
      if ((e.shiftKey && (e.key === '>' || e.code === 'Period')) || (!e.shiftKey && e.code === 'BracketRight')) {
        if (!inPlainInput) {
          e.preventDefault();
          stepFontSize(1);
        }
        return;
      }
      if ((e.shiftKey && (e.key === '<' || e.code === 'Comma')) || (!e.shiftKey && e.code === 'BracketLeft')) {
        if (!inPlainInput) {
          e.preventDefault();
          stepFontSize(-1);
        }
        return;
      }

      // 3. App-wide Document & Dialog Shortcuts
      // Print Studio / Print Preview (Ctrl+P / Ctrl+Shift+P)
      if (lower === 'p' && !e.altKey) {
        e.preventDefault();
        setPdfStudioOpen(true);
        return;
      }
      // Global Find & Replace (Ctrl+F) across Edit, Pages, Markdown & Split views
      if (lower === 'f' && !e.shiftKey && !e.altKey && !target?.closest('[role="dialog"]')) {
        e.preventDefault();
        if (viewMode === 'markdown' || viewMode === 'split') {
          setDocFindOpen(false);
          clearCssFindHighlights();
          markdownRef.current?.openFind();
        } else {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0 && editorPaneRef.current?.contains(sel.anchorNode)) {
            const selected = sel.toString().trim();
            if (selected && !selected.includes('\n') && selected.length <= 80) {
              setDocFindQuery(selected);
            }
          }
          setDocFindOpen(true);
          requestAnimationFrame(() => {
            docFindInputRef.current?.focus();
            docFindInputRef.current?.select();
          });
        }
        return;
      }
      if (lower === 's' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        saveProjects(projects);
        setSaveState('saved');
        return;
      }
      if (lower === 's' && e.shiftKey && !e.altKey) {
        e.preventDefault();
        if (activeProject) downloadMarkdownFile(activeProject);
        return;
      }
      if (lower === 'd' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setThemeDrawerOpen((v) => !v);
        return;
      }
      if (lower === 'n' && e.altKey) {
        e.preventDefault();
        const created = createProject('Untitled Document', '');
        const next = [created, ...projects];
        setProjects(next);
        saveProjects(next);
        setActiveId(created.id);
        setUndoStack([]);
        setRedoStack([]);
        return;
      }

      if (inPlainInput) return;

      // 4. Undo / Redo
      if (lower === 'z' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((lower === 'y' && !e.shiftKey && !e.altKey) || (lower === 'z' && e.shiftKey && !e.altKey)) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // 5. Page Break & Math
      if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        dispatchRibbonCommand({ type: 'pageBreak' });
        return;
      }
      if (e.altKey && lower === 'p') {
        e.preventDefault();
        setPdfStudioOpen(true);
        return;
      }
      if (e.altKey && lower === 'm') {
        e.preventDefault();
        latexTargetRef.current = null;
        setLatexModalState({ open: true, initialTex: '', displayMode: true });
        return;
      }

      // 6. Headings (Ctrl+Alt+1/2/3/0)
      if (e.altKey && !e.shiftKey) {
        if (e.code === 'Digit1') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'heading', value: '1' });
          return;
        }
        if (e.code === 'Digit2') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'heading', value: '2' });
          return;
        }
        if (e.code === 'Digit3') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'heading', value: '3' });
          return;
        }
        if (e.code === 'Digit0') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'paragraph' });
          return;
        }
      }

      // 7. Inline & Paragraph Formatting
      if (!e.altKey && !e.shiftKey) {
        if (lower === 'b') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'bold' });
        } else if (lower === 'i') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'italic' });
        } else if (lower === 'u') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'underline' });
        } else if (lower === 'e') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'align', value: 'center' });
        } else if (lower === 'l') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'align', value: 'left' });
        } else if (lower === 'r') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'align', value: 'right' });
        } else if (lower === 'j') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'align', value: 'justify' });
        } else if (lower === 'k') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'link' });
        } else if (e.code === 'Backquote') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'codeInline' });
        } else if (e.code === 'Backslash') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'clearFormat' });
        }
      } else if (!e.altKey && e.shiftKey) {
        if (lower === 'x') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'strike' });
        } else if (lower === 'l') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'ul' });
        } else if (lower === 'o') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'ol' });
        } else if (lower === 'q') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'blockquote' });
        } else if (lower === 'k') {
          e.preventDefault();
          dispatchRibbonCommand({ type: 'kbd' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [activeProject, dispatchRibbonCommand, handleCreateFromTemplate, handleRedo, handleUndo, projects, stepFontSize, viewMode]);

  // Ctrl + Mouse Wheel smooth zoom across the workspace
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.workspace-main')) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      setZoom((z) => Math.max(0.5, Math.min(1.6, Number((z + step).toFixed(2)))));
    };
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    return () => window.removeEventListener('wheel', onWheel, { capture: true });
  }, []);

  // Auto-fit zoom cleanly when resized down to phone dimensions
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth <= 768) {
        const fitZoom = Number(Math.max(0.42, Math.min(0.6, (window.innerWidth - 20) / 800)).toFixed(2));
        setZoom((z) => (z > 0.65 ? fitZoom : z));
        setShowOutline(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleJumpToPage = (pageNum: number) => {
    setActivePage(pageNum);
    if (viewMode === 'wysiwyg') {
      // Switch to paginated preview or scroll if needed
      const el = document.getElementById(`preview-page-${pageNum}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const el = document.getElementById(`preview-page-${pageNum}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleInsertLatex = (tex: string, displayMode: boolean) => {
    const targetEl = latexTargetRef.current;
    if (targetEl) {
      // Update existing chip inside WYSIWYG
      targetEl.setAttribute('data-latex', tex);
      targetEl.className = displayMode ? 'mark-latex-block' : 'mark-latex-inline';
      try {
        targetEl.innerHTML = katex.renderToString(tex, { displayMode, throwOnError: false, strict: false });
      } catch {
        targetEl.textContent = tex;
      }
      const root = targetEl.closest('.doc-content') as HTMLElement | null;
      if (root) {
        handleContentChange(htmlToMarkdown(root.innerHTML));
      }
      latexTargetRef.current = null;
      return;
    }

    if (viewMode === 'wysiwyg') {
      const rendered = katex.renderToString(tex, { displayMode, throwOnError: false, strict: false });
      const html = displayMode
        ? `<div class="mark-latex-block" data-latex="${tex.replace(/"/g, '&quot;')}" contenteditable="false">${rendered}</div><p><br/></p>`
        : `<span class="mark-latex-inline" data-latex="${tex.replace(/"/g, '&quot;')}" contenteditable="false">${rendered}</span>&nbsp;`;
      wysiwygRef.current?.insertHtml(html);
    } else {
      const md = displayMode ? `\n$$\n${tex}\n$$\n` : `$${tex}$`;
      markdownRef.current?.insertSnippet(md);
    }
  };

  const handleInsertJsField = (expr: string) => {
    const targetEl = jsFieldTargetRef.current;
    if (targetEl) {
      targetEl.setAttribute('data-expr', expr);
      targetEl.textContent = `{{${expr}}}`;
      const root = targetEl.closest('.doc-content') as HTMLElement | null;
      if (root) {
        handleContentChange(htmlToMarkdown(root.innerHTML));
      }
      jsFieldTargetRef.current = null;
      return;
    }
    dispatchRibbonCommand({ type: 'insertField', value: expr });
  };

  const handleInsertTable = (rows: number, cols: number) => {
    if (viewMode === 'wysiwyg') {
      const headerCells = Array.from({ length: cols }, (_, c) => `<th>Header ${c + 1}</th>`).join('');
      const bodyRows = Array.from({ length: Math.max(1, rows - 1) }, () => {
        const tds = Array.from({ length: cols }, () => `<td>Cell</td>`).join('');
        return `<tr>${tds}</tr>`;
      }).join('');
      wysiwygRef.current?.insertHtml(
        `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table><p><br/></p>`
      );
    } else {
      const header = `| ${Array.from({ length: cols }, (_, c) => `Header ${c + 1}`).join(' | ')} |`;
      const sep = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`;
      const body = Array.from({ length: Math.max(1, rows - 1) }, () =>
        `| ${Array.from({ length: cols }, () => 'Cell').join(' | ')} |`
      ).join('\n');
      markdownRef.current?.insertSnippet(`\n${header}\n${sep}\n${body}\n\n`);
    }
  };

  const handleInsertImage = (src: string, alt: string, align: string, width: string, caption?: string) => {
    const imgTag = `<img src="${src}" alt="${alt}" width="${width}" />`;
    const html = caption
      ? `<figure align="${align}">${imgTag}<figcaption>${caption}</figcaption></figure>`
      : `<div align="${align}">${imgTag}</div>`;
    if (viewMode === 'wysiwyg') {
      wysiwygRef.current?.insertHtml(`${html}<p><br/></p>`);
    } else {
      markdownRef.current?.insertSnippet(`\n${html}\n`);
    }
  };

  const handleInsertSvgMarkup = (svgHtml: string, align: string, caption?: string) => {
    const html = caption
      ? `<figure align="${align}">${svgHtml}<figcaption>${caption}</figcaption></figure>`
      : `<div align="${align}">${svgHtml}</div>`;
    if (viewMode === 'wysiwyg') {
      wysiwygRef.current?.insertHtml(`${html}<p><br/></p>`);
    } else {
      markdownRef.current?.insertSnippet(`\n${html}\n`);
    }
  };

  const handleImportFile = async (file: File) => {
    const text = await file.text();
    if (file.name.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text) as MarkProject;
        if (parsed && typeof parsed.content === 'string') {
          const base = createProject(parsed.title || file.name.replace(/\.json$/i, ''), parsed.content);
          const imported: MarkProject = {
            ...base,
            pageConfig: parsed.pageConfig || base.pageConfig,
            header: parsed.header || base.header,
            footer: parsed.footer || base.footer,
          };
          const next = [imported, ...projects];
          setProjects(next);
          saveProjects(next);
          setActiveId(imported.id);
          return;
        }
      } catch {
        // fallback to text import
      }
    }
    const cleanTitle = file.name.replace(/\.(md|markdown|txt|html|htm)$/i, '');
    const imported = createProject(cleanTitle, text);
    const next = [imported, ...projects];
    setProjects(next);
    saveProjects(next);
    setActiveId(imported.id);
  };

  const handleDownloadPdf = async () => {
    if (!exportSheetsRef.current || !activeProject) return;
    try {
      setExportingProgress('Preparing PDF...');
      await exportPagesToPdf(exportSheetsRef.current, activeProject, (cur, total) => {
        setExportingProgress(`Rendering ${cur}/${total}...`);
      });
    } finally {
      setExportingProgress(null);
    }
  };

  const handleDuplicateProject = (proj: MarkProject) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const copy: MarkProject = {
      ...proj,
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: `${proj.title} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [copy, ...projects];
    setProjects(next);
    saveProjects(next);
    setActiveId(copy.id);
    setUndoStack([]);
    setRedoStack([]);
    setSaveState('saved');
  };

  const handleRenameProject = (id: string, nextTitle: string) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const trimmed = nextTitle.trim() || 'Untitled Document';
    const next = projects.map((p) =>
      p.id === id ? { ...p, title: trimmed, updatedAt: new Date().toISOString() } : p
    );
    setProjects(next);
    saveProjects(next);
    setSaveState('saved');
  };

  const handleDeleteProject = (id: string) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    saveProjects(remaining);
    if (remaining.length === 0) {
      setActiveId('');
      saveActiveProjectId('');
      setUndoStack([]);
      setRedoStack([]);
      setPdfStudioOpen(false);
      setAiCopilotState({ open: false, selectedText: '' });
      setHeaderFooterOpen(false);
      setFileBackstageOpen(true);
      setSaveState('saved');
      return;
    }
    if (activeId === id) {
      setActiveId(remaining[0].id);
      setUndoStack([]);
      setRedoStack([]);
    }
    setSaveState('saved');
  };

  const openFindBar = useCallback(() => {
    if (viewMode === 'markdown' || viewMode === 'split') {
      setDocFindOpen(false);
      clearCssFindHighlights();
      markdownRef.current?.openFind();
      return;
    }
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorPaneRef.current?.contains(sel.anchorNode)) {
      const selected = sel.toString().trim();
      if (selected && !selected.includes('\n') && selected.length <= 80) {
        setDocFindQuery(selected);
      }
    }
    setDocFindOpen(true);
    requestAnimationFrame(() => {
      docFindInputRef.current?.focus();
      docFindInputRef.current?.select();
    });
  }, [viewMode]);

  useEffect(() => {
    const isDomView = viewMode === 'wysiwyg' || viewMode === 'preview';
    if (!docFindOpen || !isDomView || !activeProject) {
      docFindRangesRef.current = [];
      clearCssFindHighlights();
      return;
    }

    const raf = requestAnimationFrame(() => {
      const ranges = collectDomFindRanges(editorPaneRef.current, docFindQuery, docFindCaseSensitive);
      docFindRangesRef.current = ranges;
      setDocFindMatchesCount(ranges.length);
      if (ranges.length === 0) {
        clearCssFindHighlights();
        return;
      }
      const clampedIdx = Math.max(0, Math.min(docFindActiveIdx, ranges.length - 1));
      if (clampedIdx !== docFindActiveIdx) {
        setDocFindActiveIdx(clampedIdx);
      }
      applyCssFindHighlights(ranges, clampedIdx);
      scrollFindRangeIntoView(ranges[clampedIdx]);
    });

    return () => cancelAnimationFrame(raf);
  }, [
    docFindOpen,
    docFindQuery,
    docFindCaseSensitive,
    docFindActiveIdx,
    viewMode,
    activeProject,
  ]);

  useEffect(() => {
    return () => clearCssFindHighlights();
  }, []);

  const handleDocFindPrev = () => {
    if (docFindMatchesCount === 0) return;
    setDocFindActiveIdx((idx) => (idx - 1 + docFindMatchesCount) % docFindMatchesCount);
  };

  const handleDocFindNext = () => {
    if (docFindMatchesCount === 0) return;
    setDocFindActiveIdx((idx) => (idx + 1) % docFindMatchesCount);
  };

  const handleDocReplaceOne = () => {
    const ranges = docFindRangesRef.current;
    if (viewMode !== 'wysiwyg' || ranges.length === 0) return;
    const clampedIdx = Math.max(0, Math.min(docFindActiveIdx, ranges.length - 1));
    const replaced = replaceDomRangeText(ranges[clampedIdx], docReplaceQuery);
    if (replaced) {
      wysiwygRef.current?.syncFromDom();
    } else if (ranges.length > 1) {
      setDocFindActiveIdx((clampedIdx + 1) % ranges.length);
    }
  };

  const handleDocReplaceAll = () => {
    const ranges = docFindRangesRef.current;
    if (viewMode !== 'wysiwyg' || ranges.length === 0) return;
    let changed = false;
    for (let i = ranges.length - 1; i >= 0; i -= 1) {
      if (replaceDomRangeText(ranges[i], docReplaceQuery)) {
        changed = true;
      }
    }
    if (changed) {
      wysiwygRef.current?.syncFromDom();
      setDocFindActiveIdx(0);
    }
  };

  const openDocumentation = () => {
    if (window.markDesktop?.isElectron && window.markDesktop.openDocs) {
      void window.markDesktop.openDocs().then((ok) => {
        if (!ok) window.open('./docs/index.html', '_blank', 'noopener,noreferrer');
      });
      return;
    }
    window.open('./docs/index.html', '_blank', 'noopener,noreferrer');
  };

  const handleApplyCopilotResult = (res: AICopilotResult, replaceSelectionOnly: boolean) => {
    if (replaceSelectionOnly) {
      if (viewMode === 'wysiwyg' && wysiwygRef.current) {
        wysiwygRef.current.insertHtml(renderSectionToHtml(res.nextContent));
      } else if (markdownRef.current) {
        markdownRef.current.insertSnippet(res.nextContent);
      } else {
        handleContentChange(res.nextContent, true);
      }
    } else if (activeProject) {
      setUndoStack((prev) => [...prev.slice(-49), activeProject.content]);
      setRedoStack([]);
      updateActiveProject((p) => ({
        ...p,
        content: res.nextContent,
        title: res.nextTitle ?? p.title,
        pageConfig: res.pageConfigPatch ? { ...p.pageConfig, ...res.pageConfigPatch } : p.pageConfig,
        header: res.headerPatch ? { ...p.header, ...res.headerPatch } : p.header,
        footer: res.footerPatch ? { ...p.footer, ...res.footerPatch } : p.footer,
      }));
    }
  };

  if (!activeProject) {
    return (
      <div className="app-shell">
        <FileBackstage
          open={true}
          onClose={() => {}}
          projects={projects}
          activeProject={undefined}
          onSelectProject={(id) => {
            setActiveId(id);
            setUndoStack([]);
            setRedoStack([]);
            setFileBackstageOpen(false);
          }}
          onCreateFromTemplate={(tpl) => {
            handleCreateFromTemplate(tpl);
            setFileBackstageOpen(false);
          }}
          onDuplicateProject={handleDuplicateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onImportFile={(file) => {
            void handleImportFile(file);
            setFileBackstageOpen(false);
          }}
          onOpenPdfStudio={() => {}}
          onPrint={() => {}}
          onExportMarkdown={() => {}}
          onExportHtml={() => {}}
          onExportProjectJson={() => {}}
          onOpenAbout={() => setAboutOpen(true)}
          onOpenDocs={openDocumentation}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />
        <AboutModal
          open={aboutOpen}
          onClose={() => setAboutOpen(false)}
          onOpenDocs={openDocumentation}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />
        <SettingsModal
          open={settingsModalOpen}
          onClose={() => setSettingsModalOpen(false)}
          otaPrefs={otaPrefs}
          otaState={otaState}
          onUpdateOtaPrefs={updateOtaPrefs}
          onCheckNow={() =>
            void checkForOtaUpdates(otaPrefs, setOtaState, (patch) => updateOtaPrefs(patch))
          }
          onInstallOrDownload={() =>
            void triggerOtaInstallOrDownload(otaState, setOtaState, (patch) => updateOtaPrefs(patch))
          }
          onOpenCustomizeToolbar={() => setCustomizeToolbarOpen(true)}
          onOpenSpellcheck={() => setSpellcheckModalOpen(true)}
        />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Phone-Friendly Header + Slide-Over Navigation & Bottom Dock */}
      <MobileToolbar
        title={activeProject.title}
        onTitleChange={(t) => updateActiveProject((p) => ({ ...p, title: t }))}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        pageConfig={activeProject.pageConfig}
        onPageConfigChange={(patch: Partial<PageConfig>) =>
          updateActiveProject((p) => ({
            ...p,
            pageConfig: { ...p.pageConfig, ...patch },
          }))
        }
        onCommand={dispatchRibbonCommand}
        onOpenFileBackstage={() => setFileBackstageOpen(true)}
        onOpenCopilot={() => setAiCopilotState({ open: true, selectedText: '' })}
        onOpenAiMedia={() =>
          setAiMediaState({
            open: true,
            tab: 'finder',
            contextText: activeProject.title || activeProject.content.slice(0, 180),
          })
        }
        onOpenShapes={() => setShapesModalOpen(true)}
        onOpenImage={() => setImageModalOpen(true)}
        onOpenStockMedia={() => setStockMediaOpen(true)}
        onOpenTable={() => setTableModalOpen(true)}
        onOpenStyledBox={() => setStyledBoxOpen(true)}
        onOpenLatex={() => {
          latexTargetRef.current = null;
          setLatexModalState({ open: true, initialTex: '', displayMode: true });
        }}
        onOpenJsField={() => {
          jsFieldTargetRef.current = null;
          setJsFieldModalState({ open: true, initialExpr: 'page + " of " + totalPages' });
        }}
        onOpenHeaderFooter={() => setHeaderFooterOpen(true)}
        onOpenTheme={() => setThemeDrawerOpen(true)}
        onOpenSpellcheck={() => setSpellcheckModalOpen(true)}
        onToggleOutline={() => setShowOutline((v) => !v)}
        onToggleRuler={() => setShowRuler((v) => !v)}
        onToggleGuides={() => setShowFormattingGuides((v) => !v)}
        onOpenPdfStudio={() => setPdfStudioOpen(true)}
        onPrint={() => setPdfStudioOpen(true)}
        onOpenDocs={openDocumentation}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        zoom={zoom}
        onZoomChange={setZoom}
      />

      {/* Merged Green Header + MS Word Ribbon (Desktop) */}
      <Ribbon
        headerBar={
          <TitleBar
            title={activeProject.title}
            onTitleChange={(t) => updateActiveProject((p) => ({ ...p, title: t }))}
            saveState={saveState}
            lastSavedAt={activeProject.updatedAt}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            showOutline={showOutline}
            onToggleOutline={() => setShowOutline((v) => !v)}
            onNewBlankDoc={() =>
              handleCreateFromTemplate({ id: 'blank', name: 'Untitled Document', description: '', content: '' })
            }
            onExportMd={() => downloadMarkdownFile(activeProject)}
            onInsertPageBreak={() => dispatchRibbonCommand({ type: 'pageBreak' })}
            onOpenPdfStudio={() => setPdfStudioOpen(true)}
            onPrint={() => setPdfStudioOpen(true)}
            onOpenThemeDrawer={() => setThemeDrawerOpen((v) => !v)}
            onOpenSettings={() => setSettingsModalOpen(true)}
            hasUpdateReady={otaState.stage === 'ready' || otaState.stage === 'available'}
            onOpenAbout={() => setAboutOpen(true)}
            qatItems={toolbarPrefs.qatItems}
            onOpenCustomizeToolbar={() => setCustomizeToolbarOpen(true)}
          />
        }
        activeTab={ribbonTab}
        onTabChange={setRibbonTab}
        visibleTabs={toolbarPrefs.visibleTabs}
        onOpenCustomizeToolbar={() => setCustomizeToolbarOpen(true)}
        collapsed={ribbonCollapsed}
        onToggleCollapse={() => setRibbonCollapsed((v) => !v)}
        onOpenFileBackstage={() => setFileBackstageOpen(true)}
        onCommand={dispatchRibbonCommand}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        pageConfig={activeProject.pageConfig}
        onPageConfigChange={(patch: Partial<PageConfig>) =>
          updateActiveProject((p) => ({
            ...p,
            pageConfig: { ...p.pageConfig, ...patch },
          }))
        }
        header={activeProject.header}
        footer={activeProject.footer}
        onOpenHeaderFooterModal={() => setHeaderFooterOpen(true)}
        onOpenLatexModal={(displayMode) => {
          latexTargetRef.current = null;
          setLatexModalState({
            open: true,
            initialTex: '',
            displayMode,
          });
        }}
        onOpenStyledBoxModal={() => setStyledBoxOpen(true)}
        onOpenTableModal={() => setTableModalOpen(true)}
        onOpenJsFieldModal={() => {
          jsFieldTargetRef.current = null;
          setJsFieldModalState({
            open: true,
            initialExpr: 'page + " of " + totalPages',
          });
        }}
        onOpenImageModal={() => setImageModalOpen(true)}
        onOpenStockMediaModal={() => setStockMediaOpen(true)}
        onOpenShapesModal={() => setShapesModalOpen(true)}
        onOpenAiMediaModal={() =>
          setAiMediaState({
            open: true,
            tab: 'finder',
            contextText: activeProject.title || activeProject.content.slice(0, 180),
          })
        }
        onOpenCopilot={() => setAiCopilotState({ open: true, selectedText: '' })}
        onOpenThemeDialog={() => setThemeDrawerOpen(true)}
        uiTheme={uiTheme}
        showRuler={showRuler}
        onToggleRuler={() => setShowRuler((v) => !v)}
        showOutline={showOutline}
        onToggleOutline={() => setShowOutline((v) => !v)}
        showFormattingGuides={showFormattingGuides}
        onToggleFormattingGuides={() => setShowFormattingGuides((v) => !v)}
        spellcheckEnabled={spellcheckPrefs.enabled}
        onOpenSpellcheck={() => setSpellcheckModalOpen(true)}
        zoom={zoom}
        onZoomChange={setZoom}
        onPrint={() => setPdfStudioOpen(true)}
        onOpenPdfStudio={() => setPdfStudioOpen(true)}
        onOpenDocs={openDocumentation}
        onOpenFind={openFindBar}
        onOpenSettings={() => setSettingsModalOpen(true)}
        activeFormats={activeFormats}
      />

      {/* Main Workspace */}
      <main className="workspace-main no-print">
        {showOutline && (
          <OutlineSidebar
            headings={pagination.headings}
            pages={pagination.pages}
            activePage={clampedActivePage}
            onJumpToPage={(pageNum) => {
              if (viewMode === 'wysiwyg' || viewMode === 'markdown') {
                setViewMode('split');
                setTimeout(() => handleJumpToPage(pageNum), 60);
              } else {
                handleJumpToPage(pageNum);
              }
            }}
          />
        )}

        <div className="editor-pane" ref={editorPaneRef}>
          {docFindOpen && (viewMode === 'wysiwyg' || viewMode === 'preview') && (
            <FindReplaceBar
              findQuery={docFindQuery}
              onFindQueryChange={(val) => {
                setDocFindQuery(val);
                setDocFindActiveIdx(0);
              }}
              replaceQuery={docReplaceQuery}
              onReplaceQueryChange={setDocReplaceQuery}
              caseSensitive={docFindCaseSensitive}
              onToggleCaseSensitive={() => {
                setDocFindCaseSensitive((v) => !v);
                setDocFindActiveIdx(0);
              }}
              totalMatches={docFindOpen ? docFindMatchesCount : 0}
              activeMatchIndex={docFindActiveIdx}
              onPrev={handleDocFindPrev}
              onNext={handleDocFindNext}
              onReplaceOne={handleDocReplaceOne}
              onReplaceAll={handleDocReplaceAll}
              canReplace={viewMode === 'wysiwyg'}
              readOnlyHint="Switch to Edit or Markdown view to replace"
              onClose={() => {
                setDocFindOpen(false);
                clearCssFindHighlights();
              }}
              inputRef={docFindInputRef}
            />
          )}
          {viewMode === 'wysiwyg' && (
            <WysiwygEditor
              key={activeProject.id}
              ref={wysiwygRef}
              rawContent={activeProject.content}
              onChange={(md) => handleContentChange(md)}
              title={activeProject.title}
              pageConfig={activeProject.pageConfig}
              header={activeProject.header}
              footer={activeProject.footer}
              totalPages={pagination.pages.length}
              wordCount={stats.words}
              zoom={zoom}
              onZoomChange={setZoom}
              showRuler={showRuler}
              showFormattingGuides={showFormattingGuides}
              spellcheckEnabled={spellcheckPrefs.enabled}
              spellcheckLocale={activeSpellLocale}
              onActiveFormatsChange={setActiveFormats}
              onEditLatexChip={(el, initialTex, displayMode) => {
                latexTargetRef.current = el;
                setLatexModalState({ open: true, initialTex, displayMode });
              }}
              onEditFieldChip={(el, initialExpr) => {
                jsFieldTargetRef.current = el;
                setJsFieldModalState({ open: true, initialExpr });
              }}
              onOpenImageModal={() => setImageModalOpen(true)}
              onStepFontSize={stepFontSize}
              onOpenHeaderFooterModal={() => setHeaderFooterOpen(true)}
              onOpenAiMedia={(tab, contextText) =>
                setAiMediaState({ open: true, tab, contextText })
              }
              onOpenAiCopilot={(selectedText) =>
                setAiCopilotState({ open: true, selectedText })
              }
            />
          )}

          {viewMode === 'markdown' && (
            <MarkdownEditor
              key={activeProject.id}
              ref={markdownRef}
              value={activeProject.content}
              onChange={(md) => handleContentChange(md)}
              spellcheckEnabled={spellcheckPrefs.enabled}
              spellcheckLocale={activeSpellLocale}
              onStepFontSize={stepFontSize}
              onOpenAiMedia={(tab, contextText) =>
                setAiMediaState({ open: true, tab, contextText })
              }
              onOpenAiCopilot={(selectedText) =>
                setAiCopilotState({ open: true, selectedText })
              }
            />
          )}

          {viewMode === 'split' && (
            <div className="split-workspace">
              <MarkdownEditor
                key={activeProject.id}
                ref={markdownRef}
                value={activeProject.content}
                onChange={(md) => handleContentChange(md)}
                spellcheckEnabled={spellcheckPrefs.enabled}
                spellcheckLocale={activeSpellLocale}
                onStepFontSize={stepFontSize}
                onOpenAiMedia={(tab, contextText) =>
                  setAiMediaState({ open: true, tab, contextText })
                }
                onOpenAiCopilot={(selectedText) =>
                  setAiCopilotState({ open: true, selectedText })
                }
              />
              <PaginatedViewer
                pages={pagination.pages}
                pageConfig={activeProject.pageConfig}
                header={activeProject.header}
                footer={activeProject.footer}
                zoom={isAndroidNative() ? zoom : Math.min(zoom, showOutline ? 0.56 : 0.72)}
                onZoomChange={setZoom}
                activePage={clampedActivePage}
                onPageSelect={setActivePage}
                containerRef={previewScrollerRef}
              />
            </div>
          )}

          {viewMode === 'preview' && (
            <PaginatedViewer
              pages={pagination.pages}
              pageConfig={activeProject.pageConfig}
              header={activeProject.header}
              footer={activeProject.footer}
              zoom={zoom}
              onZoomChange={setZoom}
              activePage={clampedActivePage}
              onPageSelect={setActivePage}
              containerRef={previewScrollerRef}
            />
          )}
        </div>
      </main>

      {/* Bottom Status Bar */}
      <StatusBar
        currentPage={clampedActivePage}
        totalPages={pagination.pages.length}
        words={stats.words}
        characters={stats.characters}
        readingTimeMin={stats.readingTimeMin}
        spellcheckEnabled={spellcheckPrefs.enabled}
        spellcheckLocale={activeSpellLocale}
        onOpenSpellcheck={() => setSpellcheckModalOpen(true)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        zoom={zoom}
        onZoomChange={setZoom}
      />

      {/* Hidden 1:1 Print & PDF Export Sheets */}
      <PrintExportSheets
        pages={pagination.pages}
        pageConfig={activeProject.pageConfig}
        header={activeProject.header}
        footer={activeProject.footer}
        exportRef={exportSheetsRef}
      />

      {/* Backstage File & Project Hub */}
      <FileBackstage
        open={fileBackstageOpen}
        onClose={() => setFileBackstageOpen(false)}
        projects={projects}
        activeProject={activeProject}
        onSelectProject={(id) => {
          setActiveId(id);
          setUndoStack([]);
          setRedoStack([]);
        }}
        onCreateFromTemplate={handleCreateFromTemplate}
        onDuplicateProject={handleDuplicateProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onImportFile={handleImportFile}
        onOpenPdfStudio={() => setPdfStudioOpen(true)}
        onPrint={() => setPdfStudioOpen(true)}
        onExportMarkdown={() => downloadMarkdownFile(activeProject)}
        onExportHtml={() => downloadStandaloneHtml(activeProject, pagination.pages)}
        onExportProjectJson={() => downloadProjectJson(activeProject)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenDocs={openDocumentation}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      {/* Studio Modals & Customizers */}
      <LatexModal
        open={latexModalState.open}
        initialTex={latexModalState.initialTex}
        initialDisplayMode={latexModalState.displayMode}
        onClose={() => {
          latexTargetRef.current = null;
          setLatexModalState((s) => ({ ...s, open: false }));
        }}
        onInsert={handleInsertLatex}
      />

      <StyledBoxModal
        open={styledBoxOpen}
        onClose={() => setStyledBoxOpen(false)}
        onInsertHtml={(html) => dispatchRibbonCommand({ type: 'insertHtml', value: html })}
      />

      <TableModal
        open={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        onInsertTable={handleInsertTable}
      />

      <ImageModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onInsertImage={handleInsertImage}
        onInsertSvgMarkup={handleInsertSvgMarkup}
      />

      <StockMediaModal
        open={stockMediaOpen}
        defaultAccent={uiTheme.primary}
        defaultSecondary={uiTheme.secondary}
        onClose={() => setStockMediaOpen(false)}
        onInsertImage={handleInsertImage}
        onInsertSvgMarkup={handleInsertSvgMarkup}
      />

      <ShapesModal
        open={shapesModalOpen}
        defaultAccent={uiTheme.primary}
        onClose={() => setShapesModalOpen(false)}
        onInsertSvgMarkup={handleInsertSvgMarkup}
      />

      <AIMediaModal
        open={aiMediaState.open}
        initialTab={aiMediaState.tab}
        initialContext={aiMediaState.contextText}
        defaultAccent={uiTheme.primary}
        defaultSecondary={uiTheme.secondary}
        onClose={() => setAiMediaState((s) => ({ ...s, open: false }))}
        onInsertImage={handleInsertImage}
        onInsertSvgMarkup={handleInsertSvgMarkup}
      />

      <AICopilotModal
        open={aiCopilotState.open}
        onClose={() => setAiCopilotState((s) => ({ ...s, open: false }))}
        project={activeProject}
        selectedText={aiCopilotState.selectedText}
        onApplyResult={handleApplyCopilotResult}
      />

      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onOpenDocs={openDocumentation}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      <SettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        otaPrefs={otaPrefs}
        otaState={otaState}
        onUpdateOtaPrefs={updateOtaPrefs}
        onCheckNow={() =>
          void checkForOtaUpdates(otaPrefs, setOtaState, (patch) => updateOtaPrefs(patch))
        }
        onInstallOrDownload={() =>
          void triggerOtaInstallOrDownload(otaState, setOtaState, (patch) => updateOtaPrefs(patch))
        }
        onOpenTheme={() => setThemeDrawerOpen(true)}
        onOpenCustomizeToolbar={() => setCustomizeToolbarOpen(true)}
        onOpenSpellcheck={() => setSpellcheckModalOpen(true)}
      />

      {!otaBannerDismissed &&
        (otaState.stage === 'ready' ||
          (otaState.stage === 'available' && !otaPrefs.autoDownloadAndInstall)) && (
          <div
            className="no-print"
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              right: 16,
              bottom: 40,
              zIndex: 68,
              maxWidth: 360,
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--ui-surface-elevated)',
              color: 'var(--ui-text)',
              border: '1px solid var(--ui-primary)',
              boxShadow: 'var(--shadow-modal)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 13 }}>
              {otaState.stage === 'ready'
                ? 'Update Ready'
                : `Update ${otaState.latestTag || ''} Available`}
            </div>
            {otaState.message && (
              <div style={{ fontSize: 12, color: 'var(--ui-text-muted)' }}>
                {otaState.message}
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)' }}
                onClick={() => setOtaBannerDismissed(true)}
              >
                Later
              </button>
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)' }}
                onClick={() => setSettingsModalOpen(true)}
              >
                Settings
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                onClick={() =>
                  void triggerOtaInstallOrDownload(otaState, setOtaState, (patch) =>
                    updateOtaPrefs(patch)
                  )
                }
              >
                {otaState.stage === 'ready'
                  ? isAndroidNative()
                    ? 'Install'
                    : window.markDesktop?.isElectron
                      ? 'Restart & Update'
                      : 'Download'
                  : 'Download'}
              </button>
            </div>
          </div>
        )}

      <CustomizeToolbarModal
        open={customizeToolbarOpen}
        prefs={toolbarPrefs}
        onChange={setToolbarPrefs}
        onClose={() => setCustomizeToolbarOpen(false)}
      />

      <SpellcheckModal
        open={spellcheckModalOpen}
        prefs={spellcheckPrefs}
        systemLocale={systemLocale}
        resolvedLocale={activeSpellLocale}
        onChange={setSpellcheckPrefs}
        onClose={() => setSpellcheckModalOpen(false)}
      />

      <JsFieldModal
        open={jsFieldModalState.open}
        initialExpr={jsFieldModalState.initialExpr}
        totalPages={pagination.pages.length}
        title={activeProject.title}
        wordCount={stats.words}
        onClose={() => {
          jsFieldTargetRef.current = null;
          setJsFieldModalState((s) => ({ ...s, open: false }));
        }}
        onInsertExpr={handleInsertJsField}
      />

      <HeaderFooterModal
        open={headerFooterOpen}
        header={activeProject.header}
        footer={activeProject.footer}
        onClose={() => setHeaderFooterOpen(false)}
        onSave={(header: HeaderFooterConfig, footer: HeaderFooterConfig) =>
          updateActiveProject((p) => ({ ...p, header, footer }))
        }
      />

      <DesignThemeModal
        open={themeDrawerOpen}
        theme={uiTheme}
        pageConfig={activeProject.pageConfig}
        onChangeTheme={setUiTheme}
        onChangePageConfig={(patch: Partial<PageConfig>) =>
          updateActiveProject((p) => ({
            ...p,
            pageConfig: { ...p.pageConfig, ...patch },
          }))
        }
        onClose={() => setThemeDrawerOpen(false)}
      />

      <PdfStudioModal
        open={pdfStudioOpen}
        onClose={() => setPdfStudioOpen(false)}
        pages={pagination.pages}
        pageConfig={activeProject.pageConfig}
        header={activeProject.header}
        footer={activeProject.footer}
        onChangePageConfig={(patch: Partial<PageConfig>) =>
          updateActiveProject((p) => ({
            ...p,
            pageConfig: { ...p.pageConfig, ...patch },
          }))
        }
        onDownloadPdf={handleDownloadPdf}
        onPrint={(opts?: DesktopPrintOptions) => void printDocument(activeProject, opts)}
        onOpenPdfPreview={async () => {
          await openSystemPdfPreview(activeProject);
        }}
        onBackToEdit={() => setViewMode('wysiwyg')}
        exportingProgress={exportingProgress}
      />
    </div>
  );
}

export default App;
