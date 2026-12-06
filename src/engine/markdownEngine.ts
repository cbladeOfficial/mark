import { Marked } from 'marked';
import katex from 'katex';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';

const PAGE_BREAK_TOKEN = '<!--__MARK_PAGEBREAK__-->';

const markedInstance = new Marked({
  gfm: true,
  breaks: true,
});

// Configure syntax highlighting for fenced code blocks
markedInstance.use({
  renderer: {
    code({ text, lang }: { text: string; lang?: string }) {
      const language = lang && hljs.getLanguage(lang) ? lang : undefined;
      let highlighted = '';
      try {
        highlighted = language
          ? hljs.highlight(text, { language }).value
          : hljs.highlightAuto(text).value;
      } catch {
        highlighted = escapeHtml(text);
      }
      const langClass = language ? ` class="language-${escapeHtml(language)}"` : '';
      return `<pre spellcheck="false"><code${langClass} spellcheck="false">${highlighted}</code></pre>\n`;
    },
  },
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderKatexSafe(tex: string, displayMode: boolean): string {
  const cleaned = tex.trim();
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return `<code class="katex-error">${escapeHtml(cleaned)}</code>`;
  }
}

/**
 * Splits a raw Markdown+HTML+LaTeX document into logical sections separated by explicit page breaks.
 */
export function splitAtPageBreaks(raw: string): string[] {
  const normalized = raw
    .replace(/<!--\s*pagebreak\s*-->/gi, `\n${PAGE_BREAK_TOKEN}\n`)
    .replace(/<pagebreak\s*\/?>/gi, `\n${PAGE_BREAK_TOKEN}\n`)
    .replace(/<div[^>]*class=["'][^"']*page-break[^"']*["'][^>]*>\s*<\/div>/gi, `\n${PAGE_BREAK_TOKEN}\n`)
    .replace(/<hr[^>]*class=["'][^"']*page-break[^"']*["'][^>]*\/?>/gi, `\n${PAGE_BREAK_TOKEN}\n`)
    .replace(/^\s*\\(pagebreak|newpage)\s*$/gim, `\n${PAGE_BREAK_TOKEN}\n`)
    .replace(/^\s*---pagebreak---\s*$/gim, `\n${PAGE_BREAK_TOKEN}\n`);

  const parts = normalized.split(PAGE_BREAK_TOKEN);
  return parts.length > 0 ? parts : [''];
}

/**
 * Builds the HTML representation of a <tab> inline spacer stop.
 */
export function buildTabHtml(count = 1, widthAttr = ''): string {
  const safeCount = Math.max(1, Math.min(12, Math.floor(Number(count) || 1)));
  const cleanWidth = widthAttr.trim();
  const cssWidth = cleanWidth
    ? /^\d+(\.\d+)?$/.test(cleanWidth)
      ? `${cleanWidth}px`
      : cleanWidth
    : `${safeCount * 2.5}em`;
  const attrs = ['data-tab="true"'];
  if (safeCount > 1) attrs.push(`data-tab-count="${safeCount}"`);
  if (cleanWidth) attrs.push(`data-tab-width="${escapeHtml(cleanWidth)}"`);
  return `<span class="mark-tab" ${attrs.join(' ')} style="width: ${escapeHtml(cssWidth)};" contenteditable="false">&nbsp;</span>`;
}

/**
 * Renders a single section (between manual page breaks) from Markdown+HTML+LaTeX into sanitized HTML
 * with normalized <font>, align, bgcolor, border-radius, KaTeX math, and JS field chips.
 */
export function renderSectionToHtml(rawSection: string): string {
  const placeholders: { token: string; html: string }[] = [];
  let working = rawSection;

  const stash = (html: string): string => {
    const token = `@@MARK_SLOT_${placeholders.length}_END@@`;
    placeholders.push({ token, html });
    return token;
  };

  // 1. Protect fenced code blocks first so LaTeX & {{...}} inside code blocks remain literal
  working = working.replace(/(^|\n)(```[\s\S]*?\n```|~~~[\s\S]*?\n~~~)/g, (_full, prefix, block) => {
    const rendered = markedInstance.parse(block) as string;
    return `${prefix}${stash(rendered)}`;
  });

  // 2. Protect inline code `...`
  working = working.replace(/`([^`\n]+)`/g, (_full, codeText: string) => {
    return stash(`<code spellcheck="false">${escapeHtml(codeText)}</code>`);
  });

  // 3. Protect & render Display LaTeX: $$...$$, \[...\], \begin{equation|align|gather|matrix...}
  working = working.replace(/\$\$([\s\S]+?)\$\$/g, (_full, tex: string) => {
    const rendered = renderKatexSafe(tex, true);
    return stash(
      `<div class="mark-latex-block" data-latex="${escapeHtml(tex.trim())}" contenteditable="false">${rendered}</div>`
    );
  });

  working = working.replace(/\\\[([\s\S]+?)\\\]/g, (_full, tex: string) => {
    const rendered = renderKatexSafe(tex, true);
    return stash(
      `<div class="mark-latex-block" data-latex="${escapeHtml(tex.trim())}" contenteditable="false">${rendered}</div>`
    );
  });

  working = working.replace(
    /(\\begin\{(equation\*?|align\*?|gather\*?|multline\*?|cases|pmatrix|bmatrix|vmatrix|array)\}[\s\S]*?\\end\{\2\})/g,
    (_full, tex: string) => {
      const rendered = renderKatexSafe(tex, true);
      return stash(
        `<div class="mark-latex-block" data-latex="${escapeHtml(tex.trim())}" contenteditable="false">${rendered}</div>`
      );
    }
  );

  // 4. Protect & render Inline LaTeX: \(...\) and $...$
  working = working.replace(/\\\(([\s\S]+?)\\\)/g, (_full, tex: string) => {
    const rendered = renderKatexSafe(tex, false);
    return stash(
      `<span class="mark-latex-inline" data-latex="${escapeHtml(tex.trim())}" contenteditable="false">${rendered}</span>`
    );
  });

  working = working.replace(/(?<!\\)\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, (_full, tex: string) => {
    // Avoid matching currency like "$100 and $200" unless it contains math tokens or operators
    const hasMathTokens = /[\\^_{}=+\-*/<>|\u00d7\u00f7]/.test(tex);
    if (!hasMathTokens && /^\d+(?:[.,]\d+)?\s/.test(tex)) {
      return `$${tex}$`;
    }
    const rendered = renderKatexSafe(tex, false);
    return stash(
      `<span class="mark-latex-inline" data-latex="${escapeHtml(tex.trim())}" contenteditable="false">${rendered}</span>`
    );
  });

  // 5. Protect & tokenize dynamic JS expressions {{ ... }}
  working = working.replace(/\{\{([\s\S]+?)\}\}/g, (_full, expr: string) => {
    const trimmed = expr.trim();
    return stash(
      `<span class="mark-field-chip" data-expr="${escapeHtml(trimmed)}" contenteditable="false">{{${escapeHtml(trimmed)}}}</span>`
    );
  });

  // 5b. Protect & convert custom <tab> tags (<tab>, <tab/>, <tab count="2">, <tab width="48px">)
  working = working.replace(
    /<tab(?:\s+([^>]*?))?\s*\/?>(?:\s*<\/tab>)?/gi,
    (_full, rawAttrs: string | undefined) => {
      const attrsStr = (rawAttrs || '').trim();
      const countMatch = attrsStr.match(/(?:count|n|times)\s*=\s*["']?(\d+)["']?/i);
      const widthMatch = attrsStr.match(/(?:width|size)\s*=\s*["']?([a-zA-Z0-9.%]+)["']?/i);
      const count = countMatch ? parseInt(countMatch[1], 10) || 1 : 1;
      const widthRaw = widthMatch ? widthMatch[1] : '';
      return stash(buildTabHtml(count, widthRaw));
    }
  );

  // 6. Extended inline Markdown: ==highlight==
  working = working.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');

  // 7. Parse Markdown (including mixed HTML tags)
  let parsed = markedInstance.parse(working) as string;

  // 8. Parse inline Markdown inside block HTML tags (e.g., <div align="center">**Bold**</div>)
  parsed = parseMarkdownInsideHtmlBlocks(parsed);

  // 9. Restore stashed LaTeX, code, and dynamic field chips
  // Run multiple passes in case a stash token was inside a nested block
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const item of placeholders) {
      if (parsed.includes(item.token)) {
        parsed = parsed.split(item.token).join(item.html);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // 10. Expand custom <font style="bold italic underline"> and attributes before DOMPurify so valid CSS is preserved
  const preNormalized = normalizeHtmlAttributes(parsed);

  // 11. Sanitize with DOMPurify, allowing our rich styling tags, <kbd>, and safe vector <svg> illustrations
  const clean = DOMPurify.sanitize(preNormalized, {
    ADD_TAGS: [
      'font',
      'center',
      'mark',
      'u',
      's',
      'ins',
      'del',
      'sup',
      'sub',
      'kbd',
      'figure',
      'figcaption',
      'details',
      'summary',
      'svg',
      'g',
      'path',
      'circle',
      'rect',
      'line',
      'polygon',
      'polyline',
      'ellipse',
      'defs',
      'linearGradient',
      'radialGradient',
      'stop',
      'text',
      'tspan',
    ],
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
    ADD_ATTR: [
      'align',
      'bgcolor',
      'color',
      'family',
      'face',
      'size',
      'style',
      'border',
      'bordercolor',
      'border-color',
      'border-radius',
      'padding',
      'margin',
      'width',
      'height',
      'viewBox',
      'preserveAspectRatio',
      'fill',
      'stroke',
      'stroke-width',
      'stroke-linecap',
      'stroke-linejoin',
      'stroke-dasharray',
      'd',
      'cx',
      'cy',
      'r',
      'rx',
      'ry',
      'x',
      'y',
      'x1',
      'y1',
      'x2',
      'y2',
      'points',
      'transform',
      'opacity',
      'offset',
      'stop-color',
      'stop-opacity',
      'xmlns',
      'spellcheck',
      'contenteditable',
      'data-latex',
      'data-expr',
      'data-orig-tag',
      'data-font-family',
      'data-font-size',
      'data-font-style',
      'data-bgcolor',
      'data-border-color',
      'data-border-radius',
      'data-align',
      'data-tab',
      'data-tab-count',
      'data-tab-width',
    ],
  });

  // 11. Normalize custom attributes (<font family=... size=... style="bold">, bgcolor, border-radius, align)
  return normalizeHtmlAttributes(clean);
}

/**
 * Renders full raw document into an array of section HTML strings (split at manual page breaks)
 * OR a single combined WYSIWYG HTML string with visible page break dividers.
 */
export function renderDocumentToWysiwygHtml(raw: string): string {
  const sections = splitAtPageBreaks(raw);
  return sections
    .map((sec) => renderSectionToHtml(sec))
    .join('\n<div class="mark-page-break" contenteditable="false" data-page-break="true">Page Break</div>\n');
}

function parseMarkdownInsideHtmlBlocks(html: string): string {
  // Parse inline markdown inside <div ...>...</div>, <p ...>...</p>, <center>...</center>, <section ...>...</section>
  // when they were treated as raw HTML blocks by marked
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return html;

  const containerTags = new Set(['DIV', 'P', 'CENTER', 'SECTION', 'ARTICLE', 'BLOCKQUOTE', 'TD', 'TH', 'FONT', 'SPAN']);
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (
        child.classList.contains('mark-latex-block') ||
        child.classList.contains('mark-latex-inline') ||
        child.classList.contains('mark-field-chip') ||
        child.classList.contains('mark-tab') ||
        child.tagName === 'PRE' ||
        child.tagName === 'CODE' ||
        child.tagName.toUpperCase() === 'SVG'
      ) {
        continue;
      }
      walk(child);
    }

    if (containerTags.has(el.tagName) && el.children.length === 0) {
      const text = el.innerHTML;
      if (/(\*\*|__|~~|==|\[[^\]]+\]\([^)]+\))/.test(text)) {
        const inlineHtml = markedInstance.parseInline(text) as string;
        el.innerHTML = inlineHtml.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');
      }
    }
  };

  for (const child of Array.from(root.children)) {
    walk(child);
  }
  return root.innerHTML;
}

const LEGACY_FONT_SIZES: Record<string, string> = {
  '1': '8pt',
  '2': '10pt',
  '3': '12pt',
  '4': '14pt',
  '5': '18pt',
  '6': '24pt',
  '7': '36pt',
};

/**
 * Converts HTML attributes like <font family="arial" size="18pt" style="bold">,
 * align="center", bgcolor="#...", border-color="#...", border-radius="8px" into valid inline CSS
 * while preserving data-* metadata for clean WYSIWYG editing & round-tripping.
 */
export function normalizeHtmlAttributes(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return html;

  const allElements = root.querySelectorAll('*');
  allElements.forEach((el) => {
    const htmlEl = el as HTMLElement;
    const tag = htmlEl.tagName.toUpperCase();

    // Skip KaTeX internals
    if (htmlEl.closest('.katex')) return;

    // 0. Normalize literal <tab> element if inserted via raw HTML
    if (tag === 'TAB') {
      const count = parseInt(htmlEl.getAttribute('count') || htmlEl.getAttribute('n') || '1', 10) || 1;
      const width = htmlEl.getAttribute('width') || htmlEl.getAttribute('size') || '';
      const span = doc.createElement('span');
      const cssWidth = width
        ? /^\d+(\.\d+)?$/.test(width.trim())
          ? `${width.trim()}px`
          : width.trim()
        : `${Math.max(1, Math.min(12, count)) * 2.5}em`;
      span.className = 'mark-tab';
      span.setAttribute('data-tab', 'true');
      if (count > 1) span.setAttribute('data-tab-count', String(count));
      if (width) span.setAttribute('data-tab-width', width);
      span.style.width = cssWidth;
      span.setAttribute('contenteditable', 'false');
      span.innerHTML = '&nbsp;';
      const trailing = Array.from(htmlEl.childNodes);
      htmlEl.replaceWith(span, ...trailing);
      return;
    }

    // 1. Handle <font> special attributes (read raw style BEFORE mutating htmlEl.style!)
    if (tag === 'FONT') {
      htmlEl.setAttribute('data-orig-tag', 'font');
      const rawStyle = htmlEl.getAttribute('style') || '';
      const savedFontStyle = htmlEl.getAttribute('data-font-style') || '';
      const styleSource = savedFontStyle || rawStyle;
      if (styleSource && !savedFontStyle) {
        // Store original style keywords (only if not already pure normalized CSS)
        if (!/font-family\s*:|font-size\s*:/i.test(styleSource)) {
          htmlEl.setAttribute('data-font-style', styleSource);
        }
      }

      const family = htmlEl.getAttribute('family') || htmlEl.getAttribute('face');
      if (family) {
        htmlEl.style.fontFamily = family;
        htmlEl.setAttribute('data-font-family', family);
      }
      const size = htmlEl.getAttribute('size');
      if (size) {
        const mapped = LEGACY_FONT_SIZES[size.trim()] || size.trim();
        htmlEl.style.fontSize = mapped;
        htmlEl.setAttribute('data-font-size', size.trim());
      }
      const colorAttr = htmlEl.getAttribute('color');
      if (colorAttr) {
        htmlEl.style.color = colorAttr;
      }

      // Parse style="bold italic underline" keywords in <font>
      if (styleSource) {
        const lower = styleSource.toLowerCase();
        if (/\bbold\b/.test(lower) && !/font-weight\s*:/.test(lower)) {
          htmlEl.style.fontWeight = '700';
        }
        if (/\bitalic\b/.test(lower) && !/font-style\s*:/.test(lower)) {
          htmlEl.style.fontStyle = 'italic';
        }
        const decorations: string[] = [];
        if (/\bunderline\b/.test(lower) && !/text-decoration\s*:/.test(lower)) {
          decorations.push('underline');
        }
        if (/\b(line-through|strikethrough|strike)\b/.test(lower) && !/text-decoration\s*:/.test(lower)) {
          decorations.push('line-through');
        }
        if (decorations.length > 0) {
          htmlEl.style.textDecoration = decorations.join(' ');
        }
        if (/\buppercase\b/.test(lower)) {
          htmlEl.style.textTransform = 'uppercase';
        }
        if (/\bsmall-caps\b/.test(lower)) {
          htmlEl.style.fontVariant = 'small-caps';
        }
      }
    }

    // 2. <center> tag
    if (tag === 'CENTER') {
      htmlEl.style.textAlign = 'center';
    }

    // 3. align="left|center|right|justify"
    const align = htmlEl.getAttribute('align');
    if (align) {
      const a = align.toLowerCase().trim();
      htmlEl.setAttribute('data-align', a);
      if (tag === 'TABLE') {
        if (a === 'center') {
          htmlEl.style.marginLeft = 'auto';
          htmlEl.style.marginRight = 'auto';
        } else if (a === 'right') {
          htmlEl.style.marginLeft = 'auto';
          htmlEl.style.marginRight = '0';
        }
      } else if (tag === 'IMG') {
        if (a === 'center') {
          htmlEl.style.display = 'block';
          htmlEl.style.marginLeft = 'auto';
          htmlEl.style.marginRight = 'auto';
        } else if (a === 'right' || a === 'left') {
          htmlEl.style.float = a;
        }
      } else {
        htmlEl.style.textAlign = a;
      }
    }

    // 4. bgcolor="..."
    const bgcolor = htmlEl.getAttribute('bgcolor');
    if (bgcolor) {
      htmlEl.style.backgroundColor = bgcolor;
      htmlEl.setAttribute('data-bgcolor', bgcolor);
    }

    // 5. color="..." on any element
    const color = htmlEl.getAttribute('color');
    if (color && tag !== 'FONT') {
      htmlEl.style.color = color;
    }

    // 6. border / border-color / bordercolor / border-radius / padding / width / height
    const borderAttr = htmlEl.getAttribute('border');
    if (borderAttr) {
      if (/^\d+(\.\d+)?$/.test(borderAttr.trim())) {
        htmlEl.style.border = `${borderAttr.trim()}px solid currentColor`;
      } else {
        htmlEl.style.border = borderAttr;
      }
    }

    const borderColor = htmlEl.getAttribute('border-color') || htmlEl.getAttribute('bordercolor');
    if (borderColor) {
      if (!htmlEl.style.borderWidth) {
        htmlEl.style.borderWidth = '1.5px';
      }
      if (!htmlEl.style.borderStyle || htmlEl.style.borderStyle === 'none') {
        htmlEl.style.borderStyle = 'solid';
      }
      htmlEl.style.borderColor = borderColor;
      htmlEl.setAttribute('data-border-color', borderColor);
    }

    const borderRadius = htmlEl.getAttribute('border-radius');
    if (borderRadius) {
      htmlEl.style.borderRadius = /^\d+$/.test(borderRadius.trim())
        ? `${borderRadius.trim()}px`
        : borderRadius;
      htmlEl.setAttribute('data-border-radius', borderRadius);
    }

    const paddingAttr = htmlEl.getAttribute('padding');
    if (paddingAttr) {
      htmlEl.style.padding = /^\d+$/.test(paddingAttr.trim()) ? `${paddingAttr.trim()}px` : paddingAttr;
    }

    const marginAttr = htmlEl.getAttribute('margin');
    if (marginAttr) {
      htmlEl.style.margin = /^\d+$/.test(marginAttr.trim()) ? `${marginAttr.trim()}px` : marginAttr;
    }

    const widthAttr = htmlEl.getAttribute('width');
    if (widthAttr && tag !== 'SVG') {
      htmlEl.style.width = /^\d+(\.\d+)?$/.test(widthAttr.trim()) ? `${widthAttr.trim()}px` : widthAttr;
    } else if (widthAttr && tag === 'SVG' && !htmlEl.closest('.mark-latex-inline, .mark-latex-block')) {
      if (widthAttr.includes('%') || widthAttr.includes('px')) {
        htmlEl.style.width = widthAttr;
      }
    }

    const heightAttr = htmlEl.getAttribute('height');
    if (heightAttr && tag === 'IMG') {
      const cleanH = heightAttr.trim();
      if (cleanH && cleanH !== 'auto') {
        htmlEl.style.height = /^\d+(\.\d+)?$/.test(cleanH) ? `${cleanH}px` : cleanH;
      }
    } else if (heightAttr && tag === 'SVG' && !htmlEl.closest('.mark-latex-inline, .mark-latex-block')) {
      if (heightAttr.includes('px')) {
        htmlEl.style.height = heightAttr;
      }
    }

    // Add default comfortable padding if a div/p has background-color or border without explicit padding
    if (
      (tag === 'DIV' || tag === 'P' || tag === 'SECTION') &&
      (htmlEl.style.backgroundColor || (htmlEl.style.borderWidth && htmlEl.style.borderStyle !== 'none')) &&
      !htmlEl.style.padding
    ) {
      htmlEl.style.padding = '12px 16px';
    }
  });

  return root.innerHTML;
}

/**
 * Extracts H1-H4 headings from raw document text for the Document Outline sidebar.
 */
export function extractHeadingsFromHtml(html: string): { id: string; level: number; text: string }[] {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return [];

  const list: { id: string; level: number; text: string }[] = [];
  root.querySelectorAll('h1, h2, h3, h4').forEach((el, idx) => {
    const level = Number(el.tagName.slice(1));
    const text = (el.textContent || '').trim();
    if (text) {
      list.push({ id: el.id || `heading-${idx}`, level, text });
    }
  });
  return list;
}
