import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';

export interface FontOption {
  label: string;
  value: string;
  source: 'document' | 'system';
}

const DOCUMENT_WEB_FONTS: FontOption[] = [
  { label: 'Newsreader', value: "'Newsreader', Georgia, serif", source: 'document' },
  { label: 'Fraunces', value: "'Fraunces', Georgia, serif", source: 'document' },
  { label: 'Merriweather', value: "'Merriweather', Georgia, serif", source: 'document' },
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif", source: 'document' },
  { label: 'Space Grotesk', value: "'Space Grotesk', sans-serif", source: 'document' },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace", source: 'document' },
];

// Comprehensive catalog of OS fonts for Canvas availability probing when running in a standard browser
const COMMON_SYSTEM_FONTS = [
  'Aptos',
  'Arial',
  'Arial Black',
  'Arial Narrow',
  'Bahnschrift',
  'Baskerville',
  'Bodoni MT',
  'Book Antiqua',
  'Bookman Old Style',
  'Calibri',
  'Calibri Light',
  'Cambria',
  'Cambria Math',
  'Candara',
  'Cascadia Code',
  'Cascadia Mono',
  'Century',
  'Century Gothic',
  'Century Schoolbook',
  'Comic Sans MS',
  'Consolas',
  'Constantia',
  'Cooper Black',
  'Corbel',
  'Courier New',
  'DejaVu Sans',
  'DejaVu Serif',
  'Didot',
  'Ebrima',
  'Fira Code',
  'Franklin Gothic Medium',
  'Futura',
  'Gabriola',
  'Garamond',
  'Georgia',
  'Gill Sans',
  'Helvetica',
  'Helvetica Neue',
  'Impact',
  'Ink Free',
  'Inter',
  'Liberation Sans',
  'Liberation Serif',
  'Lucida Console',
  'Lucida Grande',
  'Lucida Sans',
  'Lucida Sans Unicode',
  'Malgun Gothic',
  'Microsoft Sans Serif',
  'MS Gothic',
  'MV Boli',
  'Noto Sans',
  'Noto Serif',
  'Open Sans',
  'Optima',
  'Palatino',
  'Palatino Linotype',
  'Perpetua',
  'Roboto',
  'Rockwell',
  'Segoe Print',
  'Segoe Script',
  'Segoe UI',
  'Segoe UI Historic',
  'Segoe UI Symbol',
  'SF Pro Display',
  'SF Pro Text',
  'Sitka Text',
  'Source Code Pro',
  'Sylfaen',
  'Symbol',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Ubuntu',
  'Verdana',
  'Yu Gothic',
];

function detectInstalledFontsViaCanvas(): string[] {
  if (typeof document === 'undefined') return [];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const testStr = 'mmmmmmmmmmlliWWWM0123456789';
  const size = '48px';
  const bases = ['monospace', 'sans-serif', 'serif'] as const;
  const baseWidths: Record<string, number> = {};
  for (const base of bases) {
    ctx.font = `${size} ${base}`;
    baseWidths[base] = ctx.measureText(testStr).width;
  }

  const found: string[] = [];
  for (const font of COMMON_SYSTEM_FONTS) {
    let detected = false;
    for (const base of bases) {
      ctx.font = `${size} "${font}", ${base}`;
      const w = ctx.measureText(testStr).width;
      if (Math.abs(w - baseWidths[base]) > 0.25) {
        detected = true;
        break;
      }
    }
    if (detected) {
      found.push(font);
    }
  }
  return found;
}

