import React, { useEffect, useState } from 'react';
import katex from 'katex';
import { isAndroidNative } from '../utils/androidZoom';
import {
  X,
  Sigma,
  Printer,
  FileDown,
  Edit3,
  RotateCcw,
  Check,
  Sparkles,
  Upload,
  Search,
  Globe,
  Shapes,
  Sticker,
  BookOpen,
  ExternalLink,
  Settings,
} from 'lucide-react';
import type {
  HeaderFooterConfig,
  PageConfig,
  PaginatedPage,
  QatItemId,
  RadiusStyle,
  RibbonTab,
  SpellcheckLocaleMode,
  SpellcheckPreferences,
  ToolbarPreferences,
  UIThemeConfig,
} from '../types/document';
import { THEME_PRESETS } from '../styles/themes';
import { evaluatePageExpression } from '../engine/expressionEvaluator';
import { PaginatedViewer } from './PaginatedViewer';
import {
  parsePageRangesZeroIndexed,
  type DesktopPrinterInfo,
  type DesktopPrintOptions,
} from '../engine/pdfExporter';
import { VECTOR_ASSETS } from '../data/stockIllustrations';
import { FontPickerDropdown } from './FontPickerDropdown';
import {
  DEFAULT_TOOLBAR_PREFS,
  DEFAULT_HEADER,
  DEFAULT_FOOTER,
  saveDefaultHeaderFooter,
} from '../storage/projectStore';

export const ModalShell: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  children: React.ReactNode;
}> = ({ open, onClose, title, width = 540, children }) => {
  if (!open) return null;
  return (
    <div
      className="no-print mark-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(15, 14, 10, 0.48)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="mark-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: width,
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--ui-surface-elevated)',
          color: 'var(--ui-text)',
          border: '1px solid var(--ui-border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderBottom: '1px solid var(--ui-border)',
            background: 'var(--ui-surface)',
          }}
        >
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600 }}>
            {title}
          </span>
          <button type="button" className="ui-btn" onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
        <div style={{ padding: 18, overflowY: 'auto' }}>{children}</div>
      </div>
    </div>
  );
};

/* ---------------- 1. LaTeX Equation Modal ---------------- */
export const LatexModal: React.FC<{
  open: boolean;
  initialTex: string;
  initialDisplayMode: boolean;
  onClose: () => void;
  onInsert: (tex: string, displayMode: boolean) => void;
}> = ({ open, initialTex, initialDisplayMode, onClose, onInsert }) => {
  if (!open) return null;
  return (
    <LatexModalBody
      key={`${initialTex}-${initialDisplayMode}`}
      initialTex={initialTex}
      initialDisplayMode={initialDisplayMode}
      onClose={onClose}
      onInsert={onInsert}
    />
  );
};

const LatexModalBody: React.FC<{
  initialTex: string;
  initialDisplayMode: boolean;
  onClose: () => void;
  onInsert: (tex: string, displayMode: boolean) => void;
}> = ({ initialTex, initialDisplayMode, onClose, onInsert }) => {
  const [tex, setTex] = useState(
    initialTex || '\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}'
  );
  const [displayMode, setDisplayMode] = useState(initialDisplayMode);

  const previewHtml = React.useMemo(() => {
    try {
      return katex.renderToString(tex, { displayMode, throwOnError: false, strict: false });
    } catch {
      return '<span>Invalid LaTeX</span>';
    }
  }, [tex, displayMode]);

  const quickSymbols = [
    { label: 'Fraction', code: '\\frac{a}{b}' },
    { label: 'Sum', code: '\\sum_{i=1}^{n} x_i' },
    { label: 'Integral', code: '\\int_{a}^{b} f(x)\\,dx' },
    { label: 'Sqrt', code: '\\sqrt{x^2 + y^2}' },
    { label: 'Matrix', code: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}' },
    { label: 'Limit', code: '\\lim_{x \\to \\infty} f(x)' },
    { label: 'Alpha/Beta', code: '\\alpha, \\beta, \\gamma, \\theta, \\lambda' },
    { label: 'Nabla', code: '\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}' },
  ];

  return (
    <ModalShell open onClose={onClose} title="LaTeX Equation Composer (KaTeX)" width={580}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
            <input
              type="radio"
              checked={!displayMode}
              onChange={() => setDisplayMode(false)}
            />
            Inline ($...$)
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
            <input
              type="radio"
              checked={displayMode}
              onChange={() => setDisplayMode(true)}
            />
            Block Display ($$...$$)
          </label>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {quickSymbols.map((s) => (
            <button
              key={s.label}
              type="button"
              className="ui-btn"
              style={{ border: '1px solid var(--ui-border)', fontSize: 11.5 }}
              onClick={() => setTex((prev) => (prev ? `${prev} ${s.code}` : s.code))}
            >
              {s.label}
            </button>
          ))}
        </div>

        <textarea
          value={tex}
          onChange={(e) => setTex(e.target.value)}
          rows={4}
          style={{
            width: '100%',
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            padding: 10,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--ui-border)',
            background: 'var(--ui-surface)',
            color: 'var(--ui-text)',
          }}
        />

        <div
          style={{
            padding: 16,
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--ui-border)',
            background: '#FFFFFF',
            color: '#1A1A1A',
            minHeight: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflowX: 'auto',
          }}
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-solid"
            onClick={() => {
              onInsert(tex, displayMode);
              onClose();
            }}
          >
            <Sigma size={15} strokeWidth={1.75} />
            <span>Apply Equation</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 2. Styled HTML & CSS Box Builder ---------------- */
