export interface ExpressionContext {
  page: number;
  currentPage: number;
  totalPages: number;
  title: string;
  wordCount: number;
  date: string;
  time: string;
  year: number;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'str'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'punct'; value: string };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(expr[i + 1] ?? ''))) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      tokens.push({ type: 'num', value: Number(numStr) });
      continue;
    }
    // Strings
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      i++;
      let str = '';
      while (i < expr.length && expr[i] !== quote) {
        if (expr[i] === '\\' && i + 1 < expr.length) {
          i++;
          const esc = expr[i++];
          str += esc === 'n' ? '\n' : esc === 't' ? '\t' : esc;
        } else {
          str += expr[i++];
        }
      }
      i++; // closing quote
      tokens.push({ type: 'str', value: str });
      continue;
    }
    // Identifiers
    if (/[a-zA-Z_$]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z0-9_$]/.test(expr[i])) {
        ident += expr[i++];
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    // Multi-char operators
    const three = expr.slice(i, i + 3);
    if (three === '===' || three === '!==') {
      tokens.push({ type: 'op', value: three });
      i += 3;
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/%<>!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if ('?:(),.'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected token "${ch}"`);
  }
  return tokens;
}

type EvalValue = string | number | boolean | null | undefined;

export function evaluatePageExpression(rawExpr: string, ctx: ExpressionContext): string {
  const expr = rawExpr.trim();
  if (!expr) return '';

  const env: Record<string, EvalValue> = {
    page: ctx.page,
    currentPage: ctx.currentPage,
    pageNumber: ctx.page,
    totalPages: ctx.totalPages,
    pages: ctx.totalPages,
    allPages: ctx.totalPages,
    title: ctx.title,
    wordCount: ctx.wordCount,
    date: ctx.date,
    time: ctx.time,
    year: ctx.year,
    true: true,
    false: false,
    null: null,
  };

  const funcs: Record<string, (...args: EvalValue[]) => EvalValue> = {
    getPageNumber: () => ctx.page,
    pageNumber: () => ctx.page,
    getCurrentPage: () => ctx.page,
    getTotalPages: () => ctx.totalPages,
    totalPages: () => ctx.totalPages,
    padZero: (n, len = 2) => String(n ?? '').padStart(Number(len) || 2, '0'),
    upper: (s) => String(s ?? '').toUpperCase(),
    lower: (s) => String(s ?? '').toLowerCase(),
    roman: (n) => toRoman(Number(n) || ctx.page),
    alpha: (n) => toAlpha(Number(n) || ctx.page),
  };

  try {
    const tokens = tokenize(expr);
    let pos = 0;

    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token | undefined => tokens[pos++];

    function parseTernary(): EvalValue {
      const cond = parseOr();
      if (peek()?.type === 'punct' && peek()?.value === '?') {
        consume();
        const whenTrue = parseTernary();
        if (peek()?.type === 'punct' && peek()?.value === ':') {
          consume();
          const whenFalse = parseTernary();
          return cond ? whenTrue : whenFalse;
        }
        throw new Error('Expected : in ternary');
      }
      return cond;
    }

    function parseOr(): EvalValue {
      let left = parseAnd();
      while (peek()?.type === 'op' && peek()?.value === '||') {
        consume();
        const right = parseAnd();
        left = left || right;
      }
      return left;
    }

    function parseAnd(): EvalValue {
      let left = parseEquality();
      while (peek()?.type === 'op' && peek()?.value === '&&') {
        consume();
        const right = parseEquality();
        left = left && right;
      }
      return left;
    }

    function parseEquality(): EvalValue {
      let left = parseComparison();
      while (
        peek()?.type === 'op' &&
        ['==', '===', '!=', '!=='].includes(String(peek()?.value))
      ) {
        const op = String(consume()!.value);
        const right = parseComparison();
        if (op === '===') left = left === right;
        else if (op === '==') left = left == right;
        else if (op === '!==') left = left !== right;
        else left = left != right;
      }
      return left;
    }

    function parseComparison(): EvalValue {
      let left = parseAdditive();
      while (
        peek()?.type === 'op' &&
        ['<', '<=', '>', '>='].includes(String(peek()?.value))
      ) {
        const op = String(consume()!.value);
        const right = parseAdditive();
        const l = Number(left);
        const r = Number(right);
        if (op === '<') left = l < r;
        else if (op === '<=') left = l <= r;
        else if (op === '>') left = l > r;
        else left = l >= r;
      }
      return left;
    }

    function parseAdditive(): EvalValue {
      let left = parseMultiplicative();
      while (peek()?.type === 'op' && (peek()?.value === '+' || peek()?.value === '-')) {
        const op = String(consume()!.value);
        const right = parseMultiplicative();
        if (op === '+') {
          if (typeof left === 'string' || typeof right === 'string') {
            left = String(left ?? '') + String(right ?? '');
          } else {
            left = Number(left ?? 0) + Number(right ?? 0);
          }
        } else {
          left = Number(left ?? 0) - Number(right ?? 0);
        }
      }
      return left;
    }

    function parseMultiplicative(): EvalValue {
      let left = parseUnary();
      while (
        peek()?.type === 'op' &&
        (peek()?.value === '*' || peek()?.value === '/' || peek()?.value === '%')
      ) {
        const op = String(consume()!.value);
        const right = parseUnary();
        const l = Number(left ?? 0);
        const r = Number(right ?? 0);
        if (op === '*') left = l * r;
        else if (op === '/') left = r === 0 ? 0 : l / r;
        else left = r === 0 ? 0 : l % r;
      }
      return left;
    }

    function parseUnary(): EvalValue {
      if (peek()?.type === 'op' && (peek()?.value === '!' || peek()?.value === '-')) {
        const op = String(consume()!.value);
        const val = parseUnary();
        return op === '!' ? !val : -Number(val ?? 0);
      }
      return parsePrimary();
    }

    function parsePrimary(): EvalValue {
      const t = peek();
      if (!t) return '';
      if (t.type === 'num' || t.type === 'str') {
        consume();
        return t.value;
      }
      if (t.type === 'punct' && t.value === '(') {
        consume();
        const v = parseTernary();
        if (peek()?.type === 'punct' && peek()?.value === ')') {
          consume();
        }
        return v;
      }
      if (t.type === 'ident') {
        consume();
        const name = t.value;
        // Function call
        if (peek()?.type === 'punct' && peek()?.value === '(') {
          consume();
          const args: EvalValue[] = [];
          while (peek() && !(peek()?.type === 'punct' && peek()?.value === ')')) {
            args.push(parseTernary());
            if (peek()?.type === 'punct' && peek()?.value === ',') {
              consume();
            }
          }
          if (peek()?.type === 'punct' && peek()?.value === ')') {
            consume();
          }
          const fn = funcs[name];
          return fn ? fn(...args) : '';
        }
        if (name in env) return env[name];
        return '';
      }
      consume();
      return '';
    }

    const result = parseTernary();
    return result === null || result === undefined ? '' : String(result);
  } catch {
    return `{{${expr}}}`;
  }
}

export function resolveTemplateString(text: string, ctx: ExpressionContext): string {
  return text.replace(/\{\{([\s\S]*?)\}\}/g, (_match, expr: string) =>
    evaluatePageExpression(expr, ctx)
  );
}

function toRoman(num: number): string {
  if (num <= 0) return String(num);
  const map: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function toAlpha(num: number): string {
  if (num <= 0) return String(num);
  let n = Math.floor(num);
  let out = '';
  while (n > 0) {
    n--;
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}
