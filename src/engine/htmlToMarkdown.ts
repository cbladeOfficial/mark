/**
 * Converts WYSIWYG DOM HTML back to clean Markdown + preserved custom HTML tags,
 * CSS styles, <font> tags, LaTeX equations ($...$, $$...$$), {{page}} expressions, and <!-- pagebreak -->.
 */
export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(`<div id="__root">${html}</div>`, 'text/html');
  const root = doc.getElementById('__root');
  if (!root) return '';

  const result = serializeChildren(root, { inPre: false, listDepth: 0 })
    .replace(/\u200B/g, '')
    .trim();
  return result.replace(/\n{3,}/g, '\n\n');
}

interface SerCtx {
  inPre: boolean;
  listDepth: number;
}

function serializeChildren(node: Node, ctx: SerCtx): string {
  let out = '';
  node.childNodes.forEach((child) => {
    out += serializeNode(child, ctx);
  });
  return out;
}

function hasCustomVisualStyle(el: HTMLElement): boolean {
  const s = el.style;
  return Boolean(
    el.getAttribute('align') ||
      el.getAttribute('data-align') ||
      el.getAttribute('bgcolor') ||
      el.getAttribute('data-bgcolor') ||
      el.getAttribute('border-color') ||
      el.getAttribute('border-radius') ||
      s.textAlign ||
      s.backgroundColor ||
      s.color ||
      (s.borderWidth && s.borderStyle !== 'none') ||
      s.borderColor ||
      s.borderRadius ||
      s.padding ||
      s.fontFamily ||
      s.fontSize
  );
}

function collectCleanStyleAttr(el: HTMLElement): string {
  const parts: string[] = [];
  const s = el.style;
  if (s.backgroundColor) parts.push(`background-color: ${s.backgroundColor}`);
  if (s.color) parts.push(`color: ${s.color}`);
  if (s.border) parts.push(`border: ${s.border}`);
  else if (s.borderColor || s.borderWidth) {
    parts.push(`border: ${s.borderWidth || '1.5px'} ${s.borderStyle || 'solid'} ${s.borderColor || 'currentColor'}`);
  }
  if (s.borderRadius) parts.push(`border-radius: ${s.borderRadius}`);
  if (s.padding) parts.push(`padding: ${s.padding}`);
  if (s.margin) parts.push(`margin: ${s.margin}`);
  if (s.fontFamily) parts.push(`font-family: ${s.fontFamily}`);
  if (s.fontSize) parts.push(`font-size: ${s.fontSize}`);
  if (s.fontWeight === '700' || s.fontWeight === 'bold') parts.push(`font-weight: bold`);
  if (s.fontStyle === 'italic') parts.push(`font-style: italic`);
  if (s.textDecoration && s.textDecoration !== 'none') parts.push(`text-decoration: ${s.textDecoration}`);
  if (s.width) parts.push(`width: ${s.width}`);
  return parts.join('; ');
}