export const StyledBoxModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onInsertHtml: (html: string) => void;
}> = ({ open, onClose, onInsertHtml }) => {
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('center');
  const [bgcolor, setBgcolor] = useState('#F5F2EB');
  const [textColor, setTextColor] = useState('#1A1916');
  const [borderColor, setBorderColor] = useState('#14532D');
  const [borderRadius, setBorderRadius] = useState('10px');
  const [padding, setPadding] = useState('16px');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState('14pt');
  const [fontStyle, setFontStyle] = useState('bold');
  const [bodyText, setBodyText] = useState('Custom styled container with border radius, background color, and typography.');

  const generatedHtml = `<div align="${align}" bgcolor="${bgcolor}" border-color="${borderColor}" border-radius="${borderRadius}" padding="${padding}">
  <font family="${fontFamily}" size="${fontSize}" style="${fontStyle}" color="${textColor}">${bodyText}</font>
</div>`;

  return (
    <ModalShell open={open} onClose={onClose} title="Styled HTML & CSS Container Builder" width={580}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <label style={fieldLabelStyle}>
            <span>Alignment</span>
            <select className="ribbon-select" value={align} onChange={(e) => setAlign(e.target.value as 'left' | 'center' | 'right')}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>Border Radius</span>
            <select className="ribbon-select" value={borderRadius} onChange={(e) => setBorderRadius(e.target.value)}>
              <option value="0px">0px (Sharp)</option>
              <option value="6px">6px (Subtle)</option>
              <option value="10px">10px (Rounded)</option>
              <option value="18px">18px (Soft)</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>Padding</span>
            <select className="ribbon-select" value={padding} onChange={(e) => setPadding(e.target.value)}>
              <option value="10px">10px</option>
              <option value="16px">16px</option>
              <option value="24px">24px</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <label style={fieldLabelStyle}>
            <span>Background (bgcolor)</span>
            <input type="color" value={bgcolor} onChange={(e) => setBgcolor(e.target.value)} style={colorInputStyle} />
          </label>
          <label style={fieldLabelStyle}>
            <span>Text Color</span>
            <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} style={colorInputStyle} />
          </label>
          <label style={fieldLabelStyle}>
            <span>Border Color</span>
            <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} style={colorInputStyle} />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <label style={fieldLabelStyle}>
            <span>&lt;font family&gt;</span>
            <select className="ribbon-select" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="JetBrains Mono">JetBrains Mono</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>&lt;font size&gt;</span>
            <select className="ribbon-select" value={fontSize} onChange={(e) => setFontSize(e.target.value)}>
              <option value="11pt">11pt</option>
              <option value="14pt">14pt</option>
              <option value="18pt">18pt</option>
              <option value="22pt">22pt</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>&lt;font style&gt;</span>
            <select className="ribbon-select" value={fontStyle} onChange={(e) => setFontStyle(e.target.value)}>
              <option value="normal">normal</option>
              <option value="bold">bold</option>
              <option value="italic">italic</option>
              <option value="bold italic">bold italic</option>
              <option value="bold underline">bold underline</option>
            </select>
          </label>
        </div>

        <label style={fieldLabelStyle}>
          <span>Container Text</span>
          <textarea
            rows={2}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            style={{
              padding: 8,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--ui-border)',
              background: 'var(--ui-surface)',
              color: 'var(--ui-text)',
              fontFamily: 'var(--font-ui)',
            }}
          />
        </label>

        {/* Live Preview */}
        <div
          style={{
            backgroundColor: bgcolor,
            color: textColor,
            border: `1.5px solid ${borderColor}`,
            borderRadius,
            padding,
            textAlign: align,
            fontFamily,
            fontSize,
            fontWeight: fontStyle.includes('bold') ? 700 : 400,
            fontStyle: fontStyle.includes('italic') ? 'italic' : 'normal',
            textDecoration: fontStyle.includes('underline') ? 'underline' : 'none',
          }}
        >
          {bodyText}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-solid"
            onClick={() => {
              onInsertHtml(generatedHtml);
              onClose();
            }}
          >
            <Check size={15} />
            <span>Insert Styled Box</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 3. Table Grid Builder Modal ---------------- */
