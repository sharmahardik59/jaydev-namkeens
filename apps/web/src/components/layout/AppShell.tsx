import React from 'react';
import { NavLink } from 'react-router-dom';
import type { UserRole } from '@jaydev/domain';
import type { SupportedLocale, TranslationDictionary } from '@jaydev/i18n';
import { BrandLogo } from '../common/BrandLogo';
import { ConnectivityBanner } from '../common/ConnectivityBanner';

interface Props {
  role: UserRole;
  t: TranslationDictionary;
  locale: SupportedLocale;
  onChangeLocale: (l: SupportedLocale) => void;
  isOnline: boolean;
  onToggleTheme: () => void;
  onRequestSignOut: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<Props> = ({
  role,
  t,
  locale,
  onChangeLocale,
  isOnline,
  onToggleTheme,
  onRequestSignOut,
  children,
}) => {
  const navItems =
    role === 'admin'
      ? [
          { to: '/admin', label: t.navDashboard },
          { to: '/admin/inventory', label: t.navInventory },
          { to: '/admin/orders', label: t.navOrders },
          { to: '/admin/bills', label: t.navBills },
          { to: '/admin/settings', label: t.navSettings },
        ]
      : [
          { to: '/store/catalog', label: t.navCatalog },
          { to: '/store/orders', label: t.navMyOrders },
          { to: '/store/bills', label: t.navMyBills },
          { to: '/store/settings', label: t.navSettings },
        ];

  return (
    <div className="min-h-screen flex flex-col">
      <ConnectivityBanner isOnline={isOnline} onlineText={t.statusOnline} offlineText={t.statusOffline} />
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r p-5 md:flex" style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}>
          <div>
            <div className="flex items-center gap-3 pb-6">
              <BrandLogo size={42} />
              <div>
                <p className="font-display text-lg leading-tight">{t.brandName}</p>
                <p className="text-xs opacity-70">{role === 'admin' ? 'Sihunj Chowkdi Hub' : 'Store Partner'}</p>
              </div>
            </div>
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive ? 'text-white' : 'opacity-80 hover:opacity-100'}`
                  }
                  style={({ isActive }) => (isActive ? { backgroundColor: 'var(--jn-primary)' } : undefined)}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--jn-outline)' }}>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {isOnline ? t.statusOnline : t.statusStoreWindow}
            </p>
            <button type="button" onClick={onRequestSignOut} className="w-full rounded-xl border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--jn-outline)' }}>
              {t.signOutConfirm}
            </button>
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b px-6 py-3.5" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
            <span className="font-display text-lg">{t.brandName}</span>
            <div className="flex items-center gap-3">
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => onChangeLocale(e.target.value as SupportedLocale)}
                className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
              >
                <option value="en">English</option>
                <option value="gu">ગુજરાતી</option>
                <option value="hi">हिन्दी</option>
                <option value="mr">मराठी</option>
              </select>
              <button type="button" onClick={onToggleTheme} className="rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--jn-outline)' }}>
                Theme
              </button>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-6">{children}</main>
        </div>
      </div>
    </div>
  );
};
