import React, { useState } from 'react';
import { ACCENT_PRESETS, type AccentPresetId, type ThemeMode } from '@jaydev/design-tokens';
import type { AppRuntimeFlags } from '@jaydev/domain';
import type { SupportedLocale, TranslationDictionary } from '@jaydev/i18n';
import { useAppAlert } from '../../hooks/useAppAlert';

interface Props {
  t: TranslationDictionary;
  mode: ThemeMode;
  onSetMode: (m: ThemeMode) => void;
  accentId: AccentPresetId;
  onSetAccent: (a: AccentPresetId) => void;
  locale: SupportedLocale;
  onSetLocale: (l: SupportedLocale) => void;
  isAdmin: boolean;
  runtimeFlags?: AppRuntimeFlags;
  onUpdateRuntimeFlags?: (patch: Partial<AppRuntimeFlags>) => Promise<void> | void;
  onRunThreeMonthBackup: () => void;
  onSignOut: () => void;
}

export const SettingsPage: React.FC<Props> = ({
  t,
  mode,
  onSetMode,
  accentId,
  onSetAccent,
  locale,
  onSetLocale,
  isAdmin,
  runtimeFlags,
  onUpdateRuntimeFlags,
  onRunThreeMonthBackup,
  onSignOut,
}) => {
  const { showConfirm } = useAppAlert();
  const [minVer, setMinVer] = useState(runtimeFlags?.minSupportedVersion ?? '1.0.0');
  const [latestVer, setLatestVer] = useState(runtimeFlags?.latestVersion ?? '1.0.0');

  return (
    <section className="max-w-3xl space-y-6">
      <h1 className="font-display text-3xl">{t.navSettings}</h1>

      <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
        <h2 className="font-display text-lg">{t.themeSectionTitle}</h2>
        <div className="flex gap-3">
          {(['light', 'dark'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onSetMode(m)}
              className="rounded-xl border px-4 py-2 text-sm font-semibold capitalize"
              style={mode === m ? { backgroundColor: 'var(--jn-primary)', color: '#fff', borderColor: 'transparent' } : { borderColor: 'var(--jn-outline)' }}
            >
              {m} Mode
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          {Object.values(ACCENT_PRESETS).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSetAccent(preset.id)}
              className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: accentId === preset.id ? preset.swatch : 'var(--jn-outline)' }}
            >
              <span className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.swatch }} />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border p-6 space-y-3" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
        <h2 className="font-display text-lg">{t.languageSectionTitle}</h2>
        <div className="flex flex-wrap gap-2">
          {([['en', 'English'], ['gu', 'ગુજરાતી'], ['hi', 'हिन्दी'], ['mr', 'मराठी']] as const).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => onSetLocale(code)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={locale === code ? { backgroundColor: 'var(--jn-primary)', color: '#fff', borderColor: 'transparent' } : { borderColor: 'var(--jn-outline)' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isAdmin && runtimeFlags && onUpdateRuntimeFlags && (
        <div className="rounded-2xl border p-6 space-y-4" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
          <div>
            <h2 className="font-display text-lg">App Availability &amp; Version Controls</h2>
            <p className="text-sm opacity-75">
              All switches stay off by default. Turning on Maintenance or Coming Soon immediately locks both Web and Mobile apps for all users.
            </p>
          </div>

          <div className="space-y-3">
            {([
              ['maintenanceEnabled', 'Under Maintenance Screen', 'Blocks the entire Web and Mobile app with a maintenance notice.'],
              ['comingSoonEnabled', 'Coming Soon Screen', 'Blocks the entire Web and Mobile app with a launch announcement.'],
              ['versionCheckEnabled', 'App Version Check', 'Checks whether installed apps meet your version requirements.'],
              ['forceUpdateEnabled', 'Required Update Lock', 'Blocks older versions until users update to the minimum version.'],
              ['softUpdateEnabled', 'Optional Update Banner', 'Shows a dismissible update reminder when a newer version is available.'],
            ] as const).map(([key, label, hint]) => (
              <label key={key} className="flex items-start justify-between gap-4 rounded-xl border p-3.5 cursor-pointer" style={{ borderColor: 'var(--jn-outline)' }}>
                <div>
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="text-xs opacity-70">{hint}</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(runtimeFlags[key])}
                  onChange={(e) => void onUpdateRuntimeFlags({ [key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-orange-600"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="space-y-1 text-xs font-medium">
              <span>Minimum Supported Version</span>
              <input
                type="text"
                value={minVer}
                onChange={(e) => setMinVer(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ borderColor: 'var(--jn-outline)' }}
              />
            </label>
            <label className="space-y-1 text-xs font-medium">
              <span>Latest Available Version</span>
              <input
                type="text"
                value={latestVer}
                onChange={(e) => setLatestVer(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
                style={{ borderColor: 'var(--jn-outline)' }}
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              void onUpdateRuntimeFlags({
                minSupportedVersion: minVer.trim() || '1.0.0',
                latestVersion: latestVer.trim() || '1.0.0',
              })
            }
            className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--jn-primary)' }}
          >
            Save Version Numbers
          </button>
        </div>
      )}

      {isAdmin && (
        <div className="rounded-2xl border p-6 space-y-3" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
          <h2 className="font-display text-lg">3-Month Backup &amp; Record Cleanup</h2>
          <p className="text-sm opacity-75">Upload a verified backup copy before clearing records older than 3 months from this device.</p>
          <button
            type="button"
            onClick={() =>
              showConfirm({
                title: t.backupConfirmTitle,
                message: t.backupConfirmMessage,
                confirmLabel: t.backupConfirmAction,
                cancelLabel: t.cancel,
                onConfirm: onRunThreeMonthBackup,
              })
            }
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--jn-primary)' }}
          >
            {t.saveBackupAndClean}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() =>
          showConfirm({
            title: t.signOutTitle,
            message: t.signOutMessage,
            confirmLabel: t.signOutConfirm,
            cancelLabel: t.cancel,
            destructive: true,
            onConfirm: onSignOut,
          })
        }
        className="rounded-xl border border-red-600 px-5 py-2.5 text-sm font-semibold text-red-600"
      >
        {t.signOutConfirm}
      </button>
    </section>
  );
};
