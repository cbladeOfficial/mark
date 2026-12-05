import React, { useState } from 'react';
import {
  Sparkles,
  Wand2,
  Check,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import type { HeaderFooterConfig, MarkProject, PageConfig } from '../types/document';
import { ModalShell } from './Modals';
import {
  enhanceDocumentOffline,
  loadAICopilotConfig,
  runCopilotCommandOffline,
  runCopilotWithLLM,
  saveAICopilotConfig,
  type AICopilotResult,
} from '../engine/aiDocumentEngine';

interface AICopilotModalProps {
  open: boolean;
  onClose: () => void;
  project: MarkProject;
  selectedText?: string;
  onApplyResult: (res: AICopilotResult, replaceSelectionOnly: boolean) => void;
}

const PRESET_PROMPTS: { label: string; prompt: string }[] = [
  { label: 'Enhance Styling & Page Breaks', prompt: 'Enhance the entire document: fix styling, clean headings, style note callouts, and add balanced page breaks' },
  { label: 'Add Smart Page Breaks', prompt: 'Add clean page breaks before major sections so pages stay balanced' },
  { label: 'Add Table of Contents', prompt: 'Generate a Table of Contents at the top of the document' },
  { label: 'Executive Summary Box', prompt: 'Add an Executive Summary callout box at the top' },
  { label: 'Academic Paper Layout', prompt: 'Format this document like an academic research paper with numbered headings' },
  { label: 'Bullets -> Comparison Table', prompt: 'Convert bullet lists into clean structured comparison tables' },
];

export const AICopilotModal: React.FC<AICopilotModalProps> = ({
  open,
  onClose,
  project,
  selectedText,
  onApplyResult,
}) => {
  if (!open) return null;
  return (
    <AICopilotModalBody
      onClose={onClose}
      project={project}
      selectedText={selectedText}
      onApplyResult={onApplyResult}
    />
  );
};

const AICopilotModalBody: React.FC<{
  onClose: () => void;
  project: MarkProject;
  selectedText?: string;
  onApplyResult: (res: AICopilotResult, replaceSelectionOnly: boolean) => void;
}> = ({ onClose, project, selectedText, onApplyResult }) => {
  const hasSelection = Boolean(selectedText && selectedText.trim().length > 0);
  const [scope, setScope] = useState<'document' | 'selection'>(hasSelection ? 'selection' : 'document');
  const [prompt, setPrompt] = useState('');
  const [cfg, setCfg] = useState(() => loadAICopilotConfig());
  const [showLlmCfg, setShowLlmCfg] = useState(false);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<AICopilotResult | null>(null);

  const targetText = scope === 'selection' && hasSelection ? selectedText : undefined;

  const executePrompt = async (instructionText: string, forceEnhance = false) => {
    const instr = instructionText.trim();
    if (!instr && !forceEnhance) return;
    setRunning(true);
    setErrorMsg(null);
    saveAICopilotConfig(cfg);

    try {
      let result: AICopilotResult;
      if (cfg.useCustomLlm && cfg.endpoint.trim()) {
        try {
          result = await runCopilotWithLLM(
            forceEnhance
              ? 'Enhance the entire document: fix formatting, heading hierarchy, callouts, layout spacing, and insert good <!-- pagebreak --> splits cleanly.'
              : instr,
            project,
            cfg,
            targetText
          );
        } catch (llmErr) {
          const msg = llmErr instanceof Error ? llmErr.message : 'LLM request failed';
          setErrorMsg(`${msg} — fell back to built-in Mark AI engine.`);
          result = forceEnhance
            ? enhanceDocumentOffline(targetText ?? project.content, project.title)
            : runCopilotCommandOffline(instr, project, targetText);
        }
      } else {
        result = forceEnhance
          ? enhanceDocumentOffline(targetText ?? project.content, project.title)
          : runCopilotCommandOffline(instr, project, targetText);
      }
      setPreviewResult(result);
    } finally {
      setRunning(false);
    }
  };

  return (
    <ModalShell open onClose={onClose} title="Mark AI Document Copilot" width={760}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* One-Click Auto Enhance Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'color-mix(in srgb, var(--ui-primary) 9%, var(--ui-surface))',
            border: '1px solid color-mix(in srgb, var(--ui-primary) 30%, var(--ui-border))',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ui-primary)' }}>
              Auto-Enhance Document Layout &amp; Styling
            </div>
            <div style={{ fontSize: 12, color: 'var(--ui-text-muted)', marginTop: 2 }}>
              Automatically fixes heading hierarchy, spacing, callout boxes, banners, and inserts balanced page breaks.
            </div>
          </div>
          <button
            type="button"
            className="ui-btn ui-btn-solid"
            disabled={running}
            onClick={() => void executePrompt('enhance', true)}
          >
            <Wand2 size={14} />
            <span>{running ? 'Working...' : 'Enhance Whole Document'}</span>
          </button>
        </div>

        {/* Instruction Input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--ui-text-muted)' }}>
              Custom Instruction
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {hasSelection && (
                <select
                  className="ribbon-select"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as 'document' | 'selection')}
                >
                  <option value="selection">Selected Text ({selectedText!.trim().length} chars)</option>
                  <option value="document">Entire Document</option>
                </select>
              )}
              <button
                type="button"
                className={`ui-btn ${showLlmCfg ? 'active' : ''}`}
                style={{ border: '1px solid var(--ui-border)', fontSize: 11.5 }}
                onClick={() => setShowLlmCfg((v) => !v)}
              >
                <SlidersHorizontal size={12} />
                <span>{cfg.useCustomLlm ? `LLM: ${cfg.model}` : 'Offline + LLM Settings'}</span>
              </button>
            </div>
          </div>

          <textarea
            className="ribbon-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void executePrompt(prompt);
              }
            }}
            placeholder="Tell Mark AI what to do — e.g. 'Add page breaks before every section', 'Convert list to table', 'Format as academic paper', 'Disable footer', or 'Rename title to Report'..."
            style={{ width: '100%', padding: '8px 10px', fontFamily: 'inherit', fontSize: 13, height: 'auto' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="ui-btn"
                  style={{ fontSize: 11, border: '1px solid var(--ui-border)', background: 'var(--ui-surface)' }}
                  onClick={() => {
                    setPrompt(p.prompt);
                    void executePrompt(p.prompt);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ui-btn ui-btn-solid"
              disabled={running || !prompt.trim()}
              onClick={() => void executePrompt(prompt)}
            >
              <Sparkles size={14} />
              <span>Run Instruction</span>
            </button>
          </div>
        </div>

        {/* Optional External / Local LLM Settings */}
        {showLlmCfg && (
          <div
            style={{
              padding: 12,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--ui-border)',
              background: 'var(--ui-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={cfg.useCustomLlm}
                onChange={(e) => setCfg({ ...cfg, useCustomLlm: e.target.checked })}
              />
              <span>Use Custom OpenAI / OpenRouter / Local Ollama Endpoint (otherwise uses instant offline engine)</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 0.8fr', gap: 8 }}>
              <input
                type="text"
                className="ribbon-input"
                placeholder="Chat Completions URL"
                value={cfg.endpoint}
                onChange={(e) => setCfg({ ...cfg, endpoint: e.target.value })}
              />
              <input
                type="password"
                className="ribbon-input"
                placeholder="API Key (optional for Ollama)"
                value={cfg.apiKey}
                onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
              />
              <input
                type="text"
                className="ribbon-input"
                placeholder="Model name"
                value={cfg.model}
                onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: '#FEF3C7', border: '1px solid #F59E0B', color: '#92400E', fontSize: 12 }}>
            {errorMsg}
          </div>
        )}

        {/* Result Preview */}
        {previewResult && (
          <div
            style={{
              padding: 12,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--ui-primary)',
              background: 'var(--ui-surface-elevated)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ui-primary)' }}>
                Preview Ready ({previewResult.usedProvider === 'llm' ? 'LLM Model' : 'Built-In Engine'})
              </span>
              <button
                type="button"
                className="ui-btn"
                style={{ fontSize: 11.5 }}
                onClick={() => setPreviewResult(null)}
              >
                <RotateCcw size={12} />
                <span>Discard</span>
              </button>
            </div>

            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--ui-text)' }}>
              {previewResult.changesSummary.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>

            <pre
              style={{
                margin: 0,
                maxHeight: 155,
                overflowY: 'auto',
                padding: 10,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--ui-surface)',
                border: '1px solid var(--ui-border)',
                fontSize: 11.5,
                fontFamily: 'var(--font-mono)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {previewResult.nextContent.slice(0, 1200)}
              {previewResult.nextContent.length > 1200 ? '\n...' : ''}
            </pre>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="ui-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                onClick={() => {
                  onApplyResult(previewResult, scope === 'selection' && hasSelection);
                  onClose();
                }}
              >
                <Check size={14} />
                <span>Apply Changes to Document</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};

export type CopilotConfigPatch = {
  pageConfigPatch?: Partial<PageConfig>;
  headerPatch?: Partial<HeaderFooterConfig>;
  footerPatch?: Partial<HeaderFooterConfig>;
};
