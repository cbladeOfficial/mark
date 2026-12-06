import React from 'react';
import { ChevronUp, ChevronDown, Replace, X } from 'lucide-react';

interface FindReplaceBarProps {
  findQuery: string;
  onFindQueryChange: (val: string) => void;
  replaceQuery: string;
  onReplaceQueryChange: (val: string) => void;
  caseSensitive: boolean;
  onToggleCaseSensitive: () => void;
  totalMatches: number;
  activeMatchIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onReplaceOne?: () => void;
  onReplaceAll?: () => void;
  canReplace?: boolean;
  readOnlyHint?: string;
  onClose: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
  findQuery,
  onFindQueryChange,
  replaceQuery,
  onReplaceQueryChange,
  caseSensitive,
  onToggleCaseSensitive,
  totalMatches,
  activeMatchIndex,
  onPrev,
  onNext,
  onReplaceOne,
  onReplaceAll,
  canReplace = true,
  readOnlyHint,
  onClose,
  inputRef,
}) => {
  const hasQuery = findQuery.length > 0;
  const countLabel = !hasQuery
    ? ''
    : totalMatches === 0
      ? '0 results'
      : `${Math.min(activeMatchIndex + 1, totalMatches)} of ${totalMatches}`;

  const handleFindKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        onPrev();
      } else {
        onNext();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="no-print find-replace-bar"
      role="region"
      aria-label="Find and Replace"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
        padding: '6px 12px',
        background: 'var(--ui-surface)',
        borderBottom: '1px solid var(--ui-border)',
        flexShrink: 0,
        zIndex: 15,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <input
          ref={inputRef}
          type="text"
          className="ribbon-input"
          placeholder="Find text..."
          aria-label="Find text"
          value={findQuery}
          onChange={(e) => onFindQueryChange(e.target.value)}
          onKeyDown={handleFindKeyDown}
          style={{ width: 175 }}
        />
        <button
          type="button"
          className={`ui-btn ${caseSensitive ? 'ui-btn-solid' : ''}`}
          style={{ border: '1px solid var(--ui-border)', padding: '3px 7px', fontSize: 11.5, fontWeight: 700 }}
          onClick={onToggleCaseSensitive}
          title="Match Case"
          aria-pressed={caseSensitive}
        >
          Aa
        </button>
        <button
          type="button"
          className="ui-btn"
          style={{ border: '1px solid var(--ui-border)', padding: '3px 6px' }}
          disabled={totalMatches === 0}
          onClick={onPrev}
          title="Previous Match (Shift+Enter)"
          aria-label="Previous Match"
        >
          <ChevronUp size={14} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="ui-btn"
          style={{ border: '1px solid var(--ui-border)', padding: '3px 6px' }}
          disabled={totalMatches === 0}
          onClick={onNext}
          title="Next Match (Enter)"
          aria-label="Next Match"
        >
          <ChevronDown size={14} strokeWidth={2} />
        </button>
        {hasQuery && (
          <span
            aria-live="polite"
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              minWidth: 58,
              textAlign: 'center',
              color: totalMatches === 0 ? '#B91C1C' : 'var(--ui-text-muted)',
            }}
          >
            {countLabel}
          </span>
        )}
      </div>

      {canReplace ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <input
            type="text"
            className="ribbon-input"
            placeholder="Replace with..."
            aria-label="Replace with"
            value={replaceQuery}
            onChange={(e) => onReplaceQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
            style={{ width: 155 }}
          />
          {onReplaceOne && (
            <button
              type="button"
              className="ui-btn"
              style={{ border: '1px solid var(--ui-border)' }}
              disabled={totalMatches === 0}
              onClick={onReplaceOne}
              title="Replace Current Match"
            >
              <span>Replace</span>
            </button>
          )}
          {onReplaceAll && (
            <button
              type="button"
              className="ui-btn ui-btn-solid"
              disabled={!hasQuery || totalMatches === 0}
              onClick={onReplaceAll}
            >
              <Replace size={13} strokeWidth={1.75} />
              <span>Replace All</span>
            </button>
          )}
        </div>
      ) : (
        readOnlyHint && (
          <span style={{ fontSize: 11.5, color: 'var(--ui-text-muted)' }}>{readOnlyHint}</span>
        )
      )}

      <button
        type="button"
        className="ui-btn"
        style={{ marginLeft: 'auto' }}
        onClick={onClose}
        aria-label="Close find bar"
        title="Close (Esc)"
      >
        <X size={14} strokeWidth={1.75} />
      </button>
    </div>
  );
};
