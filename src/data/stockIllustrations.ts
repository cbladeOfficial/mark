export interface VectorAsset {
  id: string;
  title: string;
  category: 'illustration' | 'clipart';
  tags: string[];
  viewBox: string;
  renderSvg: (accent: string, secondary: string) => string;
}

export const VECTOR_ASSETS: VectorAsset[] = [
  {
    id: 'illus-analytics',
    title: 'Growth & Analytics Chart',
    category: 'illustration',
    tags: ['chart', 'graph', 'data', 'business', 'report'],
    viewBox: '0 0 240 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect x="8" y="8" width="224" height="144" rx="12" fill="#F8F7F4" stroke="${accent}" stroke-width="2"/>
  <line x1="32" y1="126" x2="212" y2="126" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="32" y1="32" x2="32" y2="126" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="48" y="88" width="24" height="38" rx="4" fill="${accent}" opacity="0.45"/>
  <rect x="84" y="68" width="24" height="58" rx="4" fill="${accent}" opacity="0.65"/>
  <rect x="120" y="76" width="24" height="50" rx="4" fill="${accent}" opacity="0.8"/>
  <rect x="156" y="44" width="24" height="82" rx="4" fill="${accent}"/>
  <path d="M48 82 L96 58 L132 66 L168 36 L198 28" fill="none" stroke="${secondary}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="168" cy="36" r="5" fill="${secondary}"/>
  <circle cx="198" cy="28" r="5" fill="${secondary}"/>
</svg>`,
  },
  {
    id: 'illus-architecture',
    title: 'Modular System Blueprint',
    category: 'illustration',
    tags: ['architecture', 'system', 'nodes', 'diagram', 'tech'],
    viewBox: '0 0 240 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect x="8" y="8" width="224" height="144" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="76" y1="50" x2="112" y2="80" stroke="${accent}" stroke-width="2.5"/>
  <line x1="76" y1="110" x2="112" y2="80" stroke="${accent}" stroke-width="2.5"/>
  <line x1="138" y1="80" x2="174" y2="50" stroke="${secondary}" stroke-width="2.5"/>
  <line x1="138" y1="80" x2="174" y2="110" stroke="${secondary}" stroke-width="2.5"/>
  <rect x="24" y="34" width="56" height="32" rx="6" fill="${accent}"/>
  <rect x="24" y="94" width="56" height="32" rx="6" fill="${accent}" opacity="0.8"/>
  <circle cx="122" cy="80" r="22" fill="${secondary}"/>
  <rect x="166" y="34" width="50" height="32" rx="6" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
  <rect x="166" y="94" width="50" height="32" rx="6" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
</svg>`,
  },
  {
    id: 'illus-science',
    title: 'Laboratory & Research',
    category: 'illustration',
    tags: ['science', 'lab', 'chemistry', 'experiment', 'academic'],
    viewBox: '0 0 240 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect x="8" y="8" width="224" height="144" rx="12" fill="#F6F5F0" stroke="#D6CFC1" stroke-width="2"/>
  <path d="M96 28 h48 M106 28 v34 l-32 58 a10 10 0 0 0 9 15 h74 a10 10 0 0 0 9 -15 l-32 -58 v-34" fill="#FFFFFF" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M84 102 h72 l11 20 a6 6 0 0 1 -5 9 h-84 a6 6 0 0 1 -5 -9 z" fill="${accent}" opacity="0.82"/>
  <circle cx="106" cy="114" r="4" fill="#FFFFFF"/>
  <circle cx="128" cy="120" r="5" fill="${secondary}"/>
  <circle cx="120" cy="88" r="4" fill="${secondary}"/>
  <circle cx="184" cy="46" r="14" fill="${secondary}" opacity="0.22"/>
  <circle cx="56" cy="54" r="10" fill="${accent}" opacity="0.18"/>
</svg>`,
  },
  {
    id: 'illus-mountain',
    title: 'Alpine Horizon Landscape',
    category: 'illustration',
    tags: ['nature', 'mountain', 'horizon', 'editorial', 'cover'],
    viewBox: '0 0 240 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect x="8" y="8" width="224" height="144" rx="12" fill="#FDFBF7" stroke="${accent}" stroke-width="2"/>
  <circle cx="182" cy="48" r="18" fill="${secondary}" opacity="0.9"/>
  <path d="M18 134 L82 54 L132 110 L164 74 L222 134 Z" fill="${accent}" opacity="0.88"/>
  <path d="M82 54 L99 75 L88 80 L76 72 L67 78 Z" fill="#FFFFFF" opacity="0.92"/>
  <path d="M18 134 Q120 120 222 134 L222 144 L18 144 Z" fill="${secondary}" opacity="0.25"/>
</svg>`,
  },
  {
    id: 'illus-compass',
    title: 'Navigation & Strategy Compass',
    category: 'illustration',
    tags: ['compass', 'strategy', 'direction', 'map'],
    viewBox: '0 0 200 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" width="200" height="160">
  <circle cx="100" cy="80" r="62" fill="#FAF8F3" stroke="${accent}" stroke-width="3.5"/>
  <circle cx="100" cy="80" r="50" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 4"/>
  <polygon points="100,32 112,80 100,72 88,80" fill="${secondary}"/>
  <polygon points="100,128 112,80 100,88 88,80" fill="${accent}"/>
  <circle cx="100" cy="80" r="6" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
</svg>`,
  },
  {
    id: 'illus-document',
    title: 'Editorial Manuscript Stack',
    category: 'illustration',
    tags: ['document', 'book', 'writing', 'notes'],
    viewBox: '0 0 200 160',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" width="200" height="160">
  <rect x="44" y="26" width="96" height="118" rx="8" fill="#E5E0D5" stroke="${accent}" stroke-width="1.5"/>
  <rect x="56" y="18" width="96" height="118" rx="8" fill="#FFFFFF" stroke="${accent}" stroke-width="2.5"/>
  <line x1="72" y1="42" x2="122" y2="42" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
  <line x1="72" y1="60" x2="136" y2="60" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
  <line x1="72" y1="74" x2="136" y2="74" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
  <line x1="72" y1="88" x2="114" y2="88" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="138" cy="118" r="18" fill="${secondary}"/>
  <path d="M131 118 l5 5 10-10" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
  },

  /* ---- Vector Clipart & Stamps ---- */
  {
    id: 'clip-verified',
    title: 'Approved Seal Badge',
    category: 'clipart',
    tags: ['badge', 'approved', 'check', 'seal'],
    viewBox: '0 0 96 96',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="72" height="72">
  <circle cx="48" cy="48" r="40" fill="${accent}" opacity="0.14" stroke="${accent}" stroke-width="3"/>
  <circle cx="48" cy="48" r="30" fill="${accent}"/>
  <path d="M35 48 l9 9 18-19" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="76" cy="22" r="8" fill="${secondary}"/>
</svg>`,
  },
  {
    id: 'clip-award',
    title: 'Ribbon Rosette Award',
    category: 'clipart',
    tags: ['award', 'medal', 'star', 'ribbon'],
    viewBox: '0 0 96 96',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="72" height="72">
  <path d="M34 54 L26 88 L46 78 L54 88 L50 54" fill="${accent}"/>
  <path d="M62 54 L70 88 L50 78 L42 88 L46 54" fill="${accent}" opacity="0.82"/>
  <circle cx="48" cy="36" r="24" fill="${secondary}" stroke="${accent}" stroke-width="3"/>
  <polygon points="48,20 52,31 64,31 54,38 58,49 48,42 38,49 42,38 32,31 44,31" fill="#FFFFFF"/>
</svg>`,
  },
  {
    id: 'clip-bulb',
    title: 'Insight Lightbulb',
    category: 'clipart',
    tags: ['idea', 'tip', 'note', 'bulb'],
    viewBox: '0 0 96 96',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="72" height="72">
  <path d="M48 16 a22 22 0 0 0 -14 39 c4 4 6 8 6 13 h16 c0 -5 2 -9 6 -13 a22 22 0 0 0 -14 -39 z" fill="${secondary}" opacity="0.22" stroke="${secondary}" stroke-width="3"/>
  <rect x="38" y="70" width="20" height="6" rx="3" fill="${accent}"/>
  <rect x="41" y="79" width="14" height="5" rx="2.5" fill="${accent}"/>
  <path d="M48 8 v4 M20 22 l3 3 M76 22 l-3 3 M14 44 h5 M77 44 h5" stroke="${secondary}" stroke-width="2.5" stroke-linecap="round"/>
</svg>`,
  },
  {
    id: 'clip-warning',
    title: 'Caution Callout Triangle',
    category: 'clipart',
    tags: ['alert', 'warning', 'important'],
    viewBox: '0 0 96 96',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="72" height="72">
  <polygon points="48,14 86,80 10,80" fill="${secondary}" opacity="0.16" stroke="${secondary}" stroke-width="3.5" stroke-linejoin="round"/>
  <line x1="48" y1="36" x2="48" y2="57" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="48" cy="68" r="3.5" fill="${accent}"/>
</svg>`,
  },
  {
    id: 'clip-divider',
    title: 'Ornamental Flourish Divider',
    category: 'clipart',
    tags: ['divider', 'separator', 'ornament'],
    viewBox: '0 0 280 32',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 32" width="280" height="32">
  <line x1="12" y1="16" x2="114" y2="16" stroke="${accent}" stroke-width="1.8" opacity="0.55"/>
  <line x1="166" y1="16" x2="268" y2="16" stroke="${accent}" stroke-width="1.8" opacity="0.55"/>
  <polygon points="140,4 152,16 140,28 128,16" fill="${secondary}"/>
  <circle cx="118" cy="16" r="3" fill="${accent}"/>
  <circle cx="162" cy="16" r="3" fill="${accent}"/>
</svg>`,
  },
  {
    id: 'clip-arrow',
    title: 'Process Flow Arrow',
    category: 'clipart',
    tags: ['arrow', 'next', 'flow', 'step'],
    viewBox: '0 0 120 48',
    renderSvg: (accent, secondary) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 48" width="110" height="44">
  <path d="M8 16 H76 V6 L112 24 L76 42 V32 H8 Z" fill="${accent}" stroke="${secondary}" stroke-width="2" stroke-linejoin="round"/>
</svg>`,
  },
];