function serializeNode(node: Node, ctx: SerCtx): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();

  // 1. Page Break Marker
  if (el.classList.contains('mark-page-break') || el.hasAttribute('data-page-break')) {
    return `\n\n<!-- pagebreak -->\n\n`;
  }

  // 2. LaTeX Block
  if (el.classList.contains('mark-latex-block') && el.hasAttribute('data-latex')) {
    const tex = el.getAttribute('data-latex') || '';
    return `\n\n$$\n${tex}\n$$\n\n`;
  }

  // 3. LaTeX Inline
  if (el.classList.contains('mark-latex-inline') && el.hasAttribute('data-latex')) {
    const tex = el.getAttribute('data-latex') || '';
    return `$${tex}$`;
  }

  // 4. Dynamic JS Page Field Chip
  if (el.classList.contains('mark-field-chip') && el.hasAttribute('data-expr')) {
    const expr = el.getAttribute('data-expr') || '';
    return `{{${expr}}}`;
  }

  // 4b. Custom <tab> spacer tag
  if (el.classList.contains('mark-tab') || el.hasAttribute('data-tab') || tag === 'TAB') {
    const count = el.getAttribute('data-tab-count') || el.getAttribute('count');
    const width = el.getAttribute('data-tab-width') || el.getAttribute('width');
    const attrs: string[] = [];
    if (count && Number(count) > 1) attrs.push(`count="${count}"`);
    if (width) attrs.push(`width="${width}"`);
    return attrs.length > 0 ? `<tab ${attrs.join(' ')}>` : '<tab>';
  }

  // 5. <font> tag or font-metadata element
  if (tag === 'FONT' || el.getAttribute('data-orig-tag') === 'font') {
    const attrs: string[] = [];
    const family = el.getAttribute('data-font-family') || el.getAttribute('family') || el.getAttribute('face') || el.style.fontFamily;
    const size = el.getAttribute('data-font-size') || el.getAttribute('size') || el.style.fontSize;
    const color = el.getAttribute('color') || el.style.color;
    const bgcolor = el.getAttribute('data-bgcolor') || el.getAttribute('bgcolor') || el.style.backgroundColor;
    const styleKeywords = el.getAttribute('data-font-style') || '';

    const derivedStyles: string[] = [];
    if (styleKeywords) {
      derivedStyles.push(styleKeywords);
    } else {
      if (el.style.fontWeight === '700' || el.style.fontWeight === 'bold') derivedStyles.push('bold');
      if (el.style.fontStyle === 'italic') derivedStyles.push('italic');
      if (el.style.textDecoration?.includes('underline')) derivedStyles.push('underline');
    }

    if (family) attrs.push(`family="${family.replace(/"/g, "'")}"`);
    if (size) attrs.push(`size="${size}"`);
    if (derivedStyles.length > 0) attrs.push(`style="${derivedStyles.join(' ')}"`);
    if (color) attrs.push(`color="${color}"`);
    if (bgcolor) attrs.push(`bgcolor="${bgcolor}"`);

    const inner = serializeChildren(el, ctx);
    return `<font ${attrs.join(' ')}>${inner}</font>`;
  }

  // 6. Line breaks & Horizontal rules
  if (tag === 'BR') return '\n';
  if (tag === 'HR') return '\n\n---\n\n';

  // 7. Headings
  if (/^H[1-6]$/.test(tag)) {
    const level = Number(tag.slice(1));
    const inner = serializeChildren(el, ctx).trim();
    if (!inner) return '';
    const align = el.getAttribute('align') || el.getAttribute('data-align') || el.style.textAlign;
    if (align || el.style.color || el.style.backgroundColor) {
      const attrs: string[] = [];
      if (align) attrs.push(`align="${align}"`);
      const css = collectCleanStyleAttr(el);
      if (css) attrs.push(`style="${css}"`);
      return `\n\n<${tag.toLowerCase()} ${attrs.join(' ')}>${inner}</${tag.toLowerCase()}>\n\n`;
    }
    return `\n\n${'#'.repeat(level)} ${inner}\n\n`;
  }

  // 8. Paragraphs & Divs & Center
  if (tag === 'CENTER') {
    const inner = serializeChildren(el, ctx).trim();
    return inner ? `\n\n<div align="center">\n\n${inner}\n\n</div>\n\n` : '';
  }

  if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') {
    const inner = serializeChildren(el, ctx).trim();
    if (!inner) return '';
    if (hasCustomVisualStyle(el) || el.getAttribute('class')) {
      const attrs: string[] = [];
      const align = el.getAttribute('align') || el.getAttribute('data-align') || el.style.textAlign;
      if (align) attrs.push(`align="${align}"`);
      const css = collectCleanStyleAttr(el);
      if (css) attrs.push(`style="${css}"`);
      const attrStr = attrs.length ? ' ' + attrs.join(' ') : '';
      return `\n\n<div${attrStr}>\n\n${inner}\n\n</div>\n\n`;
    }
    return `\n\n${inner}\n\n`;
  }

  if (tag === 'P') {
    const inner = serializeChildren(el, ctx).trim();
    if (!inner) return '\n\n';
    if (hasCustomVisualStyle(el)) {
      const attrs: string[] = [];
      const align = el.getAttribute('align') || el.getAttribute('data-align') || el.style.textAlign;
      if (align) attrs.push(`align="${align}"`);
      const css = collectCleanStyleAttr(el);
      if (css) attrs.push(`style="${css}"`);
      return `\n\n<p ${attrs.join(' ')}>${inner}</p>\n\n`;
    }
    return `\n\n${inner}\n\n`;
  }

  // 9. Inline formatting
  if (tag === 'STRONG' || tag === 'B') {
    const inner = serializeChildren(el, ctx);
    return inner.trim() ? `**${inner}**` : inner;
  }
  if (tag === 'EM' || tag === 'I') {
    const inner = serializeChildren(el, ctx);
    return inner.trim() ? `*${inner}*` : inner;
  }
  if (tag === 'U') {
    const inner = serializeChildren(el, ctx);
    return `<u>${inner}</u>`;
  }
  if (tag === 'S' || tag === 'DEL' || tag === 'STRIKE') {
    const inner = serializeChildren(el, ctx);
    return inner.trim() ? `~~${inner}~~` : inner;
  }
  if (tag === 'MARK') {
    const inner = serializeChildren(el, ctx);
    if (el.style.backgroundColor && el.style.backgroundColor !== 'rgb(254, 240, 138)') {
      return `<mark style="background-color: ${el.style.backgroundColor}">${inner}</mark>`;
    }
    return inner.trim() ? `==${inner}==` : inner;
  }
  if (tag === 'SUP' || tag === 'SUB' || tag === 'KBD') {
    return `<${tag.toLowerCase()}>${serializeChildren(el, ctx)}</${tag.toLowerCase()}>`;
  }
  if (tag === 'SVG') {
    return `\n\n${el.outerHTML}\n\n`;
  }
  if (tag === 'FIGURE') {
    return `\n\n${el.outerHTML}\n\n`;
  }
  if (tag === 'SPAN') {
    const inner = serializeChildren(el, ctx);
    if (hasCustomVisualStyle(el)) {
      const css = collectCleanStyleAttr(el);
      return css ? `<span style="${css}">${inner}</span>` : inner;
    }
    return inner;
  }

  // 10. Code & Pre
  if (tag === 'CODE' && !ctx.inPre) {
    return `\`${el.textContent || ''}\``;
  }
  if (tag === 'PRE') {
    const codeEl = el.querySelector('code');
    const langMatch = codeEl?.className.match(/language-([a-zA-Z0-9_-]+)/);
    const lang = langMatch ? langMatch[1] : '';
    const text = (codeEl ? codeEl.textContent : el.textContent) || '';
    return `\n\n\`\`\`${lang}\n${text.replace(/\n$/, '')}\n\`\`\`\n\n`;
  }

  // 11. Blockquotes
  if (tag === 'BLOCKQUOTE') {
    const inner = serializeChildren(el, ctx).trim();
    const lines = inner.split('\n').map((line) => (line.trim() ? `> ${line}` : '>'));
    return `\n\n${lines.join('\n')}\n\n`;
  }

  // 12. Lists
  if (tag === 'UL' || tag === 'OL') {
    let out = '\n';
    const items = Array.from(el.children).filter((c) => c.tagName === 'LI');
    items.forEach((li, index) => {
      const indent = '  '.repeat(ctx.listDepth);
      const checkbox = li.querySelector(':scope > input[type="checkbox"]') as HTMLInputElement | null;
      let prefix = tag === 'OL' ? `${index + 1}. ` : '- ';
      if (checkbox) {
        prefix = checkbox.checked ? '- [x] ' : '- [ ] ';
      }
      const cloned = li.cloneNode(true) as HTMLElement;
      const cb = cloned.querySelector(':scope > input[type="checkbox"]');
      if (cb) cb.remove();
      const liText = serializeChildren(cloned, { ...ctx, listDepth: ctx.listDepth + 1 }).trim();
      out += `${indent}${prefix}${liText}\n`;
    });
    return ctx.listDepth === 0 ? `\n${out}\n` : out;
  }

  // 13. Links & Images
  if (tag === 'A') {
    const href = el.getAttribute('href') || '#';
    const inner = serializeChildren(el, ctx);
    return `[${inner}](${href})`;
  }
  if (tag === 'IMG') {
    const src = el.getAttribute('src') || '';
    const alt = el.getAttribute('alt') || 'image';
    const align = el.getAttribute('align') || el.getAttribute('data-align');
    const width = el.getAttribute('width') || el.style.width;
    const rawStyleH = el.style.height && el.style.height !== 'auto' ? el.style.height : '';
    const height = el.getAttribute('height') || rawStyleH;
    if (align || width || height || el.style.borderRadius) {
      const attrs = [`src="${src}"`, `alt="${alt}"`];
      if (align) attrs.push(`align="${align}"`);
      if (width) attrs.push(`width="${width}"`);
      if (height) attrs.push(`height="${height}"`);
      if (el.style.borderRadius) attrs.push(`style="border-radius: ${el.style.borderRadius}"`);
      return `<img ${attrs.join(' ')} />`;
    }
    return `![${alt}](${src})`;
  }

  // 14. Tables
  if (tag === 'TABLE') {
    return serializeTable(el, ctx);
  }

  return serializeChildren(el, ctx);
}

function serializeTable(table: HTMLElement, ctx: SerCtx): string {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (rows.length === 0) return '';

  // If custom table styling or colspan/rowspan exists, preserve clean HTML table
  const hasRichAttrs =
    hasCustomVisualStyle(table) ||
    rows.some((r) =>
      Array.from(r.children).some(
        (c) => c.hasAttribute('colspan') || c.hasAttribute('rowspan') || hasCustomVisualStyle(c as HTMLElement)
      )
    );

  if (hasRichAttrs) {
    return `\n\n${table.outerHTML}\n\n`;
  }

  const matrix = rows.map((row) =>
    Array.from(row.children).map((cell) =>
      serializeChildren(cell, ctx).replace(/\n+/g, ' ').trim()
    )
  );
  const colCount = Math.max(...matrix.map((r) => r.length));
  if (colCount === 0) return '';

  const padRow = (r: string[]) => {
    const padded = [...r];
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  const header = padRow(matrix[0]);
  const separator = `| ${Array(colCount).fill('---').join(' | ')} |`;
  const body = matrix.slice(1).map(padRow).join('\n');

  return `\n\n${header}\n${separator}${body ? '\n' + body : ''}\n\n`;
}
