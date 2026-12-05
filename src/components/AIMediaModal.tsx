import React, { useEffect, useState } from 'react';
import {
  Search,
  Sparkles,
  Image as ImageIcon,
  Network,
  RefreshCw,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { ModalShell } from './Modals';

interface WikimediaResult {
  pageid: number;
  title: string;
  thumbUrl: string;
  fullUrl: string;
}

const STOP_WORDS = new Set([
  'the', 'is', 'a', 'an', 'of', 'in', 'to', 'for', 'with', 'and', 'or', 'on', 'at', 'by', 'from',
  'that', 'this', 'are', 'was', 'were', 'be', 'as', 'it', 'its', 'into', 'which', 'about', 'can',
]);

function extractSearchKeywords(contextText: string): string {
  const cleaned = contextText
    .replace(/[#*_`~$<>()[\]{}|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned
    .split(' ')
    .map((w) => w.replace(/[^a-zA-Z0-9-]/g, ''))
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
  return words.slice(0, 6).join(' ') || 'scientific diagram illustration';
}

type DiagramLayout = 'auto' | 'flow' | 'cards' | 'hub' | 'cycle';

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function parsePromptNodes(prompt: string): string[] {
  const clean = prompt.trim();
  if (!clean) return ['Input Concept', 'Core Mechanism', 'Key Outcome'];

  if (/->|=>|→/.test(clean)) {
    return clean
      .split(/->|=>|→/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);
  }
  if (/\bvs\.?\b|\bcompare\b/i.test(clean)) {
    const parts = clean
      .replace(/^compare\s+/i, '')
      .split(/\bvs\.?\b|,|\band\b/i)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) return parts.slice(0, 5);
  }
  const byLines = clean
    .split(/\n|;|,/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
  if (byLines.length >= 2) return byLines.slice(0, 6);

  const words = clean.split(/\s+/);
  if (words.length <= 4) return [clean, 'Analysis', 'Summary'];
  const chunkSize = Math.ceil(words.length / 3);
  return [
    words.slice(0, chunkSize).join(' '),
    words.slice(chunkSize, chunkSize * 2).join(' '),
    words.slice(chunkSize * 2).join(' '),
  ].filter(Boolean);
}

function synthesizePromptVectorSvg(
  prompt: string,
  layout: DiagramLayout,
  accent: string,
  secondary: string
): string {
  const items = parsePromptNodes(prompt);
  const resolvedLayout: Exclude<DiagramLayout, 'auto'> =
    layout !== 'auto'
      ? layout
      : /cycle|loop|circular/i.test(prompt)
        ? 'cycle'
        : /\bvs\b|compare|categories|types/i.test(prompt)
          ? 'cards'
          : /center|hub|architecture|overview/i.test(prompt) && items.length >= 4
            ? 'hub'
            : 'flow';

  const titleLine = prompt.trim().slice(0, 64) + (prompt.trim().length > 64 ? '...' : '');

  if (resolvedLayout === 'flow') {
    const count = Math.max(2, items.length);
    const boxW = Math.min(155, Math.floor((580 - (count - 1) * 32) / count));
    const totalW = count * boxW + (count - 1) * 32 + 40;
    const h = 165;
    const nodes = items
      .map((item, i) => {
        const x = 20 + i * (boxW + 32);
        const y = 62;
        const fill = i === 0 ? '#ECFDF5' : i === count - 1 ? '#FEF3C7' : '#F5F2EB';
        const stroke = i === count - 1 ? secondary : accent;
        const label = esc(item.length > 22 ? `${item.slice(0, 20)}...` : item);
        const arrow =
          i < count - 1
            ? `<line x1="${x + boxW}" y1="${y + 30}" x2="${x + boxW + 26}" y2="${y + 30}" stroke="${accent}" stroke-width="2" marker-end="url(#ai-arr)" />`
            : '';
        return `<rect x="${x}" y="${y}" width="${boxW}" height="60" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="2" /><text x="${x + boxW / 2}" y="${y + 34}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#1A1A1A">${label}</text>${arrow}`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h}" width="${Math.min(580, totalW)}" height="${Math.round((Math.min(580, totalW) * h) / totalW)}"><defs><marker id="ai-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="${accent}" /></marker></defs><rect width="${totalW}" height="${h}" rx="12" fill="#FFFFFF" stroke="#E5E7EB" /><text x="${totalW / 2}" y="28" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="${accent}">${esc(titleLine || 'Process Diagram')}</text>${nodes}</svg>`;
  }

  if (resolvedLayout === 'cards') {
    const count = Math.max(2, Math.min(4, items.length));
    const cardW = Math.floor((540 - (count - 1) * 14) / count);
    const totalW = 580;
    const h = 185;
    const cards = items
      .slice(0, count)
      .map((item, i) => {
        const x = 20 + i * (cardW + 14);
        const hdrFill = i % 2 === 0 ? accent : secondary;
        const label = esc(item.length > 26 ? `${item.slice(0, 24)}...` : item);
        return `<rect x="${x}" y="48" width="${cardW}" height="118" rx="10" fill="#FAF8F3" stroke="#D1D5DB" stroke-width="1.5" /><rect x="${x}" y="48" width="${cardW}" height="32" rx="10" fill="${hdrFill}" /><text x="${x + cardW / 2}" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Item ${i + 1}</text><text x="${x + cardW / 2}" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#1F2937">${label}</text>`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h}" width="${totalW}" height="${h}"><rect width="${totalW}" height="${h}" rx="12" fill="#FFFFFF" stroke="#E5E7EB" /><text x="${totalW / 2}" y="28" text-anchor="middle" font-family="Arial, sans-serif" font-size="13.5" font-weight="700" fill="${accent}">${esc(titleLine || 'Structured Comparison')}</text>${cards}</svg>`;
  }

  if (resolvedLayout === 'cycle') {
    const totalW = 460;
    const h = 300;
    const cx = totalW / 2;
    const cy = 165;
    const r = 88;
    const n = Math.max(3, Math.min(5, items.length));
    const ring = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${secondary}" stroke-width="2" stroke-dasharray="5 4" />`;
    const nodes = items
      .slice(0, n)
      .map((item, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        const nx = Math.round(cx + r * Math.cos(ang));
        const ny = Math.round(cy + r * Math.sin(ang));
        const label = esc(item.length > 16 ? `${item.slice(0, 14)}...` : item);
        return `<rect x="${nx - 58}" y="${ny - 20}" width="116" height="40" rx="20" fill="#F5F2EB" stroke="${accent}" stroke-width="2" /><text x="${nx}" y="${ny + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#1A1A1A">${label}</text>`;
      })
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h}" width="${totalW}" height="${h}"><rect width="${totalW}" height="${h}" rx="12" fill="#FFFFFF" stroke="#E5E7EB" /><text x="${cx}" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="${accent}">${esc(titleLine || 'Cycle Diagram')}</text>${ring}${nodes}</svg>`;
  }

  // Hub & Spoke
  const totalW = 500;
  const h = 290;
  const cx = 250;
  const cy = 158;
  const hubTitle = esc(items[0]?.slice(0, 18) || 'Core Topic');
  const spokes = items.slice(1, 5);
  const spokeCount = Math.max(2, spokes.length);
  const spokeSvg = spokes
    .map((sp, i) => {
      const ang = (i * 2 * Math.PI) / spokeCount - Math.PI / 4;
      const sx = Math.round(cx + 150 * Math.cos(ang));
      const sy = Math.round(cy + 85 * Math.sin(ang));
      const label = esc(sp.length > 18 ? `${sp.slice(0, 16)}...` : sp);
      return `<line x1="${cx}" y1="${cy}" x2="${sx}" y2="${sy}" stroke="${secondary}" stroke-width="2" /><rect x="${sx - 56}" y="${sy - 19}" width="112" height="38" rx="8" fill="#FAF8F3" stroke="${accent}" stroke-width="1.8" /><text x="${sx}" y="${sy + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#1A1A1A">${label}</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h}" width="${totalW}" height="${h}"><rect width="${totalW}" height="${h}" rx="12" fill="#FFFFFF" stroke="#E5E7EB" /><text x="${cx}" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="${accent}">${esc(titleLine || 'Concept Map')}</text>${spokeSvg}<ellipse cx="${cx}" cy="${cy}" rx="68" ry="28" fill="${accent}" /><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${hubTitle}</text></svg>`;
}

const OPENAI_IMAGE_CFG_KEY = 'mark_ai_image_provider_v1';

export const AIMediaModal: React.FC<{
  open: boolean;
  initialTab: 'finder' | 'generator' | 'diagram';
  initialContext: string;
  defaultAccent: string;
  defaultSecondary: string;
  onClose: () => void;
  onInsertImage: (src: string, alt: string, align: string, width: string, caption?: string) => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({
  open,
  initialTab,
  initialContext,
  defaultAccent,
  defaultSecondary,
  onClose,
  onInsertImage,
  onInsertSvgMarkup,
}) => {
  if (!open) return null;
  return (
    <AIMediaModalBody
      initialTab={initialTab}
      initialContext={initialContext}
      defaultAccent={defaultAccent}
      defaultSecondary={defaultSecondary}
      onClose={onClose}
      onInsertImage={onInsertImage}
      onInsertSvgMarkup={onInsertSvgMarkup}
    />
  );
};

async function queryContextImages(searchTerm: string): Promise<WikimediaResult[]> {
  const q = searchTerm.trim();
  if (!q) return [];
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    `${q} filetype:bitmap`
  )}&gsrlimit=12&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  const pages = data?.query?.pages || {};
  return Object.values(pages)
    .map((p: unknown) => {
      const item = p as {
        pageid: number;
        title: string;
        imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
      };
      const info = item.imageinfo?.[0];
      if (!info || !info.thumburl) return null;
      if (info.mime && !info.mime.startsWith('image/')) return null;
      return {
        pageid: item.pageid,
        title: item.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
        thumbUrl: info.thumburl,
        fullUrl: info.url || info.thumburl,
      };
    })
    .filter((x): x is WikimediaResult => x !== null);
}

const AIMediaModalBody: React.FC<{
  initialTab: 'finder' | 'generator' | 'diagram';
  initialContext: string;
  defaultAccent: string;
  defaultSecondary: string;
  onClose: () => void;
  onInsertImage: (src: string, alt: string, align: string, width: string, caption?: string) => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({
  initialTab,
  initialContext,
  defaultAccent,
  defaultSecondary,
  onClose,
  onInsertImage,
  onInsertSvgMarkup,
}) => {
  const seedKeywords = extractSearchKeywords(initialContext);
  const seedPrompt = initialContext.trim()
    ? initialContext.trim().slice(0, 260)
    : 'Clean modern editorial illustration of scientific systems';

  const [tab, setTab] = useState<'finder' | 'generator' | 'diagram'>(initialTab);
  const [align, setAlign] = useState('center');
  const [width, setWidth] = useState('75%');
  const [caption, setCaption] = useState('');

  // Context Image Finder state
  const [finderQuery, setFinderQuery] = useState(seedKeywords);
  const [finderStyle, setFinderStyle] = useState('');
  const [finderResults, setFinderResults] = useState<WikimediaResult[]>([]);
  const [finderLoading, setFinderLoading] = useState(true);
  const [finderError, setFinderError] = useState<string | null>(null);

  // AI Image Generator state
  const [genPrompt, setGenPrompt] = useState(seedPrompt);
  const [genStyle, setGenStyle] = useState('Clean textbook diagram');
  const [genAspect, setGenAspect] = useState<'16:9' | '4:3' | '1:1'>('4:3');
  const [genSeed, setGenSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [showApiCfg, setShowApiCfg] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OPENAI_IMAGE_CFG_KEY) || '{}').apiKey || '';
    } catch {
      return '';
    }
  });
  const [apiEndpoint, setApiEndpoint] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OPENAI_IMAGE_CFG_KEY) || '{}').endpoint || 'https://api.openai.com/v1/images/generations';
    } catch {
      return 'https://api.openai.com/v1/images/generations';
    }
  });

  // Vector Diagram Synthesizer state
  const [diagramPrompt, setDiagramPrompt] = useState(
    initialContext.trim() || 'Observation -> Hypothesis -> Experiment -> Conclusion'
  );
  const [diagramLayout, setDiagramLayout] = useState<DiagramLayout>('auto');

  useEffect(() => {
    let cancelled = false;
    queryContextImages(seedKeywords)
      .then((res) => {
        if (!cancelled) {
          setFinderResults(res);
          setFinderError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setFinderError(err instanceof Error ? err.message : 'Search failed.');
      })
      .finally(() => {
        if (!cancelled) setFinderLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [seedKeywords]);

  const runFinderSearch = async () => {
    const q = `${finderQuery.trim()} ${finderStyle}`.trim();
    if (!q) return;
    setFinderLoading(true);
    setFinderError(null);
    try {
      const res = await queryContextImages(q);
      setFinderResults(res);
    } catch (err) {
      setFinderError(err instanceof Error ? err.message : 'Unable to fetch images.');
    } finally {
      setFinderLoading(false);
    }
  };

  const runGenerateImage = async (nextSeed = genSeed) => {
    const combinedPrompt = `${genPrompt.trim()}${genStyle ? `, ${genStyle}` : ''}`;
    if (!combinedPrompt.trim()) return;
    setGenLoading(true);
    setGenError(null);

    try {
      if (apiKey.trim()) {
        localStorage.setItem(OPENAI_IMAGE_CFG_KEY, JSON.stringify({ apiKey: apiKey.trim(), endpoint: apiEndpoint.trim() }));
        const size = genAspect === '16:9' ? '1792x1024' : '1024x1024';
        const resp = await fetch(apiEndpoint.trim() || 'https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey.trim()}`,
          },
          body: JSON.stringify({ prompt: combinedPrompt, n: 1, size }),
        });
        if (!resp.ok) throw new Error(`API HTTP ${resp.status}`);
        const json = await resp.json();
        const url = json?.data?.[0]?.url || (json?.data?.[0]?.b64_json ? `data:image/png;base64,${json.data[0].b64_json}` : null);
        if (!url) throw new Error('No image returned by API');
        setGeneratedUrl(url);
      } else {
        const w = genAspect === '16:9' ? 1024 : 800;
        const h = genAspect === '16:9' ? 576 : genAspect === '4:3' ? 600 : 800;
        const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
          combinedPrompt
        )}?width=${w}&height=${h}&nologo=true&seed=${nextSeed}`;
        setGeneratedUrl(url);
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setGenLoading(false);
    }
  };

  const synthesizedSvg = synthesizePromptVectorSvg(
    diagramPrompt,
    diagramLayout,
    defaultAccent,
    defaultSecondary
  );

  return (
    <ModalShell open onClose={onClose} title="AI Context Image Finder & Diagram Generator" width={820}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Tabs + Output Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'inline-flex', gap: 4, background: 'var(--ui-surface)', padding: 3, borderRadius: 'var(--radius-md)', border: '1px solid var(--ui-border)' }}>
            <button type="button" className={`ui-btn ${tab === 'finder' ? 'active' : ''}`} onClick={() => setTab('finder')}>
              <Search size={14} />
              <span>AI Image Finder</span>
            </button>
            <button type="button" className={`ui-btn ${tab === 'generator' ? 'active' : ''}`} onClick={() => setTab('generator')}>
              <Sparkles size={14} />
              <span>AI Image Generator</span>
            </button>
            <button type="button" className={`ui-btn ${tab === 'diagram' ? 'active' : ''}`} onClick={() => setTab('diagram')}>
              <Network size={14} />
              <span>AI Vector Diagram</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select className="ribbon-select" value={align} onChange={(e) => setAlign(e.target.value)}>
              <option value="center">Center</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
            <select className="ribbon-select" value={width} onChange={(e) => setWidth(e.target.value)}>
              <option value="100%">100% Width</option>
              <option value="75%">75% Width</option>
              <option value="50%">50% Width</option>
            </select>
            <input
              type="text"
              className="ribbon-input"
              placeholder="Optional caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              style={{ width: 145 }}
            />
          </div>
        </div>

        {/* 1. AI Context Image Finder */}
        {tab === 'finder' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="ribbon-input"
                placeholder="Customize search prompt from document context..."
                value={finderQuery}
                onChange={(e) => setFinderQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runFinderSearch()}
                style={{ flex: 1, height: 34 }}
              />
              <select
                className="ribbon-select"
                value={finderStyle}
                onChange={(e) => setFinderStyle(e.target.value)}
                style={{ height: 34 }}
              >
                <option value="">All Styles</option>
                <option value="diagram">Diagram / Schematic</option>
                <option value="physics laboratory">Science &amp; Lab</option>
                <option value="illustration">Illustration</option>
                <option value="minimalist">Minimalist</option>
              </select>
              <button type="button" className="ui-btn ui-btn-solid" style={{ height: 34 }} onClick={runFinderSearch}>
                <Search size={14} />
                <span>Find Images</span>
              </button>
            </div>

            {finderLoading ? (
              <div style={{ padding: 34, textAlign: 'center', color: 'var(--ui-text-muted)' }}>
                Searching matching open media for &ldquo;{finderQuery}&rdquo;...
              </div>
            ) : finderError ? (
              <div style={{ padding: 20, borderRadius: 'var(--radius-md)', border: '1px solid #FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 12.5 }}>
                {finderError} Try switching to the <strong>AI Vector Diagram</strong> tab for offline diagram synthesis.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10, maxHeight: 350, overflowY: 'auto' }}>
                {finderResults.map((p) => (
                  <button
                    key={p.pageid}
                    type="button"
                    onClick={() => {
                      onInsertImage(p.fullUrl, p.title, align, width, caption.trim() || undefined);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: 6,
                      textAlign: 'left',
                      background: 'var(--ui-surface)',
                      border: '1px solid var(--ui-border)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                  >
                    <img src={p.thumbUrl} alt={p.title} style={{ width: '100%', height: 105, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
                    <span style={{ fontSize: 11.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                      {p.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. AI Image Generator */}
        {tab === 'generator' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <textarea
              className="ribbon-input"
              rows={3}
              value={genPrompt}
              onChange={(e) => setGenPrompt(e.target.value)}
              placeholder="Write or customize your AI image prompt..."
              style={{ width: '100%', padding: '8px 10px', fontFamily: 'inherit', fontSize: 13 }}
            />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <select className="ribbon-select" value={genStyle} onChange={(e) => setGenStyle(e.target.value)}>
                  <option value="Clean textbook diagram">Clean Textbook Diagram</option>
                  <option value="Photorealistic studio photo">Photorealistic Studio</option>
                  <option value="Editorial vector illustration">Editorial Illustration</option>
                  <option value="3D isometric render">3D Isometric</option>
                  <option value="Technical blueprint">Technical Blueprint</option>
                  <option value="">Raw Prompt Only</option>
                </select>
                <select className="ribbon-select" value={genAspect} onChange={(e) => setGenAspect(e.target.value as '16:9' | '4:3' | '1:1')}>
                  <option value="16:9">16:9 Wide</option>
                  <option value="4:3">4:3 Standard</option>
                  <option value="1:1">1:1 Square</option>
                </select>
                <button type="button" className="ui-btn" style={{ border: '1px solid var(--ui-border)' }} onClick={() => setShowApiCfg((v) => !v)}>
                  <SlidersHorizontal size={13} />
                  <span>Custom API</span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="ui-btn"
                  style={{ border: '1px solid var(--ui-border)' }}
                  onClick={() => {
                    const nextSeed = Math.floor(Math.random() * 100000);
                    setGenSeed(nextSeed);
                    void runGenerateImage(nextSeed);
                  }}
                >
                  <RefreshCw size={13} />
                  <span>Regenerate</span>
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-solid"
                  disabled={genLoading || !genPrompt.trim()}
                  onClick={() => void runGenerateImage()}
                >
                  <Sparkles size={14} />
                  <span>{genLoading ? 'Generating...' : 'Generate Image'}</span>
                </button>
              </div>
            </div>

            {showApiCfg && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 10, borderRadius: 'var(--radius-md)', border: '1px solid var(--ui-border)', background: 'var(--ui-surface)' }}>
                <input
                  type="text"
                  className="ribbon-input"
                  placeholder="Optional Endpoint (OpenAI compatible)"
                  value={apiEndpoint}
                  onChange={(e) => setApiEndpoint(e.target.value)}
                />
                <input
                  type="password"
                  className="ribbon-input"
                  placeholder="Optional API Key (blank = free default)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
            )}

            {genError && (
              <div style={{ padding: 10, borderRadius: 'var(--radius-sm)', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: 12 }}>
                {genError} — You can switch to <strong>AI Vector Diagram</strong> for instant offline generation.
              </div>
            )}

            <div
              style={{
                minHeight: 220,
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--ui-border)',
                background: 'var(--ui-surface)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 12,
                gap: 10,
              }}
            >
              {generatedUrl ? (
                <>
                  <img
                    src={generatedUrl}
                    alt={genPrompt.slice(0, 60)}
                    onError={() => setGenError('Image generator host unreachable right now. Try AI Vector Diagram or AI Image Finder.')}
                    style={{ maxHeight: 240, maxWidth: '100%', borderRadius: 'var(--radius-sm)' }}
                  />
                  <button
                    type="button"
                    className="ui-btn ui-btn-solid"
                    onClick={() => {
                      onInsertImage(generatedUrl, genPrompt.slice(0, 60) || 'AI Generated Image', align, width, caption.trim() || undefined);
                      onClose();
                    }}
                  >
                    <ImageIcon size={14} />
                    <span>Insert Generated Image</span>
                  </button>
                </>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--ui-text-muted)', textAlign: 'center' }}>
                  Click <strong>Generate Image</strong> to synthesize an illustration from your prompt, or open <strong>AI Vector Diagram</strong> for crisp editable diagrams.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. AI Vector Diagram Synthesizer */}
        {tab === 'diagram' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="text"
                className="ribbon-input"
                value={diagramPrompt}
                onChange={(e) => setDiagramPrompt(e.target.value)}
                placeholder="e.g. Step 1 -> Step 2 -> Step 3, or Item A vs Item B vs Item C"
                style={{ flex: 1, height: 34 }}
              />
              <select
                className="ribbon-select"
                value={diagramLayout}
                onChange={(e) => setDiagramLayout(e.target.value as DiagramLayout)}
                style={{ height: 34 }}
              >
                <option value="auto">Auto Layout</option>
                <option value="flow">Process Flow (-&gt;)</option>
                <option value="cards">Comparison Cards</option>
                <option value="cycle">Cycle Loop</option>
                <option value="hub">Hub &amp; Spoke</option>
              </select>
            </div>

            <div
              style={{
                border: '1px solid var(--ui-border)',
                borderRadius: 'var(--radius-md)',
                background: '#FFFFFF',
                padding: 14,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: 210,
              }}
              dangerouslySetInnerHTML={{ __html: synthesizedSvg }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: 'var(--ui-text-muted)' }}>
                Tip: Use arrows (<code>-&gt;</code>), commas, or <code>vs</code> inside your prompt to structure nodes cleanly.
              </span>
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                onClick={() => {
                  onInsertSvgMarkup(synthesizedSvg, align, caption.trim() || undefined);
                  onClose();
                }}
              >
                <Check size={14} />
                <span>Insert Diagram Graphic</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