function normalizeFontLabel(raw: string): string {
  const first = raw.split(',')[0] || raw;
  return first.replace(/['"]/g, '').trim();
}

const INITIAL_FAST_FONTS = [
  'Arial',
  'Calibri',
  'Cambria',
  'Consolas',
  'Courier New',
  'Georgia',
  'Segoe UI',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana',
];

export const FontPickerDropdown: React.FC<{
  value: string;
  onChange: (fontFamilyValue: string) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [systemFonts, setSystemFonts] = useState<string[]>(INITIAL_FAST_FONTS);
  const fontsLoadedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadAllSystemFonts = React.useCallback(() => {
    if (fontsLoadedRef.current) return;
    fontsLoadedRef.current = true;

    const desktopApi = (window as unknown as {
      markDesktop?: { getSystemFonts?: () => Promise<string[]> };
    }).markDesktop;

    if (desktopApi?.getSystemFonts) {
      desktopApi
        .getSystemFonts()
        .then((list) => {
          if (Array.isArray(list) && list.length > 0) {
            setSystemFonts(list);
          }
        })
        .catch(() => {});
      return;
    }

    const detected = detectInstalledFontsViaCanvas();
    if (detected.length > 0) {
      setSystemFonts(detected);
    }

    if ('queryLocalFonts' in window) {
      const win = window as unknown as {
        permissions?: { query?: (q: { name: string }) => Promise<{ state: string }> };
        queryLocalFonts?: () => Promise<Array<{ family: string }>>;
      };
      win.permissions
        ?.query?.({ name: 'local-fonts' })
        .then((status) => {
          if (status.state === 'granted' && win.queryLocalFonts) {
            return win.queryLocalFonts().then((fonts) => {
              if (Array.isArray(fonts)) {
                const uniq = Array.from(new Set(fonts.map((f) => f.family))).sort((a, b) =>
                  a.localeCompare(b)
                );
                if (uniq.length > 0) setSystemFonts(uniq);
              }
            });
          }
          return undefined;
        })
        .catch(() => {});
    }
  }, []);

  // Defer font scanning until after initial UI paint so startup stays instantaneous
  useEffect(() => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => loadAllSystemFonts(), { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(loadAllSystemFonts, 600);
    return () => window.clearTimeout(t);
  }, [loadAllSystemFonts]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const allOptions = useMemo<FontOption[]>(() => {
    const docNames = new Set(DOCUMENT_WEB_FONTS.map((f) => f.label.toLowerCase()));
    const sysOpts: FontOption[] = systemFonts
      .filter((name) => !docNames.has(name.toLowerCase()))
      .map((name) => ({
        label: name,
        value: `"${name}", sans-serif`,
        source: 'system',
      }));
    return [...DOCUMENT_WEB_FONTS, ...sysOpts];
  }, [systemFonts]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((o) => o.label.toLowerCase().includes(q));
  }, [allOptions, search]);

  const currentLabel = useMemo(() => {
    if (!value || !value.trim()) return '';
    const found = allOptions.find(
      (o) => o.value === value || o.label.toLowerCase() === normalizeFontLabel(value).toLowerCase()
    );
    return found ? found.label : normalizeFontLabel(value);
  }, [allOptions, value]);

  const handleOpenToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      loadAllSystemFonts();
    }
    if (next && 'queryLocalFonts' in window) {
      const win = window as unknown as {
        queryLocalFonts?: () => Promise<Array<{ family: string }>>;
      };
      win.queryLocalFonts?.()
        .then((fonts) => {
          if (Array.isArray(fonts) && fonts.length > 0) {
            const uniq = Array.from(new Set(fonts.map((f) => f.family))).sort((a, b) =>
              a.localeCompare(b)
            );
            setSystemFonts(uniq);
          }
        })
        .catch(() => {});
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1, minWidth: 160 }}>
      <button
        type="button"
        className="ribbon-select"
        onClick={handleOpenToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Font Family (System & Document Fonts)"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '0 8px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span
          style={{
            fontFamily: currentLabel ? value : 'var(--font-ui)',
            opacity: currentLabel ? 1 : 0.62,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: 12.5,
          }}
        >
          {currentLabel || 'Font'}
        </span>
        <ChevronDown size={13} strokeWidth={1.75} style={{ flexShrink: 0, opacity: 0.7 }} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available System and Document Fonts"
          style={{
            position: 'fixed',
            zIndex: 90,
            marginTop: 4,
            width: 280,
            maxHeight: 340,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--ui-surface-elevated)',
            color: 'var(--ui-text)',
            border: '1px solid var(--ui-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
          }}
          ref={(el) => {
            if (el && containerRef.current) {
              const rect = containerRef.current.getBoundingClientRect();
              el.style.left = `${rect.left}px`;
              el.style.top = `${rect.bottom + 3}px`;
            }
          }}
        >
          <div
            style={{
              padding: '6px 8px',
              borderBottom: '1px solid var(--ui-border)',
              background: 'var(--ui-surface)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Search size={13} style={{ color: 'var(--ui-text-muted)', flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={`Search ${allOptions.length} fonts...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'var(--ui-text)',
                fontSize: 12,
                width: '100%',
                fontFamily: 'var(--font-ui)',
              }}
            />
          </div>

          <div style={{ overflowY: 'auto', flex: 1, padding: '4px 0' }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: 14, fontSize: 12, color: 'var(--ui-text-muted)', textAlign: 'center' }}>
                No matching fonts found.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected =
                  opt.value === value ||
                  opt.label.toLowerCase() === normalizeFontLabel(value).toLowerCase();
                return (
                  <button
                    key={`${opt.source}-${opt.label}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setSearch('');
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 12px',
                      border: 'none',
                      background: isSelected
                        ? 'color-mix(in srgb, var(--ui-primary) 14%, transparent)'
                        : 'transparent',
                      color: isSelected ? 'var(--ui-primary)' : 'var(--ui-text)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.background =
                          'color-mix(in srgb, var(--ui-primary) 8%, transparent)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                  >
                    <span
                      style={{
                        fontFamily: opt.value,
                        fontSize: 14.5,
                        lineHeight: 1.3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {opt.label}
                    </span>
                    {isSelected && <Check size={14} strokeWidth={2.2} style={{ flexShrink: 0 }} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
