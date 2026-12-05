import type { HeaderFooterConfig, MarkProject, PageConfig } from '../types/document';

export interface AICopilotResult {
  nextContent: string;
  pageConfigPatch?: Partial<PageConfig>;
  headerPatch?: Partial<HeaderFooterConfig>;
  footerPatch?: Partial<HeaderFooterConfig>;
  nextTitle?: string;
  changesSummary: string[];
  usedProvider: 'offline' | 'llm';
}

export interface AICopilotLLMConfig {
  endpoint: string;
  apiKey: string;
  model: string;
  useCustomLlm: boolean;
}

const AI_COPILOT_CFG_KEY = 'mark_ai_copilot_cfg_v1';

export function loadAICopilotConfig(): AICopilotLLMConfig {
  try {
    const raw = localStorage.getItem(AI_COPILOT_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AICopilotLLMConfig>;
      return {
        endpoint: parsed.endpoint || 'https://api.openai.com/v1/chat/completions',
        apiKey: parsed.apiKey || '',
        model: parsed.model || 'gpt-4o-mini',
        useCustomLlm: Boolean(parsed.useCustomLlm),
      };
    }
  } catch {
    // ignore
  }
  return {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: '',
    model: 'gpt-4o-mini',
    useCustomLlm: false,
  };
}

