import React from 'react';
import { NavLink } from 'react-router-dom';
import type { UserRole } from '@jaydev/domain';
import type { SupportedLocale, TranslationDictionary } from '@jaydev/i18n';
import { BrandLogo } from '../common/BrandLogo';
import { ConnectivityBanner } from '../common/ConnectivityBanner';
import { MaterialIcon } from '../common/MaterialIcon';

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
          { to: '/admin', label: t.navDashboard, short: 'Home', icon: 'dashboard' },
          { to: '/admin/inventory', label: t.navInventory, short: 'Stock', icon: 'inventory_2' },
          { to: '/admin/orders', label: t.navOrders, short: 'Orders', icon: 'local_shipping' },
          { to: '/admin/bills', label: t.navBills, short: 'Bills', icon: 'receipt_long' },
          { to: '/admin/settings', label: t.navSettings, short: 'Settings', icon: 'settings' },
        ]
      : [
          { to: '/store/catalog', label: t.navCatalog, short: 'Catalog', icon: 'storefront' },
          { to: '/store/orders', label: t.navMyOrders, short: 'Orders', icon: 'local_shipping' },
          { to: '/store/bills', label: t.navMyBills, short: 'Bills', icon: 'receipt_long' },
          { to: '/store/settings', label: t.navSettings, short: 'Settings', icon: 'settings' },
        ];

  return (
    <div className="min-h-screen flex flex-col">
      <ConnectivityBanner isOnline={isOnline} onlineText={t.statusOnline} offlineText={t.statusOffline} />
      <div className="flex flex-1">
        <aside
          className="hidden w-64 shrink-0 flex-col justify-between border-r p-5 md:flex"
          style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
        >
          <div>
            <div className="flex items-center gap-3 pb-6">
              <BrandLogo size={44} />
              <div>
                <p className="font-display text-lg leading-tight">{t.brandName}</p>
                <p className="text-xs opacity-70">
                  {role === 'admin' ? 'Sihunj Chowkdi Hub' : 'Store Partner'}
                </p>
              </div>
            </div>
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      isActive ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
                    }`
                  }
                  style={({ isActive }) =>
                    isActive ? { backgroundColor: 'var(--jn-primary)' } : undefined
                  }
                >
                  {({ isActive }) => (
                    <>
                      <MaterialIcon name={item.icon} size={20} filled={isActive} />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--jn-outline)' }}>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <MaterialIcon name={isOnline ? 'cloud_done' : 'offline_pin'} size={16} />
              <span>{isOnline ? t.statusOnline : t.statusStoreWindow}</span>
            </div>
            <button
              type="button"
              onClick={onRequestSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:opacity-85"
              style={{ borderColor: 'var(--jn-outline)' }}
            >
              <MaterialIcon name="logout" size={16} />
              <span>{t.signOutConfirm}</span>
            </button>
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header
            className="sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 sm:px-6"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <div className="flex items-center gap-2.5">
              <div className="md:hidden">
                <BrandLogo size={32} />
              </div>
              <div>
                <span className="font-display text-lg leading-none">{t.brandName}</span>
                <p className="hidden text-[11px] opacity-65 sm:block">
                  {role === 'admin'
                    ? 'Wholesale Operations & Billing • Sihunj Chowkdi'
                    : 'Wholesale Partner Ordering Portal'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5 rounded-lg border px-2 py-1" style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}>
                <MaterialIcon name="translate" size={15} className="opacity-70" />
                <select
                  aria-label="Language"
                  value={locale}
                  onChange={(e) => onChangeLocale(e.target.value as SupportedLocale)}
                  className="bg-transparent text-xs font-medium outline-none"
                >
                  <option value="en">English</option>
                  <option value="gu">ગુજરાતી</option>
                  <option value="hi">हिन्दी</option>
                  <option value="mr">मराठी</option>
                </select>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors hover:opacity-85"
                style={{ borderColor: 'var(--jn-outline)' }}
              >
                <MaterialIcon name="dark_mode" size={16} />
                <span className="hidden sm:inline">Theme</span>
              </button>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 md:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Stitch Mobile Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t px-1 py-1.5 md:hidden"
        style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                isActive ? 'text-white' : 'opacity-70'
              }`
            }
            style={({ isActive }) =>
              isActive ? { backgroundColor: 'var(--jn-primary)' } : undefined
            }
          >
            {({ isActive }) => (
              <>
                <MaterialIcon name={item.icon} size={18} filled={isActive} />
                <span>{item.short}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
