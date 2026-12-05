import React, { useRef, useState } from 'react';
import {
  Shapes,
  Plus,
  Trash2,
  ArrowRight,
  GitBranch,
  RotateCcw,
  Check,
} from 'lucide-react';
import { ModalShell } from './Modals';

export type ShapeKind =
  | 'rect'
  | 'rounded'
  | 'circle'
  | 'diamond'
  | 'pill'
  | 'triangle'
  | 'parallelogram'
  | 'hexagon'
  | 'arrow-right'
  | 'arrow-left'
  | 'arrow-both'
  | 'callout';

interface DiagramNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'rect' | 'rounded' | 'circle' | 'diamond' | 'pill';
  label: string;
  fill: string;
  stroke: string;
  textColor: string;
}

interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

const escXml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function renderNodeSvgShape(n: DiagramNode): string {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const labelXml = escXml(n.label || 'Node');
  const common = `fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"`;
  let shape = '';

  if (n.kind === 'circle') {
    shape = `<ellipse cx="${cx}" cy="${cy}" rx="${n.w / 2}" ry="${n.h / 2}" ${common} />`;
  } else if (n.kind === 'diamond') {
    const pts = `${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}`;
    shape = `<polygon points="${pts}" ${common} />`;
  } else if (n.kind === 'pill') {
    shape = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${Math.round(n.h / 2)}" ${common} />`;
  } else if (n.kind === 'rounded') {
    shape = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" ${common} />`;
  } else {
    shape = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="2" ${common} />`;
  }

  return `${shape}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="${n.textColor}">${labelXml}</text>`;
}

function getEdgeAnchor(n: DiagramNode, targetX: number, targetY: number): { x: number; y: number } {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const dx = targetX - cx;
  const dy = targetY - cy;
  if (Math.abs(dx) > Math.abs(dy)) {
    return { x: dx >= 0 ? n.x + n.w : n.x, y: cy };
  }
  return { x: cx, y: dy >= 0 ? n.y + n.h : n.y };
}

function serializeDiagramSvg(nodes: DiagramNode[], edges: DiagramEdge[], accentColor: string): string {
  if (nodes.length === 0) return '';
  const minX = Math.min(...nodes.map((n) => n.x)) - 24;
  const minY = Math.min(...nodes.map((n) => n.y)) - 24;
  const maxX = Math.max(...nodes.map((n) => n.x + n.w)) + 24;
  const maxY = Math.max(...nodes.map((n) => n.y + n.h)) + 24;
  const vbW = Math.max(240, Math.round(maxX - minX));
  const vbH = Math.max(140, Math.round(maxY - minY));

  const edgeSvg = edges
    .map((e) => {
      const from = nodes.find((n) => n.id === e.from);
      const to = nodes.find((n) => n.id === e.to);
      if (!from || !to) return '';
      const p1 = getEdgeAnchor(from, to.x + to.w / 2, to.y + to.h / 2);
      const p2 = getEdgeAnchor(to, from.x + from.w / 2, from.y + from.h / 2);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const labelEl = e.label.trim()
        ? `<rect x="${mx - 22}" y="${my - 11}" width="44" height="18" rx="4" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1"/><text x="${mx}" y="${my + 2}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" font-weight="600" fill="#374151">${escXml(e.label.trim())}</text>`
        : '';
      return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${accentColor}" stroke-width="2" marker-end="url(#mark-arrow-end)" />${labelEl}`;
    })
    .join('');

  const nodeSvg = nodes.map(renderNodeSvgShape).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.round(minX)} ${Math.round(minY)} ${vbW} ${vbH}" width="${Math.min(580, vbW)}" height="${Math.round((Math.min(580, vbW) * vbH) / vbW)}"><defs><marker id="mark-arrow-end" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${accentColor}" /></marker></defs>${edgeSvg}${nodeSvg}</svg>`;
}

function buildStandaloneShapeSvg(
  kind: ShapeKind,
  label: string,
  fill: string,
  stroke: string,
  textColor: string,
  widthPx: number
): string {
  const h = kind.startsWith('arrow') ? Math.round(widthPx * 0.42) : Math.round(widthPx * 0.62);
  const pad = 6;
  const iw = widthPx - pad * 2;
  const ih = h - pad * 2;
  const cx = widthPx / 2;
  const cy = h / 2;
  const common = `fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"`;
  let body = '';

  switch (kind) {
    case 'rect':
      body = `<rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="2" ${common} />`;
      break;
    case 'rounded':
      body = `<rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="14" ${common} />`;
      break;
    case 'pill':
      body = `<rect x="${pad}" y="${pad}" width="${iw}" height="${ih}" rx="${Math.round(ih / 2)}" ${common} />`;
      break;
    case 'circle':
      body = `<ellipse cx="${cx}" cy="${cy}" rx="${iw / 2}" ry="${ih / 2}" ${common} />`;
      break;
    case 'diamond':
      body = `<polygon points="${cx},${pad} ${widthPx - pad},${cy} ${cx},${h - pad} ${pad},${cy}" ${common} />`;
      break;
    case 'triangle':
      body = `<polygon points="${cx},${pad} ${widthPx - pad},${h - pad} ${pad},${h - pad}" ${common} />`;
      break;
    case 'parallelogram': {
      const skew = Math.round(iw * 0.16);
      body = `<polygon points="${pad + skew},${pad} ${widthPx - pad},${pad} ${widthPx - pad - skew},${h - pad} ${pad},${h - pad}" ${common} />`;
      break;
    }
    case 'hexagon': {
      const cut = Math.round(iw * 0.18);
      body = `<polygon points="${pad + cut},${pad} ${widthPx - pad - cut},${pad} ${widthPx - pad},${cy} ${widthPx - pad - cut},${h - pad} ${pad + cut},${h - pad} ${pad},${cy}" ${common} />`;
      break;
    }
    case 'arrow-right': {
      const shaftTop = pad + ih * 0.28;
      const shaftBot = h - pad - ih * 0.28;
      const headX = widthPx - pad - iw * 0.28;
      body = `<polygon points="${pad},${shaftTop} ${headX},${shaftTop} ${headX},${pad} ${widthPx - pad},${cy} ${headX},${h - pad} ${headX},${shaftBot} ${pad},${shaftBot}" ${common} />`;
      break;
    }
    case 'arrow-left': {
      const shaftTop = pad + ih * 0.28;
      const shaftBot = h - pad - ih * 0.28;
      const headX = pad + iw * 0.28;
      body = `<polygon points="${widthPx - pad},${shaftTop} ${headX},${shaftTop} ${headX},${pad} ${pad},${cy} ${headX},${h - pad} ${headX},${shaftBot} ${widthPx - pad},${shaftBot}" ${common} />`;
      break;
    }
    case 'arrow-both': {
      const shaftTop = pad + ih * 0.28;
      const shaftBot = h - pad - ih * 0.28;
      const lX = pad + iw * 0.22;
      const rX = widthPx - pad - iw * 0.22;
      body = `<polygon points="${pad},${cy} ${lX},${pad} ${lX},${shaftTop} ${rX},${shaftTop} ${rX},${pad} ${widthPx - pad},${cy} ${rX},${h - pad} ${rX},${shaftBot} ${lX},${shaftBot} ${lX},${h - pad}" ${common} />`;
      break;
    }
    case 'callout': {
      const boxBot = h - pad - 14;
      body = `<path d="M ${pad + 10} ${pad} H ${widthPx - pad - 10} Q ${widthPx - pad} ${pad} ${widthPx - pad} ${pad + 10} V ${boxBot - 10} Q ${widthPx - pad} ${boxBot} ${widthPx - pad - 10} ${boxBot} H ${pad + 44} L ${pad + 22} ${h - pad} L ${pad + 26} ${boxBot} H ${pad + 10} Q ${pad} ${boxBot} ${pad} ${boxBot - 10} V ${pad + 10} Q ${pad} ${pad} ${pad + 10} ${pad} Z" ${common} />`;
      break;
    }
  }

  const textY = kind === 'triangle' ? cy + Math.round(ih * 0.16) : kind === 'callout' ? cy - 4 : cy + 4;
  const labelSvg = label.trim()
    ? `<text x="${cx}" y="${textY}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="${textColor}">${escXml(label.trim())}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${widthPx} ${h}" width="${widthPx}" height="${h}">${body}${labelSvg}</svg>`;
}