export function saveAICopilotConfig(cfg: AICopilotLLMConfig): void {
  try {
    localStorage.setItem(AI_COPILOT_CFG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function cleanBasicMarkdown(raw: string): { text: string; summary: string[] } {
  const summary: string[] = [];
  let text = raw.replace(/\r\n/g, '\n');

  // Remove trailing spaces on lines except Markdown hard spaces
  const trimmedLines = text
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n');
  if (trimmedLines !== text) {
    text = trimmedLines;
    summary.push('Cleaned trailing whitespace across lines');
  }

  // Fix missing space after # headings (#Heading -> # Heading)
  const fixedHeadings = text.replace(/^(#{1,6})([^\s#])/gm, '$1 $2');
  if (fixedHeadings !== text) {
    text = fixedHeadings;
    summary.push('Fixed spacing in Markdown headings');
  }

  // Fix bullet dashes missing space (-Item -> - Item), excluding --- hrs and <!-- comments
  const fixedBullets = text.replace(/^(\s*)-([^\s\-<])/gm, '$1- $2');
  if (fixedBullets !== text) {
    text = fixedBullets;
    summary.push('Normalized list item spacing');
  }

  // Collapse 3+ consecutive blank lines cleanly
  const collapsed = text.replace(/\n{3,}/g, '\n\n').trim();
  if (collapsed !== text.trim()) {
    summary.push('Normalized vertical spacing between blocks');
  }
  text = collapsed;

  return { text, summary };
}

function addBalancedPageBreaks(raw: string, beforeEveryH2 = false): { text: string; count: number } {
  // Normalize existing markers first
  const cleanRaw = raw
    .replace(/(?:\n\s*<!--\s*pagebreak\s*-->\s*\n){2,}/gi, '\n\n<!-- pagebreak -->\n\n')
    .trim();

  const lines = cleanRaw.split('\n');
  const out: string[] = [];
  let linesSinceBreak = 0;
  let wordsSinceBreak = 0;
  let breaksAdded = 0;
  let seenFirstHeading = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isExistingBreak = /<!--\s*pagebreak\s*-->|\\pagebreak|\\newpage/i.test(line);

    if (isExistingBreak) {
      out.push('<!-- pagebreak -->');
      linesSinceBreak = 0;
      wordsSinceBreak = 0;
      continue;
    }

    const isH2 = /^##\s+/.test(line);
    const isH1 = /^#\s+/.test(line);
    const prevWasBreak = out.length > 0 && /<!--\s*pagebreak\s*-->/.test(out[out.length - 1]);

    if (
      !prevWasBreak &&
      out.length > 3 &&
      ((beforeEveryH2 && isH2) ||
        (isH2 && seenFirstHeading && (wordsSinceBreak >= 140 || linesSinceBreak >= 18)) ||
        (isH1 && linesSinceBreak >= 10) ||
        linesSinceBreak >= 42)
    ) {
      out.push('', '<!-- pagebreak -->', '');
      linesSinceBreak = 0;
      wordsSinceBreak = 0;
      breaksAdded++;
    }

    if (isH1 || isH2) seenFirstHeading = true;

    out.push(line);
    linesSinceBreak += 1;
    wordsSinceBreak += line.trim() ? line.trim().split(/\s+/).length : 0;
  }

  return {
    text: out.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    count: breaksAdded,
  };
}

function wrapCalloutLines(raw: string): { text: string; wrapped: number } {
  let wrapped = 0;
  const lines = raw.split('\n');
  const out: string[] = [];
  let inCode = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(```|~~~)/.test(line.trim())) {
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode || /<div|<p\b/i.test(line)) {
      out.push(line);
      continue;
    }

    const match = line.match(/^(Note|Tip|Important|Summary|Key Takeaway|Warning|Caution):\s+(.+)$/i);
    if (match) {
      const label = match[1];
      const body = match[2];
      const isWarn = /warning|caution/i.test(label);
      const bg = isWarn ? '#FEF3C7' : '#ECFDF5';
      const border = isWarn ? '#D97706' : '#10B981';
      out.push(
        `<div bgcolor="${bg}" border-color="${border}" border-radius="8px" padding="12px">\n  <strong>${label}:</strong> ${body}\n</div>`
      );
      wrapped++;
    } else {
      out.push(line);
    }
  }

  return { text: out.join('\n'), wrapped };
}

function promoteCoverHeader(raw: string, title: string): { text: string; addedBanner: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) {
    const safeTitle = title && title !== 'Untitled Document' ? title : 'Document Title';
    return {
      text: `<div align="center" bgcolor="#F5F2EB" border-color="#14532D" border-radius="10px" padding="16px">\n  <font family="Georgia" size="20pt" style="bold" color="#14532D">${safeTitle}</font>\n  <p align="center"><font family="Arial" size="10.5pt" color="#5C584F">Prepared in Mark · Page {{page}} of {{totalPages}}</font></p>\n</div>\n\n## Overview\n\nBegin writing your structured content here.`,
      addedBanner: true,
    };
  }

  // If document already begins with a styled div or center tag, keep it intact
  if (/^<div\b|^<center\b/i.test(trimmed)) {
    return { text: raw, addedBanner: false };
  }

  const lines = trimmed.split('\n');
  const firstH1 = lines[0]?.match(/^#\s+(.+)$/);
  if (firstH1) {
    const headingText = firstH1[1].trim();
    const secondH2 = lines[1]?.match(/^##\s+(.+)$/);
    const subLine = secondH2
      ? `\n  <p align="center"><font family="Arial" size="11pt" style="italic" color="#5C584F">${secondH2[1].trim()}</font></p>`
      : '';
    const restStart = secondH2 ? 2 : 1;
    const banner = `<div align="center" bgcolor="#F5F2EB" border-color="#14532D" border-radius="10px" padding="16px">\n  <font family="Georgia" size="20pt" style="bold" color="#14532D">${headingText}</font>${subLine}\n</div>`;
    return {
      text: `${banner}\n\n${lines.slice(restStart).join('\n').trim()}`.trim(),
      addedBanner: true,
    };
  }

  return { text: raw, addedBanner: false };
}

function buildTableOfContents(raw: string): string {
  const headings: { level: number; text: string }[] = [];
  for (const line of raw.split('\n')) {
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      headings.push({ level: m[1].length, text: m[2].trim() });
    }
  }
  if (headings.length === 0) return '';
  const items = headings
    .map((h) => `${'  '.repeat(Math.max(0, h.level - 1))}- ${h.text}`)
    .join('\n');
  return `<div bgcolor="#FAF8F3" border-color="#D6CFC1" border-radius="8px" padding="14px">\n  <strong>Table of Contents</strong>\n\n${items}\n</div>`;
}

function convertBulletsToTable(raw: string): { text: string; converted: boolean } {
  // Finds blocks of `- Key: Value` bullets and formats as a clean 2-column Markdown table
  const lines = raw.split('\n');
  const out: string[] = [];
  let buffer: [string, string][] = [];
  let converted = false;

  const flush = () => {
    if (buffer.length >= 2) {
      out.push('| Item | Details |', '| :--- | :--- |');
      buffer.forEach(([k, v]) => out.push(`| ${k} | ${v} |`));
      converted = true;
    } else {
      buffer.forEach(([k, v]) => out.push(`- ${k}: ${v}`));
    }
    buffer = [];
  };

  for (const line of lines) {
    const m = line.match(/^\s*[-*]\s+([^:\n]+?):\s+(.+)$/);
    if (m) {
      buffer.push([m[1].trim(), m[2].trim()]);
    } else {
      flush();
      out.push(line);
    }
  }
  flush();
  return { text: out.join('\n'), converted };
}

function numberMarkdownHeadings(raw: string): { text: string; count: number } {
  let h2 = 0;
  let h3 = 0;
  let count = 0;
  const lines = raw.split('\n').map((line) => {
    const m2 = line.match(/^##\s+(?:\d+\.\s+)?(.+)$/);
    if (m2) {
      h2 += 1;
      h3 = 0;
      count++;
      return `## ${h2}. ${m2[1].trim()}`;
    }
    const m3 = line.match(/^###\s+(?:\d+\.\d+\s+)?(.+)$/);
    if (m3) {
      h3 += 1;
      count++;
      return `### ${h2 || 1}.${h3} ${m3[1].trim()}`;
    }
    return line;
  });
  return { text: lines.join('\n'), count };
}

export function enhanceDocumentOffline(
  content: string,
  title: string
): AICopilotResult {
  const changes: string[] = [];
  let working = content;

  // 1. Clean formatting & whitespace
  const cleaned = cleanBasicMarkdown(working);
  working = cleaned.text;
  changes.push(...cleaned.summary);

  // 2. Promote top title into styled header block
  const banner = promoteCoverHeader(working, title);
  working = banner.text;
  if (banner.addedBanner) {
    changes.push('Added styled executive header banner');
  }

  // 3. Convert Key-prefix callouts (Note:, Tip:, Summary:) into styled CSS boxes
  const callouts = wrapCalloutLines(working);
  working = callouts.text;
  if (callouts.wrapped > 0) {
    changes.push(`Styled ${callouts.wrapped} callout note${callouts.wrapped > 1 ? 's' : ''} as CSS boxes`);
  }

  // 4. Wrap standalone display $$ blocks with blank spacing and clean breaks
  const spacedMath = working.replace(/([^\n])\n(\$\$)/g, '$1\n\n$2').replace(/(\$\$)\n([^\n])/g, '$1\n\n$2');
  if (spacedMath !== working) {
    working = spacedMath;
    changes.push('Improved vertical spacing around display math blocks');
  }

  // 5. Add balanced manual page breaks before major sections
  const paginated = addBalancedPageBreaks(working, false);
  working = paginated.text;
  if (paginated.count > 0) {
    changes.push(`Inserted ${paginated.count} balanced page break${paginated.count > 1 ? 's' : ''}`);
  }

  if (changes.length === 0) {
    changes.push('Document structure is already cleanly formatted');
  }

  return {
    nextContent: working,
    changesSummary: changes,
    usedProvider: 'offline',
  };
}

export function runCopilotCommandOffline(
  instruction: string,
  project: MarkProject,
  selectionOnlyText?: string
): AICopilotResult {
  const cmd = instruction.trim();
  const lower = cmd.toLowerCase();
  const targetText = selectionOnlyText !== undefined ? selectionOnlyText : project.content;
  const changes: string[] = [];
  let nextContent = targetText;
  let pageConfigPatch: Partial<PageConfig> | undefined;
  let footerPatch: Partial<HeaderFooterConfig> | undefined;
  let nextTitle: string | undefined;

  // 1. Full Document Enhancement
  if (/enhance|polish|beautify|fix layout|fix styling|make (it |this )?(look )?(good|better|nice|professional|clean)/i.test(lower)) {
    return enhanceDocumentOffline(targetText, project.title);
  }

  // 2. Page Breaks
  if (/remove page ?breaks?|clear page ?breaks?/i.test(lower)) {
    nextContent = targetText.replace(/\n*<!--\s*pagebreak\s*-->\n*/gi, '\n\n').replace(/\n*\\(pagebreak|newpage)\n*/gi, '\n\n').trim();
    changes.push('Removed all manual page breaks');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }
  if (/page ?break|paginate|split pages?/i.test(lower)) {
    const beforeEvery = /every|each|all/i.test(lower);
    const res = addBalancedPageBreaks(targetText, beforeEvery || true);
    nextContent = res.text;
    changes.push(
      res.count > 0
        ? `Added ${res.count} page break${res.count > 1 ? 's' : ''} before major sections`
        : 'Sections already have clean page breaks'
    );
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 3. Table of Contents
  if (/table of contents|\btoc\b|index/i.test(lower)) {
    const toc = buildTableOfContents(targetText);
    if (toc) {
      nextContent = `${toc}\n\n${targetText}`;
      changes.push('Generated Table of Contents from document headings');
    } else {
      changes.push('No # headings found to build a Table of Contents');
    }
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 4. Summarize / Executive Summary
  if (/summar(y|ize)|tl;?dr/i.test(lower)) {
    const headings = targetText
      .split('\n')
      .map((l) => l.match(/^#{1,3}\s+(.+)$/)?.[1]?.trim())
      .filter((x): x is string => Boolean(x));
    const wordCount = targetText.trim().split(/\s+/).filter(Boolean).length;
    const bullets = headings.length > 0
      ? headings.slice(0, 6).map((h) => `- ${h}`).join('\n')
      : `- Document length: ${wordCount} words`;
    const summaryBox = `<div bgcolor="#ECFDF5" border-color="#14532D" border-radius="10px" padding="14px">\n  <strong>Executive Summary</strong> (${wordCount} words)\n\n${bullets}\n</div>\n\n`;
    nextContent = summaryBox + targetText;
    changes.push('Inserted styled Executive Summary callout box at the top');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 5. Academic Format Preset
  if (/academic|research|paper|thesis/i.test(lower)) {
    const banner = promoteCoverHeader(targetText, project.title);
    const numbered = numberMarkdownHeadings(banner.text);
    const broken = addBalancedPageBreaks(numbered.text, false);
    nextContent = broken.text;
    pageConfigPatch = {
      defaultFontFamily: "'Newsreader', Georgia, serif",
      defaultFontSizePt: 11,
      lineHeight: 1.65,
    };
    changes.push('Applied Academic Paper typography (Newsreader 11pt, 1.65 line height)');
    if (numbered.count > 0) changes.push(`Numbered ${numbered.count} headings`);
    if (broken.count > 0) changes.push(`Inserted ${broken.count} section page breaks`);
    return { nextContent, pageConfigPatch, changesSummary: changes, usedProvider: 'offline' };
  }

  // 6. Number Headings
  if (/number (the )?(sections|headings)|add numbers/i.test(lower)) {
    const res = numberMarkdownHeadings(targetText);
    nextContent = res.text;
    changes.push(`Numbered ${res.count} headings sequentially`);
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 7. Convert Bullets -> Table
  if (/table|convert.*table/i.test(lower)) {
    const res = convertBulletsToTable(targetText);
    if (res.converted) {
      nextContent = res.text;
      changes.push('Converted key-value bullet items into a Markdown table');
    } else {
      nextContent = `${targetText}\n\n| Column 1 | Column 2 | Column 3 |\n| :--- | :---: | ---: |\n| Item A | Value 1 | Notes |\n| Item B | Value 2 | Notes |\n`;
      changes.push('Appended a formatted Markdown comparison table');
    }
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 8. Center / Alignment / Callout
  if (/center/i.test(lower) && selectionOnlyText) {
    nextContent = `<div align="center">\n\n${targetText}\n\n</div>`;
    changes.push('Centered selected content');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }
  if (/box|callout|highlight block/i.test(lower)) {
    nextContent = `<div bgcolor="#F5F2EB" border-color="#14532D" border-radius="10px" padding="14px">\n  ${targetText || 'Callout content'}\n</div>`;
    changes.push('Wrapped content in a styled Callout Box');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 9. Text Case
  if (/uppercase|all caps/i.test(lower)) {
    nextContent = targetText.toUpperCase();
    changes.push('Converted text to UPPERCASE');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }
  if (/lowercase/i.test(lower)) {
    nextContent = targetText.toLowerCase();
    changes.push('Converted text to lowercase');
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  // 10. Page Setup & Footer Directives
  if (/letter size/i.test(lower)) {
    pageConfigPatch = { ...(pageConfigPatch || {}), size: 'Letter' };
    changes.push('Changed page size to US Letter');
  } else if (/\ba4\b/i.test(lower)) {
    pageConfigPatch = { ...(pageConfigPatch || {}), size: 'A4' };
    changes.push('Changed page size to A4');
  }
  if (/landscape/i.test(lower)) {
    pageConfigPatch = { ...(pageConfigPatch || {}), orientation: 'landscape' };
    changes.push('Switched orientation to Landscape');
  } else if (/portrait/i.test(lower)) {
    pageConfigPatch = { ...(pageConfigPatch || {}), orientation: 'portrait' };
    changes.push('Switched orientation to Portrait');
  }
  if (/disable footer|remove footer|hide footer/i.test(lower)) {
    footerPatch = { enabled: false };
    changes.push('Disabled page footer');
  }
  if (pageConfigPatch || footerPatch) {
    return { nextContent, pageConfigPatch, footerPatch, changesSummary: changes, usedProvider: 'offline' };
  }

  // 11. Font / Title changes
  const fontMatch = cmd.match(/\bfont\s+(?:to\s+)?([a-zA-Z ]{3,25})/i);
  if (fontMatch) {
    const fName = fontMatch[1].trim();
    pageConfigPatch = { defaultFontFamily: fName };
    changes.push(`Updated base document font to ${fName}`);
    return { nextContent, pageConfigPatch, changesSummary: changes, usedProvider: 'offline' };
  }
  const titleMatch = cmd.match(/(?:rename|change title|set title)\s+(?:to\s+)?["']?([^"'\n]+)["']?/i);
  if (titleMatch) {
    nextTitle = titleMatch[1].trim();
    changes.push(`Renamed document to "${nextTitle}"`);
    return { nextContent, nextTitle, changesSummary: changes, usedProvider: 'offline' };
  }

  // 12. Fallback: clean + enhance OR append requested section scaffold
  if (/add|create|write|insert/i.test(lower)) {
    const cleanTopic = cmd.replace(/^(please\s+)?(add|create|write|insert)\s+(a|an|some)?\s*/i, '').trim() || 'New Section';
    const heading = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
    const addition = `\n\n## ${heading}\n\n<div bgcolor="#FAF8F3" border-color="#14532D" border-radius="8px" padding="12px">\n  <strong>${heading}:</strong> Draft structured points or paste data below.\n</div>\n\n- Key point 1\n- Key point 2\n- Key point 3\n`;
    nextContent = `${targetText.trim()}${addition}`.trim();
    changes.push(`Added structured section "${heading}"`);
    return { nextContent, changesSummary: changes, usedProvider: 'offline' };
  }

  return enhanceDocumentOffline(targetText, project.title);
}

export async function runCopilotWithLLM(
  instruction: string,
  project: MarkProject,
  cfg: AICopilotLLMConfig,
  selectionOnlyText?: string
): Promise<AICopilotResult> {
  const scopeText = selectionOnlyText !== undefined ? selectionOnlyText : project.content;
  const systemPrompt = [
    'You are Mark AI Document Copilot inside Mark (a paginated Markdown + HTML + KaTeX word processor).',
    'Supported formatting: GFM Markdown with single-line breaks, <div align="center" bgcolor="#..." border-color="#..." border-radius="10px" padding="14px">, <font family="..." size="...pt" style="bold italic">, <kbd>...</kbd>, KaTeX math ($...$ and $$...$$), dynamic tokens {{page}} / {{totalPages}}, and explicit page breaks using <!-- pagebreak -->.',
    'Modify or enhance ONLY the document text per the user instruction.',
    'Return ONLY the updated Markdown/HTML document content with no surrounding markdown code fences unless the document itself uses code blocks.',
  ].join('\n');

  const resp = await fetch(cfg.endpoint.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cfg.apiKey.trim() ? { Authorization: `Bearer ${cfg.apiKey.trim()}` } : {}),
    },
    body: JSON.stringify({
      model: cfg.model.trim() || 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Document Title: ${project.title}\nInstruction: ${instruction}\n\n--- DOCUMENT CONTENT ---\n${scopeText}`,
        },
      ],
    }),
  });

  if (!resp.ok) {
    throw new Error(`LLM HTTP ${resp.status}`);
  }
  const data = await resp.json();
  let output: string = data?.choices?.[0]?.message?.content || '';
  if (!output.trim()) {
    throw new Error('Empty response returned by LLM endpoint');
  }
  // Strip accidental top-level markdown wrapper fence if LLM wrapped everything
  output = output.replace(/^```(?:markdown|md|html)?\n([\s\S]*?)\n```$/i, '$1').trim();

  return {
    nextContent: output,
    changesSummary: [`Applied AI model edit (${cfg.model || 'LLM'})`],
    usedProvider: 'llm',
  };
}
