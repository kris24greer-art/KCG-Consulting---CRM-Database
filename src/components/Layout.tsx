import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  ClipboardCheck,
  DollarSign,
  FolderKanban,
  Globe,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  Palette,
  Settings,
  ShieldCheck,
  Target,
  Users,
  X,
} from 'lucide-react';
import type { NavModule, ThemeId } from '../types/crm';
import { THEME_PRESETS } from '../data/themes';

interface LayoutProps {
  activeModule: NavModule;
  onSelectModule: (module: NavModule) => void;
  actionQueueCount: number;
  activeClientsCount: number;
  openBugCount: number;
  dueTasksCount: number;
  notificationCount: number;
  hasCriticalAlert: boolean;
  efficiencyScore: number;
  onOpenNotifications: () => void;
  pinEnabled: boolean;
  onLockNow: () => void;
  activeTheme: ThemeId;
  onCycleTheme: () => void;
  children: ReactNode;
}

interface NavItemDef {
  id: NavModule;
  label: string;
  mobileLabel: string;
  group: 'daily' | 'ops';
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Executive Dashboard', mobileLabel: 'Home', group: 'daily', icon: LayoutDashboard },
  { id: 'goals', label: 'Goals & Roadmap', mobileLabel: 'Goals', group: 'daily', icon: Target },
  { id: 'tasks', label: 'Daily Follow-Ups', mobileLabel: 'Tasks', group: 'daily', icon: ClipboardCheck },
  { id: 'websites', label: 'Live Websites', mobileLabel: 'Sites', group: 'daily', icon: Globe },
  { id: 'pipeline', label: 'Sales Pipeline', mobileLabel: 'Pipeline', group: 'daily', icon: Kanban },
  { id: 'clients', label: 'Active Clients', mobileLabel: 'Clients', group: 'daily', icon: Users },
  { id: 'efficiency', label: 'Ops & Oregon Legal', mobileLabel: 'Ops & Legal', group: 'ops', icon: ShieldCheck },
  { id: 'billing', label: 'Revenue & Billing', mobileLabel: 'Billing', group: 'ops', icon: DollarSign },
  { id: 'vault', label: 'Links & Demos Vault', mobileLabel: 'Vault', group: 'ops', icon: FolderKanban },
  { id: 'settings', label: 'Settings & Backup', mobileLabel: 'Settings', group: 'ops', icon: Settings },
];

const MOBILE_PRIMARY_IDS: NavModule[] = ['dashboard', 'goals', 'tasks', 'websites'];
const MOBILE_MORE_ITEMS = NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_IDS.includes(i.id));

