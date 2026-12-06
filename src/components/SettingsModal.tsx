import React from 'react';
import {
  Check,
  Download,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  SpellCheck,
} from 'lucide-react';
import type { OtaUpdatePreferences, OtaUpdateState } from '../types/document';
import { ModalShell } from './Modals';
import { isAndroidNative } from '../utils/androidZoom';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  otaPrefs: OtaUpdatePreferences;
  otaState: OtaUpdateState;
  onUpdateOtaPrefs: (patch: Partial<OtaUpdatePreferences>) => void;
  onCheckNow: () => void;
  onInstallOrDownload: () => void;
  onOpenTheme?: () => void;
  onOpenCustomizeToolbar?: () => void;
  onOpenSpellcheck?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  otaPrefs,
  otaState,
  onUpdateOtaPrefs,
  onCheckNow,
  onInstallOrDownload,
  onOpenTheme,
  onOpenCustomizeToolbar,
  onOpenSpellcheck,
}) => {
  const isChecking = otaState.stage === 'checking';
  const isDownloading = otaState.stage === 'downloading';
  const isInstalling = otaState.stage === 'installing';
  const hasActionableUpdate = otaState.stage === 'available' || otaState.stage === 'ready';
  const isAndroid = isAndroidNative();
  const isDesktop = Boolean(window.markDesktop?.isElectron);

  const lastCheckedLabel = React.useMemo(() => {
    const raw = otaState.lastCheckedAt || otaPrefs.lastCheckedAt;
    if (!raw) return 'Never';
    try {
      return new Date(raw).toLocaleString();
    } catch {
      return raw;
    }
  }, [otaState.lastCheckedAt, otaPrefs.lastCheckedAt]);

  const statusBadge = React.useMemo(() => {
    switch (otaState.stage) {
      case 'checking':
        return { text: 'Checking...', bg: '#DBEAFE', color: '#1E40AF' };
      case 'downloading':
        return {
          text: `Downloading ${otaState.progress ?? 0}%`,
          bg: '#DBEAFE',
          color: '#1E40AF',
        };
      case 'ready':
        return { text: 'Ready to Install', bg: '#DCFCE7', color: '#166534' };
      case 'available':
        return { text: `Update ${otaState.latestTag || ''} Available`, bg: '#FEF3C7', color: '#92400E' };
      case 'installing':
        return { text: 'Installing...', bg: '#DCFCE7', color: '#166534' };
      case 'up-to-date':
        return !otaPrefs.autoCheck
          ? { text: 'Auto-Update Off', bg: '#E5E7EB', color: '#374151' }
          : { text: 'Up to date', bg: '#DCFCE7', color: '#166534' };
      case 'error':
        return { text: 'Failed', bg: '#FEE2E2', color: '#991B1B' };
      default:
        return otaPrefs.autoCheck
          ? { text: 'Auto-Update On', bg: '#DCFCE7', color: '#166534' }
          : { text: 'Auto-Update Off', bg: '#E5E7EB', color: '#374151' };
    }
  }, [otaState.stage, otaState.progress, otaState.latestTag, otaPrefs.autoCheck]);

  const installButtonLabel = React.useMemo(() => {
    if (otaState.stage === 'ready') {
      if (isAndroid) {
        return otaState.needsAndroidPermission
          ? 'Allow App Installs'
          : 'Install Update';
      }
      if (isDesktop) return 'Install & Restart';
      return 'Download Update';
    }
    if (otaState.stage === 'available') {
      if (isAndroid || isDesktop) return 'Download Update';
      return 'Download Update';
    }
    return '';
  }, [otaState.stage, otaState.needsAndroidPermission, isAndroid, isDesktop]);

  return (
    <ModalShell open={open} onClose={onClose} title="Settings" width={480}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            padding: 14,
            borderRadius: 'var(--radius-md)',
            background: 'var(--ui-surface)',
            border: '1px solid var(--ui-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>Updates</div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 999,
                background: statusBadge.bg,
                color: statusBadge.color,
              }}
            >
              {statusBadge.text}
            </span>
          </div>

          <label style={toggleRowStyle}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>Automatic updates</span>
            <input
              type="checkbox"
              aria-label="Automatic updates"
              checked={otaPrefs.autoCheck}
              onChange={(e) => onUpdateOtaPrefs({ autoCheck: e.target.checked })}
            />
          </label>

          <label
            style={{
              ...toggleRowStyle,
              opacity: otaPrefs.autoCheck ? 1 : 0.6,
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 13 }}>Download updates automatically</span>
            <input
              type="checkbox"
              aria-label="Download updates automatically"
              checked={otaPrefs.autoDownloadAndInstall}
              disabled={!otaPrefs.autoCheck}
              onChange={(e) => onUpdateOtaPrefs({ autoDownloadAndInstall: e.target.checked })}
            />
          </label>

          <div
            style={{
              padding: 10,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--ui-surface-elevated)',
              border: '1px solid var(--ui-border)',
              fontSize: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <span>Version {otaState.currentVersion}</span>
              <span style={{ color: 'var(--ui-text-muted)' }}>Checked: {lastCheckedLabel}</span>
            </div>
            {otaState.message && (
              <div
                style={{
                  color: otaState.stage === 'error' ? '#B91C1C' : 'var(--ui-text-muted)',
                  fontWeight: otaState.stage === 'error' ? 500 : 400,
                }}
              >
                {otaState.message}
              </div>
            )}
            {isDownloading && typeof otaState.progress === 'number' && (
              <div
                style={{
                  width: '100%',
                  height: 7,
                  borderRadius: 999,
                  background: 'var(--ui-border)',
                  overflow: 'hidden',
                  marginTop: 2,
                }}
              >
                <div
                  style={{
                    width: `${Math.max(4, otaState.progress)}%`,
                    height: '100%',
                    background: 'var(--ui-primary)',
                    transition: 'width 180ms ease',
                  }}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ui-btn"
              style={{ border: '1px solid var(--ui-border)' }}
              disabled={isChecking || isDownloading || isInstalling}
              onClick={onCheckNow}
            >
              <RefreshCw size={14} />
              <span>{isChecking ? 'Checking...' : 'Check for Updates'}</span>
            </button>

            {hasActionableUpdate && installButtonLabel && (
              <button
                type="button"
                className="ui-btn ui-btn-solid"
                disabled={isDownloading || isInstalling}
                onClick={onInstallOrDownload}
              >
                <Download size={14} />
                <span>{installButtonLabel}</span>
              </button>
            )}
          </div>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-md)',
            background: 'var(--ui-surface)',
            border: '1px solid var(--ui-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--ui-text-muted)' }}>
            Preferences
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onOpenTheme && (
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)' }}
                onClick={() => {
                  onClose();
                  onOpenTheme();
                }}
              >
                <Palette size={14} />
                <span>Theme</span>
              </button>
            )}
            {onOpenSpellcheck && (
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)' }}
                onClick={() => {
                  onClose();
                  onOpenSpellcheck();
                }}
              >
                <SpellCheck size={14} />
                <span>Spellcheck</span>
              </button>
            )}
            {onOpenCustomizeToolbar && (
              <button
                type="button"
                className="ui-btn"
                style={{ border: '1px solid var(--ui-border)' }}
                onClick={() => {
                  onClose();
                  onOpenCustomizeToolbar();
                }}
              >
                <SlidersHorizontal size={14} />
                <span>Toolbar</span>
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="ui-btn ui-btn-solid" onClick={onClose}>
            <Check size={15} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

const toggleRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  padding: '9px 11px',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--ui-border)',
  background: 'var(--ui-surface-elevated)',
  cursor: 'pointer',
};
