export interface TextMatchSpan {
  start: number;
  end: number;
}

interface TextSegmentNode {
  node: Text;
  start: number;
  end: number;
}

interface CssHighlightRegistry {
  set: (name: string, highlight: unknown) => void;
  delete: (name: string) => void;
}

const FIND_ALL_KEY = 'mark-find-all';
const FIND_ACTIVE_KEY = 'mark-find-active';
const BLOCK_SELECTOR = 'p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre,figcaption,dt,dd,div';

/**
 * Finds all non-overlapping character ranges of `query` inside `text`.
 */
export function findTextIndices(
  text: string,
  query: string,
  caseSensitive = false
): TextMatchSpan[] {
  if (!query) return [];
  const haystack = caseSensitive ? text : text.toLocaleLowerCase();
  const needle = caseSensitive ? query : query.toLocaleLowerCase();
  if (!needle) return [];

  const spans: TextMatchSpan[] = [];
  let fromIndex = 0;
  while (fromIndex <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, fromIndex);
    if (idx === -1) break;
    spans.push({ start: idx, end: idx + needle.length });
    fromIndex = idx + Math.max(1, needle.length);
  }
  return spans;
}

/**
 * Collects live DOM `Range` objects for every match of `query` inside `.doc-content`
 * elements under `containerEl`, preserving inline formatting spans and skipping hidden KaTeX MathML.
 */
export function collectDomFindRanges(
  containerEl: HTMLElement | null,
  query: string,
  caseSensitive = false
): Range[] {
  if (!containerEl || !query) return [];

  const docRoots = Array.from(containerEl.querySelectorAll('.doc-content')) as HTMLElement[];
  if (docRoots.length === 0) return [];

  const ranges: Range[] = [];
  for (const root of docRoots) {
    const segments: TextSegmentNode[][] = [];
    let currentSegment: TextSegmentNode[] = [];
    let currentBlock: Element | null = null;
    let cursor = 0;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();
    while (currentNode) {
      const textNode = currentNode as Text;
      const parentEl = textNode.parentElement;
      if (parentEl && !parentEl.closest('.katex-mathml') && textNode.data.length > 0) {
        const blockEl = parentEl.closest(BLOCK_SELECTOR) || root;
        if (currentBlock !== blockEl && currentSegment.length > 0) {
          segments.push(currentSegment);
          currentSegment = [];
          cursor = 0;
        }
        currentBlock = blockEl;
        const len = textNode.data.length;
        currentSegment.push({ node: textNode, start: cursor, end: cursor + len });
        cursor += len;
      }
      currentNode = walker.nextNode();
    }
    if (currentSegment.length > 0) {
      segments.push(currentSegment);
    }

    for (const seg of segments) {
      const segText = seg.map((item) => item.node.data).join('');
      const spans = findTextIndices(segText, query, caseSensitive);
      for (const span of spans) {
        const range = buildRangeFromSegment(seg, span.start, span.end);
        if (range) ranges.push(range);
      }
    }
  }
  return ranges;
}

function buildRangeFromSegment(
  seg: TextSegmentNode[],
  matchStart: number,
  matchEnd: number
): Range | null {
  let startNode: Text | null = null;
  let startOffset = 0;
  let endNode: Text | null = null;
  let endOffset = 0;

  for (const item of seg) {
    if (!startNode && matchStart >= item.start && matchStart <= item.end) {
      startNode = item.node;
      startOffset = matchStart - item.start;
    }
    if (matchEnd >= item.start && matchEnd <= item.end) {
      endNode = item.node;
      endOffset = matchEnd - item.start;
      break;
    }
  }
  if (!startNode || !endNode) return null;

  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  return range;
}

function getCssHighlights(): CssHighlightRegistry | null {
  if (typeof CSS === 'undefined') return null;
  const cssAny = CSS as unknown as { highlights?: CssHighlightRegistry };
  return cssAny.highlights ?? null;
}

/**
 * Registers CSS Custom Highlights (`mark-find-all` and `mark-find-active`) without mutating DOM nodes.
 */
export function applyCssFindHighlights(ranges: Range[], activeIndex: number): void {
  const registry = getCssHighlights();
  const HighlightCtor = (globalThis as unknown as {
    Highlight?: new (...rangeList: Range[]) => unknown;
  }).Highlight;
  if (!registry || !HighlightCtor) return;

  registry.delete(FIND_ALL_KEY);
  registry.delete(FIND_ACTIVE_KEY);
  if (ranges.length === 0) return;

  const safeIdx = Math.max(0, Math.min(activeIndex, ranges.length - 1));
  const passiveRanges = ranges.filter((_, idx) => idx !== safeIdx);
  if (passiveRanges.length > 0) {
    registry.set(FIND_ALL_KEY, new HighlightCtor(...passiveRanges));
  }
  registry.set(FIND_ACTIVE_KEY, new HighlightCtor(ranges[safeIdx]));
}

export function clearCssFindHighlights(): void {
  const registry = getCssHighlights();
  if (!registry) return;
  registry.delete(FIND_ALL_KEY);
  registry.delete(FIND_ACTIVE_KEY);
}

/**
 * Scrolls the enclosing `.desk-scroller` container so `range` is comfortably centered in view.
 */
export function scrollFindRangeIntoView(range: Range): void {
  const el =
    range.startContainer.nodeType === Node.ELEMENT_NODE
      ? (range.startContainer as HTMLElement)
      : range.startContainer.parentElement;
  if (!el) return;

  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const scroller = el.closest('.desk-scroller') as HTMLElement | null;
  if (!scroller) {
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    return;
  }

  const box = scroller.getBoundingClientRect();
  if (rect.top < box.top + 56 || rect.bottom > box.bottom - 56) {
    const delta = rect.top - box.top - box.height * 0.35;
    scroller.scrollBy({ top: delta, behavior: 'smooth' });
  }
}

export function isRangeEditable(range: Range): boolean {
  const startEl = range.startContainer.parentElement;
  const endEl = range.endContainer.parentElement;
  if (!startEl || !endEl) return false;
  if (startEl.closest('[contenteditable="false"]') || endEl.closest('[contenteditable="false"]')) {
    return false;
  }
  return Boolean(startEl.closest('[contenteditable="true"]'));
}

export function replaceDomRangeText(range: Range, replacement: string): boolean {
  if (!isRangeEditable(range)) return false;
  range.deleteContents();
  if (replacement) {
    range.insertNode(document.createTextNode(replacement));
  }
  return true;
}
