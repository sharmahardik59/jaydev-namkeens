import React from 'react';
import type { AppGateDecision } from '@jaydev/domain';

interface BlockerProps {
  decision: AppGateDecision;
  checking: boolean;
  onRefresh: () => void;
}

export const AppGateBlocker: React.FC<BlockerProps> = ({ decision, checking, onRefresh }) => {
  const isMaintenance = decision.decision === 'block_maintenance';
  const isComingSoon = decision.decision === 'block_coming_soon';
  const isForceUpdate = decision.decision === 'block_force_update';

  const badgeLabel = isMaintenance
    ? 'Scheduled Maintenance'
    : isComingSoon
      ? 'Launching Soon'
      : 'Update Required';

  const handlePrimaryAction = () => {
    if (isForceUpdate) {
      window.location.reload();
      return;
    }
    onRefresh();
  };

  return (
    <main
      className="min-h-screen w-full flex items-center justify-center p-6"
      style={{ background: 'var(--jn-surface, #FFF8F5)', color: 'var(--jn-on-surface, #2A180D)' }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="app-gate-title"
    >
      <div
        className="w-full max-w-lg rounded-3xl border p-8 text-center shadow-lg space-y-5"
        style={{
          background: 'var(--jn-surface-lowest, #FFFFFF)',
          borderColor: 'var(--jn-outline, #E6D5C7)',
        }}
      >
        <div
          className="mx-auto inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide uppercase"
          style={{ backgroundColor: 'var(--jn-primary, #C86A00)', color: '#FFFFFF' }}
        >
          {badgeLabel}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-60">
            Jaydev Namkeens · Sihunj Chowkdi, Gujarat
          </p>
          <h1 id="app-gate-title" className="font-display text-2xl sm:text-3xl font-bold">
            {decision.title}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed opacity-80">{decision.message}</p>
        </div>

        {decision.expectedReturnText && (
          <div
            className="rounded-2xl px-4 py-3 text-sm font-medium"
            style={{ background: 'var(--jn-surface-low, #FDF3EA)' }}
          >
            Expected availability: {decision.expectedReturnText}
          </div>
        )}

        {isForceUpdate && decision.currentVersion && decision.targetVersion && (
          <div
            className="rounded-2xl px-4 py-3 text-xs sm:text-sm opacity-85"
            style={{ background: 'var(--jn-surface-low, #FDF3EA)' }}
          >
            Current version: <strong>{decision.currentVersion}</strong> · Required version:{' '}
            <strong>{decision.targetVersion}</strong>
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={checking}
            className="w-full sm:w-auto rounded-xl px-6 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            style={{ backgroundColor: 'var(--jn-primary, #C86A00)' }}
          >
            {isForceUpdate ? 'Update & Reload App' : checking ? 'Checking...' : 'Check Again'}
          </button>
        </div>

        {decision.supportPhone && (
          <p className="text-xs opacity-65 pt-2">
            Need urgent wholesale help? Call{' '}
            <a href={`tel:${decision.supportPhone}`} className="underline font-medium">
              {decision.supportPhone}
            </a>
          </p>
        )}
      </div>
    </main>
  );
};

interface SoftUpdateProps {
  decision: AppGateDecision;
  onDismiss: () => void;
}

export const SoftUpdateBanner: React.FC<SoftUpdateProps> = ({ decision, onDismiss }) => (
  <div
    className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-white"
    style={{ backgroundColor: 'var(--jn-primary, #C86A00)' }}
    role="status"
  >
    <span>
      <strong>{decision.title}:</strong> {decision.message}
      {decision.targetVersion ? ` (v${decision.targetVersion})` : ''}
    </span>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-lg bg-white px-3 py-1 text-xs font-semibold"
        style={{ color: 'var(--jn-primary, #C86A00)' }}
      >
        Refresh Now
      </button>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-lg border border-white/50 px-3 py-1 text-xs font-semibold text-white"
      >
        Later
      </button>
    </div>
  </div>
);