const SINGLE_SHAPES: { kind: ShapeKind; title: string }[] = [
  { kind: 'rect', title: 'Rectangle' },
  { kind: 'rounded', title: 'Rounded Box' },
  { kind: 'pill', title: 'Terminator Pill' },
  { kind: 'circle', title: 'Circle / Oval' },
  { kind: 'diamond', title: 'Decision Diamond' },
  { kind: 'triangle', title: 'Triangle' },
  { kind: 'parallelogram', title: 'Input / Output' },
  { kind: 'hexagon', title: 'Process Hexagon' },
  { kind: 'arrow-right', title: 'Right Arrow' },
  { kind: 'arrow-left', title: 'Left Arrow' },
  { kind: 'arrow-both', title: 'Double Arrow' },
  { kind: 'callout', title: 'Speech Callout' },
];

export const ShapesModal: React.FC<{
  open: boolean;
  defaultAccent: string;
  onClose: () => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({ open, defaultAccent, onClose, onInsertSvgMarkup }) => {
  if (!open) return null;
  return (
    <ShapesModalBody
      defaultAccent={defaultAccent}
      onClose={onClose}
      onInsertSvgMarkup={onInsertSvgMarkup}
    />
  );
};

const ShapesModalBody: React.FC<{
  defaultAccent: string;
  onClose: () => void;
  onInsertSvgMarkup: (svgHtml: string, align: string, caption?: string) => void;
}> = ({ defaultAccent, onClose, onInsertSvgMarkup }) => {
  const [tab, setTab] = useState<'diagram' | 'shapes'>('diagram');
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('center');
  const [caption, setCaption] = useState('');

  // Single Shape state
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rounded');
  const [shapeLabel, setShapeLabel] = useState('Process Step');
  const [shapeFill, setShapeFill] = useState('#F5F2EB');
  const [shapeStroke, setShapeStroke] = useState(defaultAccent || '#14532D');
  const [shapeTextColor, setShapeTextColor] = useState('#1A1A1A');
  const [shapeWidth, setShapeWidth] = useState(180);

  // Diagram Canvas Builder state
  const [nodes, setNodes] = useState<DiagramNode[]>([
    { id: 'n1', x: 40, y: 120, w: 130, h: 56, kind: 'pill', label: 'Input Prompt', fill: '#ECFDF5', stroke: defaultAccent || '#14532D', textColor: '#14532D' },
    { id: 'n2', x: 235, y: 120, w: 140, h: 56, kind: 'rounded', label: 'Process Engine', fill: '#F5F2EB', stroke: defaultAccent || '#14532D', textColor: '#1A1A1A' },
    { id: 'n3', x: 440, y: 120, w: 135, h: 56, kind: 'rect', label: 'Paginated Output', fill: '#FEF3C7', stroke: '#B45309', textColor: '#78350F' },
  ]);
  const [edges, setEdges] = useState<DiagramEdge[]>([
    { id: 'e1', from: 'n1', to: 'n2', label: '' },
    { id: 'e2', from: 'n2', to: 'n3', label: '' },
  ]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('n2');
  const [connectTargetId, setConnectTargetId] = useState<string>('n3');
  const [edgeLabelInput, setEdgeLabelInput] = useState('');
  const boardRef = useRef<SVGSVGElement | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const updateSelectedNode = (patch: Partial<DiagramNode>) => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)));
  };

  const addNode = (kind: DiagramNode['kind']) => {
    const id = `n_${Date.now().toString(36)}`;
    const offset = (nodes.length % 5) * 28;
    const newNode: DiagramNode = {
      id,
      x: 70 + offset,
      y: 60 + offset,
      w: kind === 'circle' ? 110 : 136,
      h: kind === 'diamond' ? 76 : 54,
      kind,
      label: kind === 'diamond' ? 'Condition?' : 'Step',
      fill: '#F5F2EB',
      stroke: defaultAccent || '#14532D',
      textColor: '#1A1A1A',
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
  };

  const loadPreset = (preset: 'flow' | 'decision' | 'arch') => {
    const pColor = defaultAccent || '#14532D';
    if (preset === 'flow') {
      setNodes([
        { id: 'n1', x: 35, y: 120, w: 130, h: 56, kind: 'pill', label: 'Start / Input', fill: '#ECFDF5', stroke: pColor, textColor: pColor },
        { id: 'n2', x: 230, y: 120, w: 140, h: 56, kind: 'rounded', label: 'Transform', fill: '#F5F2EB', stroke: pColor, textColor: '#1A1A1A' },
        { id: 'n3', x: 435, y: 120, w: 135, h: 56, kind: 'rect', label: 'Final Output', fill: '#FEF3C7', stroke: '#B45309', textColor: '#78350F' },
      ]);
      setEdges([
        { id: 'e1', from: 'n1', to: 'n2', label: '' },
        { id: 'e2', from: 'n2', to: 'n3', label: '' },
      ]);
      setSelectedNodeId('n2');
    } else if (preset === 'decision') {
      setNodes([
        { id: 'n1', x: 40, y: 120, w: 125, h: 52, kind: 'rounded', label: 'Request', fill: '#F5F2EB', stroke: pColor, textColor: '#1A1A1A' },
        { id: 'n2', x: 225, y: 108, w: 130, h: 76, kind: 'diamond', label: 'Valid?', fill: '#FEF3C7', stroke: '#B45309', textColor: '#78350F' },
        { id: 'n3', x: 435, y: 50, w: 130, h: 52, kind: 'pill', label: 'Approve', fill: '#ECFDF5', stroke: pColor, textColor: pColor },
        { id: 'n4', x: 435, y: 195, w: 130, h: 52, kind: 'pill', label: 'Retry', fill: '#FEF2F2', stroke: '#B91C1C', textColor: '#991B1B' },
      ]);
      setEdges([
        { id: 'e1', from: 'n1', to: 'n2', label: '' },
        { id: 'e2', from: 'n2', to: 'n3', label: 'Yes' },
        { id: 'e3', from: 'n2', to: 'n4', label: 'No' },
      ]);
      setSelectedNodeId('n2');
    } else {
      setNodes([
        { id: 'n1', x: 230, y: 28, w: 150, h: 52, kind: 'rounded', label: 'Client Application', fill: '#ECFDF5', stroke: pColor, textColor: pColor },
        { id: 'n2', x: 230, y: 124, w: 150, h: 52, kind: 'rect', label: 'API Gateway', fill: '#F5F2EB', stroke: pColor, textColor: '#1A1A1A' },
        { id: 'n3', x: 105, y: 225, w: 145, h: 52, kind: 'rect', label: 'Database', fill: '#EFF6FF', stroke: '#1D4ED8', textColor: '#1E3A8A' },
        { id: 'n4', x: 355, y: 225, w: 145, h: 52, kind: 'circle', label: 'Cache', fill: '#FEF3C7', stroke: '#B45309', textColor: '#78350F' },
      ]);
      setEdges([
        { id: 'e1', from: 'n1', to: 'n2', label: 'HTTPS' },
        { id: 'e2', from: 'n2', to: 'n3', label: 'SQL' },
        { id: 'e3', from: 'n2', to: 'n4', label: 'Read' },
      ]);
      setSelectedNodeId('n2');
    }
  };

  const handleNodePointerDown = (nodeId: string, ev: React.PointerEvent<SVGGElement>) => {
    ev.stopPropagation();
    setSelectedNodeId(nodeId);
    const svg = boardRef.current;
    const node = nodes.find((n) => n.id === nodeId);
    if (!svg || !node) return;
    const startX = ev.clientX;
    const startY = ev.clientY;
    const origX = node.x;
    const origY = node.y;
    const rect = svg.getBoundingClientRect();
    const scaleX = 620 / Math.max(1, rect.width);
    const scaleY = 310 / Math.max(1, rect.height);

    const onMove = (mEv: PointerEvent) => {
      const dx = (mEv.clientX - startX) * scaleX;
      const dy = (mEv.clientY - startY) * scaleY;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                x: Math.max(6, Math.min(620 - n.w - 6, Math.round(origX + dx))),
                y: Math.max(6, Math.min(310 - n.h - 6, Math.round(origY + dy))),
              }
            : n
        )
      );
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleConnect = () => {
    if (!selectedNodeId || !connectTargetId || selectedNodeId === connectTargetId) return;
    setEdges((prev) => [
      ...prev,
      { id: `e_${Date.now().toString(36)}`, from: selectedNodeId, to: connectTargetId, label: edgeLabelInput.trim() },
    ]);
    setEdgeLabelInput('');
  };

  const singleSvgPreview = buildStandaloneShapeSvg(
    shapeKind,
    shapeLabel,
    shapeFill,
    shapeStroke,
    shapeTextColor,
    shapeWidth
  );

  return (
    <ModalShell open onClose={onClose} title="Shapes & Quick Diagram Studio" width={880}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'inline-flex', gap: 4, background: 'var(--ui-surface)', padding: 3, borderRadius: 'var(--radius-md)', border: '1px solid var(--ui-border)' }}>
            <button
              type="button"
              className={`ui-btn ${tab === 'diagram' ? 'active' : ''}`}
              onClick={() => setTab('diagram')}
            >
              <GitBranch size={14} />
              <span>Diagram Builder</span>
            </button>
            <button
              type="button"
              className={`ui-btn ${tab === 'shapes' ? 'active' : ''}`}
              onClick={() => setTab('shapes')}
            >
              <Shapes size={14} />
              <span>Single Shapes</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Align:</label>
            <select
              className="ribbon-select"
              value={align}
              onChange={(e) => setAlign(e.target.value as 'left' | 'center' | 'right')}
            >
              <option value="center">Center</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
            <input
              type="text"
              className="ribbon-input"
              placeholder="Optional caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              style={{ width: 170 }}
            />
          </div>
        </div>

        {tab === 'diagram' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Diagram Controls Strip */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ui-text-muted)' }}>Add:</span>
                {(['rect', 'rounded', 'circle', 'diamond', 'pill'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="ui-btn"
                    style={{ border: '1px solid var(--ui-border)', fontSize: 11.5 }}
                    onClick={() => addNode(k)}
                  >
                    <Plus size={12} />
                    <span style={{ textTransform: 'capitalize' }}>{k}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ui-text-muted)' }}>Templates:</span>
                <button type="button" className="ui-btn" onClick={() => loadPreset('flow')}>3-Step</button>
                <button type="button" className="ui-btn" onClick={() => loadPreset('decision')}>Decision</button>
                <button type="button" className="ui-btn" onClick={() => loadPreset('arch')}>Architecture</button>
                <button
                  type="button"
                  className="ui-btn"
                  title="Clear Canvas"
                  onClick={() => {
                    setNodes([]);
                    setEdges([]);
                  }}
                >
                  <RotateCcw size={12} />
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 12 }}>
              {/* Drag Canvas */}
              <div
                style={{
                  border: '1px solid var(--ui-border)',
                  borderRadius: 'var(--radius-md)',
                  background: '#FFFFFF',
                  overflow: 'hidden',
                }}
              >
                <svg
                  ref={boardRef}
                  viewBox="0 0 620 310"
                  style={{ width: '100%', height: 310, display: 'block', userSelect: 'none' }}
                >
                  <defs>
                    <pattern id="mark-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#F3F4F6" strokeWidth="1" />
                    </pattern>
                    <marker
                      id="mark-builder-arrow"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={defaultAccent || '#14532D'} />
                    </marker>
                  </defs>
                  <rect width="620" height="310" fill="url(#mark-grid)" />

                  {edges.map((ed) => {
                    const from = nodes.find((n) => n.id === ed.from);
                    const to = nodes.find((n) => n.id === ed.to);
                    if (!from || !to) return null;
                    const p1 = getEdgeAnchor(from, to.x + to.w / 2, to.y + to.h / 2);
                    const p2 = getEdgeAnchor(to, from.x + from.w / 2, from.y + from.h / 2);
                    const mx = (p1.x + p2.x) / 2;
                    const my = (p1.y + p2.y) / 2;
                    return (
                      <g key={ed.id}>
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke={defaultAccent || '#14532D'}
                          strokeWidth="2"
                          markerEnd="url(#mark-builder-arrow)"
                        />
                        {ed.label.trim() && (
                          <text
                            x={mx}
                            y={my - 5}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="600"
                            fill="#374151"
                          >
                            {ed.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {nodes.map((n) => {
                    const isSel = n.id === selectedNodeId;
                    const cx = n.x + n.w / 2;
                    const cy = n.y + n.h / 2;
                    return (
                      <g
                        key={n.id}
                        style={{ cursor: 'grab' }}
                        onPointerDown={(ev) => handleNodePointerDown(n.id, ev)}
                      >
                        {n.kind === 'circle' ? (
                          <ellipse cx={cx} cy={cy} rx={n.w / 2} ry={n.h / 2} fill={n.fill} stroke={n.stroke} strokeWidth={isSel ? 3 : 2} />
                        ) : n.kind === 'diamond' ? (
                          <polygon
                            points={`${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}`}
                            fill={n.fill}
                            stroke={n.stroke}
                            strokeWidth={isSel ? 3 : 2}
                          />
                        ) : (
                          <rect
                            x={n.x}
                            y={n.y}
                            width={n.w}
                            height={n.h}
                            rx={n.kind === 'pill' ? Math.round(n.h / 2) : n.kind === 'rounded' ? 10 : 2}
                            fill={n.fill}
                            stroke={n.stroke}
                            strokeWidth={isSel ? 3 : 2}
                          />
                        )}
                        <text
                          x={cx}
                          y={cy + 4}
                          textAnchor="middle"
                          fontSize="12.5"
                          fontWeight="600"
                          fill={n.textColor}
                          style={{ pointerEvents: 'none' }}
                        >
                          {n.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Inspector Panel */}
              <div
                style={{
                  border: '1px solid var(--ui-border)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--ui-surface)',
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: 12,
                  overflowY: 'auto',
                  maxHeight: 312,
                }}
              >
                {selectedNode ? (
                  <>
                    <div style={{ fontWeight: 700, fontSize: 11.5, textTransform: 'uppercase', color: 'var(--ui-primary)' }}>
                      Selected Shape
                    </div>
                    <input
                      type="text"
                      className="ribbon-input"
                      value={selectedNode.label}
                      onChange={(e) => updateSelectedNode({ label: e.target.value })}
                      placeholder="Label"
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>Fill</span>
                        <input
                          type="color"
                          value={selectedNode.fill}
                          onChange={(e) => updateSelectedNode({ fill: e.target.value })}
                        />
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>Border</span>
                        <input
                          type="color"
                          value={selectedNode.stroke}
                          onChange={(e) => updateSelectedNode({ stroke: e.target.value })}
                        />
                      </label>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <label>
                        W: {selectedNode.w}px
                        <input
                          type="range"
                          min={80}
                          max={220}
                          value={selectedNode.w}
                          onChange={(e) => updateSelectedNode({ w: Number(e.target.value) })}
                          style={{ width: '100%' }}
                        />
                      </label>
                      <label>
                        H: {selectedNode.h}px
                        <input
                          type="range"
                          min={40}
                          max={120}
                          value={selectedNode.h}
                          onChange={(e) => updateSelectedNode({ h: Number(e.target.value) })}
                          style={{ width: '100%' }}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      className="ui-btn"
                      style={{ color: '#B91C1C', border: '1px solid rgba(185,28,28,0.25)' }}
                      onClick={() => {
                        setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                        setEdges((prev) => prev.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id));
                        setSelectedNodeId('');
                      }}
                    >
                      <Trash2 size={12} />
                      <span>Remove Node</span>
                    </button>

                    <div style={{ borderTop: '1px solid var(--ui-border)', paddingTop: 6, marginTop: 2 }}>
                      <div style={{ fontWeight: 700, fontSize: 11, color: 'var(--ui-text-muted)', marginBottom: 4 }}>
                        Connect Arrow To
                      </div>
                      <select
                        className="ribbon-select"
                        style={{ width: '100%', marginBottom: 4 }}
                        value={connectTargetId}
                        onChange={(e) => setConnectTargetId(e.target.value)}
                      >
                        <option value="">Select target...</option>
                        {nodes
                          .filter((n) => n.id !== selectedNode.id)
                          .map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.label}
                            </option>
                          ))}
                      </select>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <input
                          type="text"
                          className="ribbon-input"
                          placeholder="Arrow label"
                          value={edgeLabelInput}
                          onChange={(e) => setEdgeLabelInput(e.target.value)}
                          style={{ flex: 1, minWidth: 0 }}
                        />
                        <button type="button" className="ui-btn ui-btn-solid" onClick={handleConnect}>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ color: 'var(--ui-text-muted)', fontSize: 12 }}>
                    Click a node on the canvas to edit its label, colors, or connect arrows.
                  </div>
                )}

                {edges.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--ui-border)', paddingTop: 6 }}>
                    <div style={{ fontWeight: 700, fontSize: 11, color: 'var(--ui-text-muted)', marginBottom: 4 }}>
                      Arrows ({edges.length})
                    </div>
                    {edges.map((ed) => {
                      const f = nodes.find((n) => n.id === ed.from)?.label || '?';
                      const t = nodes.find((n) => n.id === ed.to)?.label || '?';
                      return (
                        <div key={ed.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, marginBottom: 2 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {f} -&gt; {t}
                          </span>
                          <button
                            type="button"
                            className="ui-btn"
                            style={{ padding: '1px 4px', color: '#B91C1C' }}
                            onClick={() => setEdges((prev) => prev.filter((x) => x.id !== ed.id))}
                          >
                            x
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="ui-btn" onClick={onClose}>Cancel</button>
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                disabled={nodes.length === 0}
                onClick={() => {
                  const svg = serializeDiagramSvg(nodes, edges, defaultAccent || '#14532D');
                  if (svg) {
                    onInsertSvgMarkup(svg, align, caption.trim() || undefined);
                    onClose();
                  }
                }}
              >
                <Check size={14} />
                <span>Insert Diagram</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
              <input
                type="text"
                className="ribbon-input"
                placeholder="Shape label..."
                value={shapeLabel}
                onChange={(e) => setShapeLabel(e.target.value)}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <span>Fill</span>
                <input type="color" value={shapeFill} onChange={(e) => setShapeFill(e.target.value)} />
                <span>Border</span>
                <input type="color" value={shapeStroke} onChange={(e) => setShapeStroke(e.target.value)} />
                <span>Text</span>
                <input type="color" value={shapeTextColor} onChange={(e) => setShapeTextColor(e.target.value)} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <span>Width: {shapeWidth}px</span>
                <input
                  type="range"
                  min={100}
                  max={360}
                  value={shapeWidth}
                  onChange={(e) => setShapeWidth(Number(e.target.value))}
                  style={{ flex: 1 }}
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="ui-btn ui-btn-solid"
                  onClick={() => {
                    onInsertSvgMarkup(singleSvgPreview, align, caption.trim() || undefined);
                    onClose();
                  }}
                >
                  <Check size={14} />
                  <span>Insert Shape</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: 8 }}>
              {SINGLE_SHAPES.map((s) => {
                const thumbSvg = buildStandaloneShapeSvg(
                  s.kind,
                  shapeLabel,
                  shapeFill,
                  shapeStroke,
                  shapeTextColor,
                  140
                );
                const active = shapeKind === s.kind;
                return (
                  <button
                    key={s.kind}
                    type="button"
                    onClick={() => setShapeKind(s.kind)}
                    onDoubleClick={() => {
                      const svg = buildStandaloneShapeSvg(
                        s.kind,
                        shapeLabel,
                        shapeFill,
                        shapeStroke,
                        shapeTextColor,
                        shapeWidth
                      );
                      onInsertSvgMarkup(svg, align, caption.trim() || undefined);
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: 10,
                      borderRadius: 'var(--radius-md)',
                      border: active ? '2px solid var(--ui-primary)' : '1px solid var(--ui-border)',
                      background: '#FFFFFF',
                      color: '#1A1A1A',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      className="stock-svg-preview"
                      style={{ height: 70 }}
                      dangerouslySetInnerHTML={{ __html: thumbSvg }}
                    />
                    <span style={{ fontSize: 11.5, fontWeight: 600 }}>{s.title}</span>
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