export function Layout({
  activeModule,
  onSelectModule,
  actionQueueCount,
  activeClientsCount,
  openBugCount,
  dueTasksCount,
  notificationCount,
  hasCriticalAlert,
  efficiencyScore,
  onOpenNotifications,
  pinEnabled,
  onLockNow,
  activeTheme,
  onCycleTheme,
  children,
}: LayoutProps) {
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];
  const currentThemeMeta =
    THEME_PRESETS.find((t) => t.id === activeTheme) ?? THEME_PRESETS[0];

  const isMoreActive = MOBILE_MORE_ITEMS.some((i) => i.id === activeModule);

  const getBadgeForItem = (id: NavModule): { text: string; tone: 'rose' | 'accent' | 'muted' } | null => {
    if (id === 'websites' && openBugCount > 0) {
      return { text: String(openBugCount), tone: 'rose' };
    }
    if (id === 'tasks' && dueTasksCount > 0) {
      return { text: String(dueTasksCount), tone: 'accent' };
    }
    if (id === 'dashboard' && actionQueueCount > 0) {
      return { text: String(actionQueueCount), tone: 'accent' };
    }
    if (id === 'clients' && activeClientsCount > 0) {
      return { text: String(activeClientsCount), tone: 'muted' };
    }
    if (id === 'efficiency') {
      return { text: `${efficiencyScore}%`, tone: 'muted' };
    }
    return null;
  };

  const renderDesktopNavGroup = (title: string, items: NavItemDef[]) => (
    <div>
      <div className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted/80">
        {title}
      </div>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const badge = getBadgeForItem(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-accent/15 text-accent-hi border border-accent/35'
                  : 'text-muted border border-transparent hover:bg-surface hover:text-ink'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-accent' : 'text-muted'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {badge && (
                <span
                  className={`tabular-nums text-xs font-semibold shrink-0 ${
                    badge.tone === 'rose'
                      ? 'text-status-rose'
                      : badge.tone === 'accent'
                      ? 'text-accent-hi'
                      : 'text-muted'
                  }`}
                >
                  {badge.text}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 border-r border-hairline bg-sidebar"
      >
        <div className="flex items-center justify-between gap-2 px-5 py-5 border-b border-hairline">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 font-display text-xs font-extrabold tracking-tight text-accent-hi">
              KCG
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold tracking-tight text-ink truncate">
                KCG Consulting
              </div>
              <div className="text-[11px] text-muted truncate">
                Owner Hub · Central Point
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Open notifications (${notificationCount} alerts)`}
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              hasCriticalAlert
                ? 'border-status-rose/45 bg-status-rose/10 text-status-rose hover:bg-status-rose/20'
                : 'border-hairline bg-surface text-muted hover:text-accent-hi hover:border-accent/50'
            }`}
          >
            <Bell className="h-4 w-4" />
            {notificationCount > 0 && (
              <span
                className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums ${
                  hasCriticalAlert
                    ? 'bg-status-rose text-white'
                    : 'bg-accent text-accent-ink'
                }`}
              >
                {notificationCount}
              </span>
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {renderDesktopNavGroup(
            'Daily Command',
            NAV_ITEMS.filter((i) => i.group === 'daily')
          )}
          {renderDesktopNavGroup(
            'Business Ops',
            NAV_ITEMS.filter((i) => i.group === 'ops')
          )}
        </nav>

        <div className="p-3.5 border-t border-hairline space-y-2">
          <button
            type="button"
            onClick={onCycleTheme}
            title={`Switch color theme (${THEME_PRESETS.findIndex((t) => t.id === activeTheme) + 1} of ${THEME_PRESETS.length})`}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent-hi transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Palette className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">{currentThemeMeta.name.split('&')[0].trim()}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] text-muted tabular-nums">
                {THEME_PRESETS.findIndex((t) => t.id === activeTheme) + 1}/{THEME_PRESETS.length}
              </span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {currentThemeMeta.swatches.map((hex, i) => (
                  <span
                    key={i}
                    className="h-2.5 w-2.5 rounded-full border border-hairline"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onLockNow}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent-hi transition-colors whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5 text-accent" />
            <span>{pinEnabled ? 'Field Privacy Lock' : 'Quick Privacy Lock'}</span>
          </button>

          <div className="px-1 pt-0.5 text-[11px] text-muted flex items-center justify-between">
            <span>Kris Greer</span>
            <span className="tabular-nums">kcgconsultingor.com</span>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (48px) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 flex items-center justify-between gap-2 border-b border-hairline bg-canvas/95 backdrop-blur-md px-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/40 font-display text-[11px] font-extrabold text-accent-hi">
            KCG
          </div>
          <span className="font-display text-sm font-bold text-ink truncate">
            {currentItem.label}
          </span>
        </div>
        <div className="flex items-center">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Open notifications (${notificationCount} alerts)`}
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:text-accent-hi transition-colors"
          >
            <Bell className={`h-4 w-4 ${hasCriticalAlert ? 'text-status-rose' : ''}`} />
            {notificationCount > 0 && (
              <span
                className={`absolute top-2 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center text-[9px] font-bold tabular-nums ${
                  hasCriticalAlert
                    ? 'bg-status-rose text-white'
                    : 'bg-accent text-accent-ink'
                }`}
              >
                {notificationCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onCycleTheme}
            aria-label="Switch color theme"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:text-accent-hi transition-colors"
          >
            <Palette className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onLockNow}
            aria-label="Activate field privacy lock"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:text-accent-hi transition-colors"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-10 min-w-0">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-5 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (56px; combined with 48px top bar = 104px = 12.3% <= 15%) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-hairline bg-sidebar/95 backdrop-blur-md grid grid-cols-5"
      >
        {MOBILE_PRIMARY_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const badge = getBadgeForItem(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMoreSheetOpen(false);
                onSelectModule(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
                isActive ? 'text-accent-hi' : 'text-muted'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-[19px] w-[19px] ${
                    isActive ? 'text-accent' : 'text-muted'
                  }`}
                />
                {badge && (id === 'websites' || id === 'tasks') && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full flex items-center justify-center text-[9px] font-bold tabular-nums ${
                      badge.tone === 'rose'
                        ? 'bg-status-rose text-white'
                        : 'bg-accent text-accent-ink'
                    }`}
                  >
                    {badge.text}
                  </span>
                )}
              </div>
              <span className="mt-0.5 text-[10px] font-medium leading-tight truncate max-w-full">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          aria-expanded={moreSheetOpen}
          aria-label="Open more CRM modules"
          className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
            moreSheetOpen || isMoreActive ? 'text-accent-hi' : 'text-muted'
          }`}
        >
          <LayoutGrid
            className={`h-[19px] w-[19px] ${
              moreSheetOpen || isMoreActive ? 'text-accent' : 'text-muted'
            }`}
          />
          <span className="mt-0.5 text-[10px] font-medium leading-tight">More</span>
        </button>
      </nav>

      {/* Mobile 3D Glassmorphic Bottom Sheet for Secondary Modules */}
      <AnimatePresence>
        {moreSheetOpen && (
          <div
            className="lg:hidden fixed inset-0 z-50 flex items-end scene-3d"
            role="dialog"
            aria-modal="true"
            aria-label="More CRM modules"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreSheetOpen(false)}
              className="fixed inset-0 bg-canvas/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%', rotateX: 12 }}
              animate={{ y: 0, rotateX: 0 }}
              exit={{ y: '100%', rotateX: 8 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              className="relative z-10 w-full rounded-t-3xl border-t border-hairline glass-layover p-5 pb-8"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="font-display text-sm font-bold text-ink">
                  CRM Modules &amp; Business Ops
                </span>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  aria-label="Close menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {MOBILE_MORE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  const badge = getBadgeForItem(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMoreSheetOpen(false);
                        onSelectModule(item.id);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                        isActive
                          ? 'border-accent/45 bg-accent/15 text-accent-hi'
                          : 'border-hairline bg-surface text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0 text-accent" />
                        <span className="text-xs font-semibold truncate">
                          {item.mobileLabel}
                        </span>
                      </span>
                      {badge && (
                        <span className="text-[11px] font-semibold text-muted tabular-nums">
                          {badge.text}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