export const TableModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onInsertTable: (rows: number, cols: number) => void;
}> = ({ open, onClose, onInsertTable }) => {
  const [hover, setHover] = useState({ r: 3, c: 3 });

  return (
    <ModalShell open={open} onClose={onClose} title="Insert Table" width={340}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>
          {hover.r} × {hover.c} Table
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 26px)',
            gap: 4,
          }}
        >
          {Array.from({ length: 64 }).map((_, idx) => {
            const r = Math.floor(idx / 8) + 1;
            const c = (idx % 8) + 1;
            const active = r <= hover.r && c <= hover.c;
            return (
              <button
                key={idx}
                type="button"
                onMouseEnter={() => setHover({ r, c })}
                onClick={() => {
                  onInsertTable(r, c);
                  onClose();
                }}
                aria-label={`${r} by ${c} table`}
                style={{
                  width: 26,
                  height: 22,
                  borderRadius: 3,
                  border: active ? '1.5px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                  background: active ? 'color-mix(in srgb, var(--ui-primary) 22%, transparent)' : 'var(--ui-surface)',
                  cursor: 'pointer',
                }}
              />
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 4. Dynamic JS Page Field Builder ---------------- */
export const JsFieldModal: React.FC<{
  open: boolean;
  initialExpr: string;
  totalPages: number;
  title: string;
  wordCount: number;
  onClose: () => void;
  onInsertExpr: (expr: string) => void;
}> = ({ open, initialExpr, totalPages, title, wordCount, onClose, onInsertExpr }) => {
  if (!open) return null;
  return (
    <JsFieldModalBody
      key={initialExpr}
      initialExpr={initialExpr}
      totalPages={totalPages}
      title={title}
      wordCount={wordCount}
      onClose={onClose}
      onInsertExpr={onInsertExpr}
    />
  );
};

const JsFieldModalBody: React.FC<{
  initialExpr: string;
  totalPages: number;
  title: string;
  wordCount: number;
  onClose: () => void;
  onInsertExpr: (expr: string) => void;
}> = ({ initialExpr, totalPages, title, wordCount, onClose, onInsertExpr }) => {
  const [expr, setExpr] = useState(initialExpr || 'page + " of " + totalPages');

  const sampleOutput = evaluatePageExpression(expr, {
    page: 1,
    currentPage: 1,
    totalPages: Math.max(1, totalPages),
    title,
    wordCount,
    date: 'Today',
    time: '12:00',
    year: 2026,
  });

  const presets = [
    { label: 'Current Page', code: 'page' },
    { label: 'Total Pages', code: 'totalPages' },
    { label: 'Page X of Y', code: '"Page " + page + " of " + totalPages' },
    { label: 'getPageNumber()', code: 'getPageNumber()' },
    { label: 'getTotalPages()', code: 'getTotalPages()' },
    { label: 'Conditional', code: 'page === 1 ? "Cover Sheet" : "Page " + page + " / " + totalPages' },
    { label: 'Roman Numeral', code: 'roman(page)' },
  ];

  return (
    <ModalShell open onClose={onClose} title="Dynamic JS Page Field & Counter" width={540}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ui-text-muted)' }}>
          Insert live JavaScript-style expressions anywhere in a page or header/footer. They evaluate dynamically per page during pagination, preview, printing, and PDF export.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              className="ui-btn"
              style={{ border: '1px solid var(--ui-border)', fontSize: 11.5 }}
              onClick={() => setExpr(p.code)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label style={fieldLabelStyle}>
          <span>Expression inside {'{{ ... }}'}</span>
          <input
            type="text"
            className="ribbon-input"
            style={{ width: '100%', height: 34, fontFamily: 'var(--font-mono)' }}
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
          />
        </label>

        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--ui-surface)',
            border: '1px solid var(--ui-border)',
            fontSize: 13,
          }}
        >
          <strong>Live Evaluation (Page 1):</strong>{' '}
          <span style={{ color: 'var(--ui-primary)', fontWeight: 600 }}>{sampleOutput}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-solid"
            onClick={() => {
              onInsertExpr(expr);
              onClose();
            }}
          >
            <Sparkles size={14} />
            <span>Insert Field</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 5. Image & SVG Insert Modal ---------------- */
export const ImageModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onInsertImage: (src: string, alt: string, align: string, width: string, caption?: string) => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({ open, onClose, onInsertImage, onInsertSvgMarkup }) => {
  const [url, setUrl] = useState('');
  const [svgCode, setSvgCode] = useState('');
  const [alt, setAlt] = useState('Document figure');
  const [caption, setCaption] = useState('');
  const [align, setAlign] = useState('center');
  const [width, setWidth] = useState('80%');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
      file.text().then((txt) => {
        setSvgCode(txt);
        setUrl('');
      }).catch(() => {});
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrl(reader.result);
        setSvgCode('');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Insert Image or SVG Vector" width={520}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={fieldLabelStyle}>
          <span>Image URL (PNG, JPG, WebP, SVG)</span>
          <input
            type="text"
            className="ribbon-input"
            placeholder="https://... or upload below"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (e.target.value) setSvgCode('');
            }}
            style={{ height: 34 }}
          />
        </label>

        <label
          className="ui-btn"
          style={{
            border: '1px dashed var(--ui-border)',
            padding: 12,
            background: 'var(--ui-surface)',
            justifyContent: 'center',
          }}
        >
          <Upload size={15} />
          <span>Upload Local Image or .svg File</span>
          <input type="file" accept="image/*,.svg" onChange={handleFile} style={{ display: 'none' }} />
        </label>

        <label style={fieldLabelStyle}>
          <span>Or Paste Raw &lt;svg&gt; Markup</span>
          <textarea
            rows={3}
            placeholder="<svg viewBox='0 0 100 100' width='120'>...</svg>"
            value={svgCode}
            onChange={(e) => {
              setSvgCode(e.target.value);
              if (e.target.value) setUrl('');
            }}
            style={{
              padding: 8,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--ui-border)',
              background: 'var(--ui-surface)',
              color: 'var(--ui-text)',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
            }}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <label style={fieldLabelStyle}>
            <span>Alt Text</span>
            <input type="text" className="ribbon-input" value={alt} onChange={(e) => setAlt(e.target.value)} />
          </label>
          <label style={fieldLabelStyle}>
            <span>Align</span>
            <select className="ribbon-select" value={align} onChange={(e) => setAlign(e.target.value)}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>Width</span>
            <select className="ribbon-select" value={width} onChange={(e) => setWidth(e.target.value)}>
              <option value="100%">100%</option>
              <option value="80%">80%</option>
              <option value="60%">60%</option>
              <option value="40%">40%</option>
            </select>
          </label>
        </div>

        <label style={fieldLabelStyle}>
          <span>Optional Figure Caption</span>
          <input
            type="text"
            className="ribbon-input"
            placeholder="Figure 1: ..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-solid"
            disabled={!url.trim() && !svgCode.trim()}
            onClick={() => {
              if (svgCode.trim()) {
                onInsertSvgMarkup(svgCode.trim(), align, caption.trim() || undefined);
              } else {
                onInsertImage(url.trim(), alt.trim() || 'image', align, width, caption.trim() || undefined);
              }
              setUrl('');
              setSvgCode('');
              setCaption('');
              onClose();
            }}
          >
            Insert Media
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 6. Header & Footer Modal ---------------- */
export const HeaderFooterModal: React.FC<{
  open: boolean;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  onClose: () => void;
  onSave: (header: HeaderFooterConfig, footer: HeaderFooterConfig) => void;
}> = ({ open, header, footer, onClose, onSave }) => {
  if (!open) return null;
  return <HeaderFooterModalBody header={header} footer={footer} onClose={onClose} onSave={onSave} />;
};

const HeaderFooterModalBody: React.FC<{
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  onClose: () => void;
  onSave: (header: HeaderFooterConfig, footer: HeaderFooterConfig) => void;
}> = ({ header, footer, onClose, onSave }) => {
  const [h, setH] = useState(header);
  const [f, setF] = useState(footer);
  const [saveAsDefault, setSaveAsDefault] = useState(false);

  return (
    <ModalShell open onClose={onClose} title="Page Header & Footer Setup" width={620}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--ui-text-muted)' }}>
          Customize left, center, and right slots using <code>{'{{page}}'}</code>, <code>{'{{totalPages}}'}</code>, <code>{'{{title}}'}</code>, <code>{'{{date}}'}</code>, or plain custom text.
        </p>

        {/* Header */}
        <div style={{ padding: 12, border: '1px solid var(--ui-border)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <label style={{ fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={h.enabled} onChange={(e) => setH({ ...h, enabled: e.target.checked })} />
              Enable Page Header
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <input
                  type="checkbox"
                  checked={h.showBorder}
                  onChange={(e) => setH({ ...h, showBorder: e.target.checked })}
                />
                Divider Line
              </label>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <input
                  type="checkbox"
                  checked={h.showOnFirstPage}
                  onChange={(e) => setH({ ...h, showOnFirstPage: e.target.checked })}
                />
                Show on Page 1
              </label>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <input className="ribbon-input" placeholder="Left header" aria-label="Left header text" value={h.left} onChange={(e) => setH({ ...h, left: e.target.value })} />
            <input className="ribbon-input" placeholder="Center header" aria-label="Center header text" value={h.center} onChange={(e) => setH({ ...h, center: e.target.value })} />
            <input className="ribbon-input" placeholder="Right header" aria-label="Right header text" value={h.right} onChange={(e) => setH({ ...h, right: e.target.value })} />
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: 12, border: '1px solid var(--ui-border)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <label style={{ fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} />
              Enable Page Footer
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <input
                  type="checkbox"
                  checked={f.showBorder}
                  onChange={(e) => setF({ ...f, showBorder: e.target.checked })}
                />
                Divider Line
              </label>
              <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <input
                  type="checkbox"
                  checked={f.showOnFirstPage}
                  onChange={(e) => setF({ ...f, showOnFirstPage: e.target.checked })}
                />
                Show on Page 1
              </label>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <input className="ribbon-input" placeholder="Left footer (e.g. blank or title)" aria-label="Left footer text" value={f.left} onChange={(e) => setF({ ...f, left: e.target.value })} />
            <input className="ribbon-input" placeholder="Center footer" aria-label="Center footer text" value={f.center} onChange={(e) => setF({ ...f, center: e.target.value })} />
            <input className="ribbon-input" placeholder="Right footer (e.g. Page {{page}} of {{totalPages}})" aria-label="Right footer text" value={f.right} onChange={(e) => setF({ ...f, right: e.target.value })} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ui-btn"
              style={{ fontSize: 11.5, border: '1px solid var(--ui-border)' }}
              onClick={() => setF({ ...f, left: '' })}
            >
              Clear Left Text
            </button>
            <button
              type="button"
              className="ui-btn"
              style={{ fontSize: 11.5, border: '1px solid var(--ui-border)' }}
              onClick={() => setF({ ...f, enabled: false })}
            >
              Disable Footer
            </button>
            <button
              type="button"
              className="ui-btn"
              style={{ fontSize: 11.5, border: '1px solid var(--ui-border)' }}
              onClick={() => setF({ ...f, enabled: true, left: '{{title}}', center: '', right: 'Page {{page}} of {{totalPages}}' })}
            >
              Use Document Title + Page #
            </button>
          </div>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12.5,
            fontWeight: 600,
            padding: '8px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--ui-surface)',
            border: '1px solid var(--ui-border)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={saveAsDefault}
            onChange={(e) => setSaveAsDefault(e.target.checked)}
          />
          <span>Save these header &amp; footer preferences as the default for all new documents</span>
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="ui-btn"
            style={{ border: '1px solid var(--ui-border)' }}
            onClick={() => {
              setH({ ...DEFAULT_HEADER });
              setF({ ...DEFAULT_FOOTER });
              saveDefaultHeaderFooter({ ...DEFAULT_HEADER }, { ...DEFAULT_FOOTER });
            }}
          >
            <RotateCcw size={13} />
            <span>Reset Built-In Defaults</span>
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ui-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-solid"
              onClick={() => {
                if (saveAsDefault) {
                  saveDefaultHeaderFooter(h, f);
                }
                onSave(h, f);
                onClose();
              }}
            >
              Save Header &amp; Footer
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 7. Design & Theme Studio Dialog ---------------- */
export const DesignThemeModal: React.FC<{
  open: boolean;
  theme: UIThemeConfig;
  pageConfig: PageConfig;
  onChangeTheme: (next: UIThemeConfig) => void;
  onChangePageConfig: (patch: Partial<PageConfig>) => void;
  onClose: () => void;
}> = ({ open, theme, pageConfig, onChangeTheme, onChangePageConfig, onClose }) => {
  const update = (patch: Partial<UIThemeConfig>) => {
    onChangeTheme({ ...theme, id: 'custom', name: 'Custom Theme', ...patch });
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Design & Theme Studio" width={720}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Curated Palettes */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)', marginBottom: 8 }}>
            Curated Studio Palettes
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
            {THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ui-btn ${theme.id === p.id ? 'active' : ''}`}
                style={{
                  justifyContent: 'space-between',
                  border: theme.id === p.id ? '1.5px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                  padding: '9px 11px',
                  background: 'var(--ui-surface)',
                }}
                onClick={() => onChangeTheme(p)}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                <span style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: p.ribbonBg, border: '1px solid rgba(0,0,0,0.2)' }} />
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: p.secondary, border: '1px solid rgba(0,0,0,0.2)' }} />
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: p.deskBg, border: '1px solid rgba(0,0,0,0.2)' }} />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom UI Colors */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)', marginBottom: 8 }}>
            Custom UI Colors
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
            <ColorField label="Ribbon Header" value={theme.ribbonBg} onChange={(v) => update({ ribbonBg: v })} />
            <ColorField label="Ribbon Text" value={theme.ribbonText} onChange={(v) => update({ ribbonText: v })} />
            <ColorField label="Primary Accent" value={theme.primary} onChange={(v) => update({ primary: v })} />
            <ColorField label="Secondary Accent" value={theme.secondary} onChange={(v) => update({ secondary: v })} />
            <ColorField label="Ribbon Bar Surface" value={theme.ribbonSurface} onChange={(v) => update({ ribbonSurface: v })} />
            <ColorField label="Workspace Desk" value={theme.deskBg} onChange={(v) => update({ deskBg: v })} />
            <ColorField label="Panel Surface" value={theme.surfaceBg} onChange={(v) => update({ surfaceBg: v })} />
            <ColorField label="Card Surface" value={theme.surfaceElevated} onChange={(v) => update({ surfaceElevated: v })} />
            <ColorField label="UI Text" value={theme.textColor} onChange={(v) => update({ textColor: v })} />
            <ColorField label="Borders" value={theme.borderColor} onChange={(v) => update({ borderColor: v })} />
          </div>
        </div>

        {/* UI Geometry & Document Typography */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <label style={fieldLabelStyle}>
            <span>Surface Mode</span>
            <select
              className="ribbon-select"
              value={theme.mode}
              onChange={(e) => update({ mode: e.target.value as 'light' | 'dark' })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>Corner Radius</span>
            <select
              className="ribbon-select"
              value={theme.radiusStyle}
              onChange={(e) => update({ radiusStyle: e.target.value as RadiusStyle })}
            >
              <option value="crisp">Crisp (2–4px)</option>
              <option value="squircle">Squircle (5–13px)</option>
              <option value="pill">Pill (8–18px)</option>
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>UI Display Font</span>
            <select
              className="ribbon-select"
              value={theme.displayFont}
              onChange={(e) => update({ displayFont: e.target.value })}
            >
              <option value="'Fraunces', Georgia, serif">Fraunces (Editorial)</option>
              <option value="'Newsreader', Georgia, serif">Newsreader (Classic)</option>
              <option value="'Space Grotesk', system-ui, sans-serif">Space Grotesk (Geometric)</option>
            </select>
          </label>
        </div>

        <div style={{ paddingTop: 12, borderTop: '1px solid var(--ui-border)' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)', marginBottom: 8 }}>
            Document Appearance &amp; Defaults
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr 0.8fr', gap: 12 }}>
            <label style={fieldLabelStyle}>
              <span>Base Document Font</span>
              <FontPickerDropdown
                value={pageConfig.defaultFontFamily}
                onChange={(fontVal) => onChangePageConfig({ defaultFontFamily: fontVal })}
              />
            </label>
            <label style={fieldLabelStyle}>
              <span>Base Font Size</span>
              <select
                className="ribbon-select"
                value={String(pageConfig.defaultFontSizePt)}
                onChange={(e) => onChangePageConfig({ defaultFontSizePt: Number(e.target.value) })}
              >
                {[9, 10, 10.5, 11, 12, 13, 14].map((pt) => (
                  <option key={pt} value={pt}>
                    {pt} pt
                  </option>
                ))}
              </select>
            </label>
            <ColorField
              label="Page Paper Color"
              value={pageConfig.pageBgColor}
              onChange={(v) => onChangePageConfig({ pageBgColor: v })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 }}>
          <button
            type="button"
            className="ui-btn"
            style={{ border: '1px solid var(--ui-border)' }}
            onClick={() => onChangeTheme(THEME_PRESETS[0])}
          >
            <RotateCcw size={14} />
            <span>Reset Default Theme</span>
          </button>
          <button type="button" className="ui-btn ui-btn-solid" onClick={onClose}>
            <Check size={15} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 8. Print Preview & PDF Studio Modal ---------------- */
export const PdfStudioModal: React.FC<{
  open: boolean;
  onClose: () => void;
  pages: PaginatedPage[];
  pageConfig: PageConfig;
  header: HeaderFooterConfig;
  footer: HeaderFooterConfig;
  onChangePageConfig: (patch: Partial<PageConfig>) => void;
  onDownloadPdf: () => Promise<void>;
  onPrint: (opts?: DesktopPrintOptions) => void;
  onOpenPdfPreview?: () => Promise<void>;
  onBackToEdit: () => void;
  exportingProgress: string | null;
}> = ({
  open,
  onClose,
  pages,
  pageConfig,
  header,
  footer,
  onChangePageConfig,
  onDownloadPdf,
  onPrint,
  onOpenPdfPreview,
  onBackToEdit,
  exportingProgress,
}) => {
  const [previewZoom, setPreviewZoom] = useState(() => {
    if (isAndroidNative() && typeof window !== 'undefined' && window.innerWidth <= 768) {
      return Number(Math.max(0.4, Math.min(0.75, (window.innerWidth - 28) / 794)).toFixed(2));
    }
    return 0.75;
  });
  const [spreadMode, setSpreadMode] = useState<'single' | 'two-up'>('single');
  const [currentPage, setCurrentPage] = useState(1);
  const [printers, setPrinters] = useState<DesktopPrinterInfo[]>([]);
  const [selectedPrinter, setSelectedPrinter] = useState('');
  const [copies, setCopies] = useState(1);
  const [colorMode, setColorMode] = useState<'color' | 'mono'>('color');
  const [rangeMode, setRangeMode] = useState<'all' | 'custom'>('all');
  const [customRange, setCustomRange] = useState('1-' + Math.max(1, pages.length));

  useEffect(() => {
    if (!open || !window.markDesktop?.getPrinters) return;
    window.markDesktop
      .getPrinters()
      .then((list) => {
        if (!Array.isArray(list)) return;
        setPrinters(list);
        const def = list.find((p) => p.isDefault) || list[0];
        if (def && !selectedPrinter) {
          setSelectedPrinter(def.name);
        }
      })
      .catch(() => {});
  }, [open, selectedPrinter]);

  if (!open) return null;

  const clampedPage = Math.min(currentPage, Math.max(1, pages.length));
  const isElectron = Boolean(window.markDesktop?.isElectron);

  const buildDesktopPrintOptions = (silent: boolean): DesktopPrintOptions => {
    const parsedRanges =
      rangeMode === 'custom' ? parsePageRangesZeroIndexed(customRange, pages.length) : [];
    return {
      silent,
      deviceName: selectedPrinter || undefined,
      copies: Math.max(1, Math.min(99, copies)),
      color: colorMode === 'color',
      landscape: pageConfig.orientation === 'landscape',
      pageRanges: parsedRanges.length > 0 ? parsedRanges : undefined,
    };
  };

  return (
    <div
      className="no-print mark-print-preview"
      role="dialog"
      aria-modal="true"
      aria-label="Print Preview"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 75,
        background: 'var(--ui-desk-bg)',
        display: 'flex',
        flexDirection: 'column',
      }}
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const step = e.deltaY < 0 ? 0.05 : -0.05;
          setPreviewZoom((z) => Math.max(0.4, Math.min(1.5, Number((z + step).toFixed(2)))));
        }
      }}
    >
      {/* Top Studio Header Bar */}
      <div
        className="mark-print-preview-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--ui-ribbon-bg)',
          color: 'var(--ui-ribbon-text)',
          borderBottom: '1px solid rgba(255,255,255,0.16)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600 }}>
            Print Preview
          </span>
          <span style={{ fontSize: 12, opacity: 0.85 }}>
            {pages.length} {pages.length === 1 ? 'Sheet' : 'Sheets'} · {pageConfig.size} ({pageConfig.orientation})
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="qat-btn"
            onClick={() => {
              onClose();
              onBackToEdit();
            }}
          >
            <Edit3 size={15} strokeWidth={1.75} />
            <span>Back to Editor</span>
          </button>

          <button
            type="button"
            className="ui-btn ui-btn-accent"
            onClick={() => onPrint(buildDesktopPrintOptions(isElectron))}
            title={
              isElectron
                ? 'Print directly to the selected printer using these settings'
                : 'Open browser Print Preview'
            }
          >
            <Printer size={15} strokeWidth={1.75} />
            <span>{isElectron ? 'Print Now' : 'Print Document...'}</span>
          </button>

          {isElectron && onOpenPdfPreview && (
            <button
              type="button"
              className="qat-btn"
              onClick={() => void onOpenPdfPreview()}
              title="Open rendered PDF in external viewer (supports browser print preview)"
            >
              <ExternalLink size={14} strokeWidth={1.75} />
              <span>PDF Viewer</span>
            </button>
          )}

          <button
            type="button"
            className="ui-btn ui-btn-solid"
            disabled={Boolean(exportingProgress)}
            onClick={onDownloadPdf}
          >
            <FileDown size={15} strokeWidth={1.75} />
            <span>{exportingProgress ? exportingProgress : 'Download .pdf'}</span>
          </button>

          {!isElectron && (
            <button type="button" className="qat-btn" onClick={onClose} aria-label="Close Print Preview">
              <X size={17} />
            </button>
          )}
        </div>
      </div>

      {/* Main Preview Body: Left Print Settings + Right Multi-Page Sheets */}
      <div className="mark-print-preview-body" style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <aside
          className="mark-print-preview-aside"
          style={{
            width: 276,
            flexShrink: 0,
            background: 'var(--ui-surface)',
            borderRight: '1px solid var(--ui-border)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            overflowY: 'auto',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)' }}>
            Printer &amp; Print Options
          </div>

          {printers.length > 0 && (
            <label style={fieldLabelStyle}>
              <span>Printer</span>
              <select
                className="ribbon-select"
                value={selectedPrinter}
                onChange={(e) => setSelectedPrinter(e.target.value)}
              >
                {printers.map((pr) => (
                  <option key={pr.name} value={pr.name}>
                    {pr.displayName}{pr.isDefault ? ' (Default)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={fieldLabelStyle}>
              <span>Copies</span>
              <input
                type="number"
                min={1}
                max={99}
                className="ribbon-input"
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Math.min(99, parseInt(e.target.value || '1', 10) || 1)))}
              />
            </label>
            <label style={fieldLabelStyle}>
              <span>Color Mode</span>
              <select
                className="ribbon-select"
                value={colorMode}
                onChange={(e) => setColorMode(e.target.value as 'color' | 'mono')}
              >
                <option value="color">Color</option>
                <option value="mono">Grayscale</option>
              </select>
            </label>
          </div>

          <label style={fieldLabelStyle}>
            <span>Pages to Print</span>
            <select
              className="ribbon-select"
              value={rangeMode}
              onChange={(e) => setRangeMode(e.target.value as 'all' | 'custom')}
            >
              <option value="all">All Pages (1–{pages.length})</option>
              <option value="custom">Custom Page Range</option>
            </select>
          </label>

          {rangeMode === 'custom' && (
            <input
              type="text"
              className="ribbon-input"
              placeholder="e.g. 1-3, 5"
              aria-label="Custom page range"
              value={customRange}
              onChange={(e) => setCustomRange(e.target.value)}
            />
          )}

          {isElectron && (
            <>
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)', justifyContent: 'center', fontSize: 11.5 }}
                onClick={() => onPrint(buildDesktopPrintOptions(false))}
                title="Open native Windows print dialog"
              >
                OS Print Dialog...
              </button>
              <div style={{ fontSize: 11, color: 'var(--ui-text-muted)', lineHeight: 1.4 }}>
                Windows 11&apos;s built-in dialog does not display live previews for Electron apps. Preview sheets here with <strong>Print Now</strong>, or use <strong>PDF Viewer</strong>.
              </div>
            </>
          )}

          <div style={{ height: 1, background: 'var(--ui-border)' }} />

          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)' }}>
            Preview Layout
          </div>

          {/* View Spread Toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className={`ui-btn ${spreadMode === 'single' ? 'active' : ''}`}
              style={{ border: '1px solid var(--ui-border)' }}
              onClick={() => {
                setSpreadMode('single');
                setPreviewZoom(0.75);
              }}
            >
              1 Page View
            </button>
            <button
              type="button"
              className={`ui-btn ${spreadMode === 'two-up' ? 'active' : ''}`}
              style={{ border: '1px solid var(--ui-border)' }}
              onClick={() => {
                setSpreadMode('two-up');
                setPreviewZoom(0.55);
              }}
            >
              2-Up Spread
            </button>
          </div>

          {/* Preview Zoom */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              <span>Preview Zoom</span>
              <span>{Math.round(previewZoom * 100)}%</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {[0.5, 0.75, 0.9, 1].map((z) => (
                <button
                  key={z}
                  type="button"
                  className={`ui-btn ${Math.abs(previewZoom - z) < 0.02 ? 'ui-btn-solid' : ''}`}
                  style={{ fontSize: 11, border: '1px solid var(--ui-border)', padding: '4px 2px' }}
                  onClick={() => setPreviewZoom(z)}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div style={{ height: 1, background: 'var(--ui-border)' }} />

          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)' }}>
            Page Setup
          </div>

          <label style={fieldLabelStyle}>
            <span>Paper Size</span>
            <select
              className="ribbon-select"
              value={pageConfig.size}
              onChange={(e) => onChangePageConfig({ size: e.target.value as PageConfig['size'] })}
            >
              <option value="A4">A4 (210 x 297 mm)</option>
              <option value="Letter">US Letter (8.5 x 11 in)</option>
              <option value="Legal">US Legal (8.5 x 14 in)</option>
              <option value="A5">A5 (148 x 210 mm)</option>
            </select>
          </label>

          <label style={fieldLabelStyle}>
            <span>Orientation</span>
            <select
              className="ribbon-select"
              value={pageConfig.orientation}
              onChange={(e) => onChangePageConfig({ orientation: e.target.value as 'portrait' | 'landscape' })}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>

          <label style={fieldLabelStyle}>
            <span>Margins</span>
            <select
              className="ribbon-select"
              value={pageConfig.marginPreset}
              onChange={(e) => {
                const preset = e.target.value as PageConfig['marginPreset'];
                const map = {
                  normal: { top: 22, right: 22, bottom: 22, left: 22 },
                  narrow: { top: 12, right: 12, bottom: 12, left: 12 },
                  wide: { top: 25, right: 32, bottom: 25, left: 32 },
                };
                if (preset === 'normal' || preset === 'narrow' || preset === 'wide') {
                  onChangePageConfig({ marginPreset: preset, margins: map[preset] });
                }
              }}
            >
              <option value="normal">Normal (22 mm)</option>
              <option value="narrow">Narrow (12 mm)</option>
              <option value="wide">Wide (25 / 32 mm)</option>
            </select>
          </label>

          <div
            style={{
              marginTop: 'auto',
              padding: 10,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--ui-surface-elevated)',
              border: '1px solid var(--ui-border)',
              fontSize: 11.5,
              color: 'var(--ui-text-muted)',
              lineHeight: 1.45,
            }}
          >
            Preview every paginated sheet before printing. Use the bottom bar to jump pages or <kbd>Ctrl</kbd>+Scroll to zoom.
          </div>
        </aside>

        <PaginatedViewer
          pages={pages}
          pageConfig={pageConfig}
          header={header}
          footer={footer}
          zoom={previewZoom}
          onZoomChange={setPreviewZoom}
          activePage={clampedPage}
          onPageSelect={setCurrentPage}
          spreadMode={spreadMode}
          pageIdPrefix="studio-page-"
        />
      </div>
    </div>
  );
};

/* ---------------- 9. MS Word-style Stock Images, Clipart & Illustrations Dialog ---------------- */
interface WikimediaPhoto {
  pageid: number;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  description: string;
}

export const StockMediaModal: React.FC<{
  open: boolean;
  defaultAccent: string;
  defaultSecondary: string;
  onClose: () => void;
  onInsertImage: (src: string, alt: string, align: string, width: string, caption?: string) => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({ open, defaultAccent, defaultSecondary, onClose, onInsertImage, onInsertSvgMarkup }) => {
  if (!open) return null;
  return (
    <StockMediaModalBody
      defaultAccent={defaultAccent}
      defaultSecondary={defaultSecondary}
      onClose={onClose}
      onInsertImage={onInsertImage}
      onInsertSvgMarkup={onInsertSvgMarkup}
    />
  );
};

const fetchWikimediaPhotos = async (q: string): Promise<WikimediaPhoto[]> => {
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    `${q} filetype:bitmap`
  )}&gsrlimit=12&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&format=json&origin=*`;
  const resp = await fetch(endpoint);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  const pagesObj = data?.query?.pages || {};
  return Object.values(pagesObj)
    .map((p: unknown) => {
      const item = p as {
        pageid: number;
        title: string;
        imageinfo?: Array<{
          thumburl?: string;
          url?: string;
          mime?: string;
          extmetadata?: { ImageDescription?: { value?: string } };
        }>;
      };
      const info = item.imageinfo?.[0];
      if (!info || !info.thumburl) return null;
      if (info.mime && !info.mime.startsWith('image/')) return null;
      const rawDesc = info.extmetadata?.ImageDescription?.value || item.title.replace(/^File:/, '');
      const cleanDesc = rawDesc.replace(/<[^>]+>/g, '').slice(0, 90);
      return {
        pageid: item.pageid,
        title: item.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
        thumbUrl: info.thumburl,
        fullUrl: info.url || info.thumburl,
        description: cleanDesc || 'Stock photo',
      };
    })
    .filter((x): x is WikimediaPhoto => x !== null);
};

const StockMediaModalBody: React.FC<{
  defaultAccent: string;
  defaultSecondary: string;
  onClose: () => void;
  onInsertImage: (src: string, alt: string, align: string, width: string, caption?: string) => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({ defaultAccent, defaultSecondary, onClose, onInsertImage, onInsertSvgMarkup }) => {
  const [tab, setTab] = useState<'stock' | 'illustrations' | 'clipart'>('stock');
  const [query, setQuery] = useState('modern architecture');
  const [photos, setPhotos] = useState<WikimediaPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [align, setAlign] = useState('center');
  const [width, setWidth] = useState('75%');
  const [accent, setAccent] = useState(defaultAccent);
  const [secondary, setSecondary] = useState(defaultSecondary);
  const [vectorFilter, setVectorFilter] = useState('');

  const searchOnlinePhotos = async (searchTerm: string) => {
    const q = searchTerm.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const parsed = await fetchWikimediaPhotos(q);
      setPhotos(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch online stock photos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchWikimediaPhotos('modern architecture')
      .then((parsed) => {
        if (!cancelled) {
          setPhotos(parsed);
          setErrorMsg(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch online stock photos.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = ['Architecture', 'Nature', 'Workspace', 'Laboratory', 'Ocean', 'Minimalist'];

  const filteredVectors = VECTOR_ASSETS.filter((v) => {
    const catMatch = tab === 'illustrations' ? v.category === 'illustration' : v.category === 'clipart';
    if (!catMatch) return false;
    if (!vectorFilter.trim()) return true;
    const f = vectorFilter.toLowerCase();
    return v.title.toLowerCase().includes(f) || v.tags.some((t) => t.includes(f));
  });

  return (
    <ModalShell open onClose={onClose} title="Stock Images, Vector Illustrations & Clipart" width={820}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Top Mode Tabs + Placement Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'inline-flex', gap: 4, background: 'var(--ui-surface)', padding: 3, borderRadius: 'var(--radius-md)', border: '1px solid var(--ui-border)' }}>
            <button
              type="button"
              className={`ui-btn ${tab === 'stock' ? 'active' : ''}`}
              onClick={() => setTab('stock')}
            >
              <Globe size={14} strokeWidth={1.75} />
              <span>Online Stock Photos</span>
            </button>
            <button
              type="button"
              className={`ui-btn ${tab === 'illustrations' ? 'active' : ''}`}
              onClick={() => setTab('illustrations')}
            >
              <Shapes size={14} strokeWidth={1.75} />
              <span>Vector Illustrations</span>
            </button>
            <button
              type="button"
              className={`ui-btn ${tab === 'clipart' ? 'active' : ''}`}
              onClick={() => setTab('clipart')}
            >
              <Sticker size={14} strokeWidth={1.75} />
              <span>Clipart &amp; Badges</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: 'var(--ui-text-muted)', fontWeight: 600 }}>Align:</span>
            <select className="ribbon-select" value={align} onChange={(e) => setAlign(e.target.value)}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
            {tab === 'stock' && (
              <>
                <span style={{ fontSize: 11.5, color: 'var(--ui-text-muted)', fontWeight: 600 }}>Width:</span>
                <select className="ribbon-select" value={width} onChange={(e) => setWidth(e.target.value)}>
                  <option value="100%">100%</option>
                  <option value="75%">75%</option>
                  <option value="50%">50%</option>
                </select>
              </>
            )}
          </div>
        </div>

        {/* Online Stock Photos Tab */}
        {tab === 'stock' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void searchOnlinePhotos(query);
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: 'var(--ui-text-muted)' }} />
                <input
                  type="text"
                  className="ribbon-input"
                  style={{ width: '100%', height: 32, paddingLeft: 30 }}
                  placeholder="Search online stock photography (Wikimedia Commons)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button type="submit" className="ui-btn ui-btn-solid" style={{ height: 32 }}>
                Search Photos
              </button>
            </form>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="ui-btn"
                  style={{ fontSize: 11.5, border: '1px solid var(--ui-border)', background: 'var(--ui-surface)' }}
                  onClick={() => {
                    setQuery(cat);
                    void searchOnlinePhotos(cat);
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {loading ? (
              <div style={{ padding: 36, textAlign: 'center', color: 'var(--ui-text-muted)' }}>
                Searching online stock images...
              </div>
            ) : errorMsg ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--ui-text-muted)', background: 'var(--ui-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--ui-border)' }}>
                Could not load online stock photos ({errorMsg}). Switch to <strong>Vector Illustrations</strong> or <strong>Clipart &amp; Badges</strong> for offline-ready vector graphics.
              </div>
            ) : photos.length === 0 ? (
              <div style={{ padding: 28, textAlign: 'center', color: 'var(--ui-text-muted)' }}>
                No matching stock photos found. Try another keyword.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
                {photos.map((p) => (
                  <button
                    key={p.pageid}
                    type="button"
                    onClick={() => {
                      onInsertImage(p.fullUrl, p.title, align, width, p.title);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      padding: 6,
                      gap: 6,
                      background: 'var(--ui-surface)',
                      border: '1px solid var(--ui-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'var(--ui-text)',
                    }}
                  >
                    <img
                      src={p.thumbUrl}
                      alt={p.title}
                      style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                    />
                    <span style={{ fontSize: 11.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                      {p.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Vector Illustrations & Clipart Tabs */}
        {(tab === 'illustrations' || tab === 'clipart') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <input
                type="text"
                className="ribbon-input"
                placeholder={`Filter ${tab}...`}
                value={vectorFilter}
                onChange={(e) => setVectorFilter(e.target.value)}
                style={{ width: 220, height: 30 }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                  <span>Primary</span>
                  <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} style={colorInputStyle} />
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                  <span>Accent</span>
                  <input type="color" value={secondary} onChange={(e) => setSecondary(e.target.value)} style={colorInputStyle} />
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
              {filteredVectors.map((asset) => {
                const svg = asset.renderSvg(accent, secondary);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onInsertSvgMarkup(svg, align, tab === 'illustrations' ? asset.title : undefined);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 12,
                      gap: 8,
                      background: '#FFFFFF',
                      color: '#1A1A1A',
                      border: '1px solid var(--ui-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      className="stock-svg-preview"
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                    <span style={{ fontSize: 11.5, fontWeight: 600, textAlign: 'center' }}>{asset.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

/* ---------------- 10. About Dialog (BladeWorks Publisher) ---------------- */
export const AboutModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenDocs?: () => void;
  onOpenSettings?: () => void;
}> = ({ open, onClose, onOpenDocs, onOpenSettings }) => (
  <ModalShell open={open} onClose={onClose} title="About Mark" width={420}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12, padding: '8px 6px' }}>
      <svg width="52" height="52" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="3" y="2" width="22" height="28" rx="4" fill="var(--ui-primary)" />
        <path d="M9 10h10M9 15h10M9 20h6" stroke="var(--ui-primary-text)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="23.5" cy="23.5" r="6" fill="var(--ui-secondary)" />
        <path d="M21 23.5l1.6 1.6 3.1-3.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700 }}>Mark</div>
        <div style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', marginTop: 2 }}>
          Version 1.0.0 · Rich Word, Markdown &amp; LaTeX Studio
        </div>
      </div>

      <div
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--ui-surface)',
          border: '1px solid var(--ui-border)',
          fontSize: 13,
        }}
      >
        <div>
          <strong>Publisher:</strong> BladeWorks
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ui-text-muted)', marginTop: 4 }}>
          Copyright &copy; 2026 BladeWorks. Built for paginated Markdown, HTML/CSS, KaTeX math, and PDF publishing.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        {onOpenSettings && (
          <button
            type="button"
            className="ui-btn"
            style={{ border: '1px solid var(--ui-border)' }}
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
          >
            <Settings size={14} strokeWidth={1.75} />
            <span>Settings &amp; Updates</span>
          </button>
        )}
        {onOpenDocs && (
          <button
            type="button"
            className="ui-btn"
            style={{ border: '1px solid var(--ui-border)' }}
            onClick={() => {
              onClose();
              onOpenDocs();
            }}
          >
            <BookOpen size={14} strokeWidth={1.75} />
            <span>Documentation</span>
          </button>
        )}
        <button type="button" className="ui-btn ui-btn-solid" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  </ModalShell>
);

/* ---------------- 11. Customize Quick Access Toolbar & Ribbon Modal ---------------- */
const ALL_QAT_OPTIONS: { id: QatItemId; label: string }[] = [
  { id: 'outline', label: 'Toggle Outline & Pages' },
  { id: 'undo', label: 'Undo' },
  { id: 'redo', label: 'Redo' },
  { id: 'newDoc', label: 'New Blank Document' },
  { id: 'saveMd', label: 'Export Markdown (.md)' },
  { id: 'pageBreak', label: 'Insert Page Break' },
  { id: 'print', label: 'Print Document' },
  { id: 'pdf', label: 'Print Preview' },
];

const ALL_TAB_OPTIONS: { id: Exclude<RibbonTab, 'file'>; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'layout', label: 'Layout' },
  { id: 'view', label: 'View' },
];

export const CustomizeToolbarModal: React.FC<{
  open: boolean;
  prefs: ToolbarPreferences;
  onChange: (next: ToolbarPreferences) => void;
  onClose: () => void;
}> = ({ open, prefs, onChange, onClose }) => {
  const toggleQat = (id: QatItemId) => {
    const exists = prefs.qatItems.includes(id);
    const nextItems = exists
      ? prefs.qatItems.filter((x) => x !== id)
      : [...prefs.qatItems, id];
    onChange({ ...prefs, qatItems: nextItems });
  };

  const toggleTab = (id: Exclude<RibbonTab, 'file'>) => {
    const exists = prefs.visibleTabs.includes(id);
    if (exists && prefs.visibleTabs.length <= 1) return; // keep at least 1 tab visible
    const nextTabs = exists
      ? prefs.visibleTabs.filter((x) => x !== id)
      : ALL_TAB_OPTIONS.map((t) => t.id).filter((t) => t === id || prefs.visibleTabs.includes(t));
    onChange({ ...prefs, visibleTabs: nextTabs });
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Customize Quick Access Toolbar & Ribbon" width={540}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)', marginBottom: 8 }}>
            Quick Access Toolbar Commands
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {ALL_QAT_OPTIONS.map((opt) => {
              const checked = prefs.qatItems.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: checked ? '1px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                    background: 'var(--ui-surface)',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    fontWeight: 500,
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleQat(opt.id)} />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ui-text-muted)', marginBottom: 8 }}>
            Visible Ribbon Tabs
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {ALL_TAB_OPTIONS.map((tab) => {
              const checked = prefs.visibleTabs.includes(tab.id);
              return (
                <label
                  key={tab.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: checked ? '1px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                    background: 'var(--ui-surface)',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    fontWeight: 500,
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleTab(tab.id)} />
                  <span>{tab.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
          <button
            type="button"
            className="ui-btn"
            style={{ border: '1px solid var(--ui-border)' }}
            onClick={() => onChange(DEFAULT_TOOLBAR_PREFS)}
          >
            <RotateCcw size={14} />
            <span>Reset Defaults</span>
          </button>
          <button type="button" className="ui-btn ui-btn-solid" onClick={onClose}>
            <Check size={15} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ---------------- 12. English Spellcheck & System Locale Modal ---------------- */
const ENGLISH_LOCALE_OPTIONS: { value: SpellcheckLocaleMode; label: string }[] = [
  { value: 'auto', label: 'Auto (Follow System Locale)' },
  { value: 'en-US', label: 'English (United States · en-US)' },
  { value: 'en-GB', label: 'English (United Kingdom · en-GB)' },
  { value: 'en-AU', label: 'English (Australia · en-AU)' },
  { value: 'en-CA', label: 'English (Canada · en-CA)' },
  { value: 'en-IN', label: 'English (India · en-IN)' },
];

export const SpellcheckModal: React.FC<{
  open: boolean;
  prefs: SpellcheckPreferences;
  systemLocale: string;
  resolvedLocale: string;
  onChange: (next: SpellcheckPreferences) => void;
  onClose: () => void;
}> = ({ open, prefs, systemLocale, resolvedLocale, onChange, onClose }) => (
  <ModalShell open={open} onClose={onClose} title="English Spell Checking & Locale" width={480}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 12px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--ui-border)',
          background: 'var(--ui-surface)',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: 13,
        }}
      >
        <span>Enable English Spell Checking</span>
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => onChange({ ...prefs, enabled: e.target.checked })}
        />
      </label>

      <label style={fieldLabelStyle}>
        <span>English Dictionary / Locale</span>
        <select
          className="ribbon-select"
          value={prefs.localeMode}
          onChange={(e) =>
            onChange({ ...prefs, localeMode: e.target.value as SpellcheckLocaleMode })
          }
        >
          {ENGLISH_LOCALE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <div
        style={{
          padding: 12,
          borderRadius: 'var(--radius-sm)',
          background: 'var(--ui-surface)',
          border: '1px solid var(--ui-border)',
          fontSize: 12.5,
          color: 'var(--ui-text-muted)',
        }}
      >
        <div>
          <strong>Detected System Locale:</strong> {systemLocale}
        </div>
        <div style={{ marginTop: 4 }}>
          <strong>Active English Dictionary:</strong>{' '}
          <span style={{ color: 'var(--ui-primary)', fontWeight: 600 }}>{resolvedLocale}</span>
        </div>
        <div style={{ marginTop: 6, fontSize: 11.5 }}>
          Right-click misspelled words in the editor to view spelling suggestions or add words to your dictionary. Code blocks and LaTeX math remain excluded from spellcheck.
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="ui-btn ui-btn-solid" onClick={onClose}>
          <Check size={15} />
          <span>Done</span>
        </button>
      </div>
    </div>
  </ModalShell>
);

const ColorField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <label style={fieldLabelStyle}>
    <span>{label}</span>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} style={colorInputStyle} />
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ui-text-muted)' }}>
        {value.toUpperCase()}
      </span>
    </div>
  </label>
);

const fieldLabelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 12,
  fontWeight: 600,
};

const colorInputStyle: React.CSSProperties = {
  width: 34,
  height: 28,
  border: '1px solid var(--ui-border)',
  borderRadius: 4,
  padding: 1,
  background: 'transparent',
  cursor: 'pointer',
};
