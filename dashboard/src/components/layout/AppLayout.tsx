import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Bell, CalendarDays, Clock, Languages, LayoutDashboard, LogOut, Menu, Moon, Search, Sun, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TranslationKey } from '../../i18n/en';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useAuth } from '../../auth/AuthProvider';
import { useEmployees } from '../../features/employees/useEmployees';
import { useTimeEntries } from '../../features/time-entries/api';
import { todayDate } from '../../lib/time';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/shadcn/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/shadcn/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/shadcn/command';
import { LogoMark } from '../ui/LogoMark';
import { PersonAvatar } from '../ui/PersonAvatar';
import { GlassIconButton } from '../ui/GlassIconButton';

interface NavItem {
  readonly to: string;
  readonly labelKey: TranslationKey;
  readonly icon: LucideIcon;
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/time-entries', labelKey: 'nav.timeEntries', icon: Clock },
  { to: '/shifts', labelKey: 'nav.shiftsReports', icon: CalendarDays },
  { to: '/employees', labelKey: 'nav.employees', icon: Users },
];

function Brand({ isCompact }: { isCompact: boolean }): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className={cn('flex h-20 items-center gap-2.5 px-5', isCompact && 'md:justify-center md:px-0 lg:justify-start lg:px-5')}>
      <LogoMark />
      <div className={cn('min-w-0 leading-tight', isCompact && 'md:hidden lg:block')}>
        <p className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">{t('app.name')}</p>
        <p className="truncate text-[10px] font-medium tracking-[0.14em] text-slate-600 uppercase dark:text-slate-400">
          {t('app.adminConsole')}
        </p>
      </div>
    </div>
  );
}

function NavLinks({ isCompact }: { isCompact: boolean }): React.JSX.Element {
  const { t, dir } = useI18n();
  return (
    <nav aria-label={t('nav.main')} className={cn('flex-1 space-y-1 px-4 py-2', isCompact && 'md:px-3 lg:px-4')}>
      {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => {
        const link = (
          <NavLink
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'group flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-blue-500/40',
                isCompact && 'md:justify-center md:px-0 lg:justify-start lg:px-3',
                isActive
                  ? 'glass-active font-medium text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,.06),0_4px_12px_rgba(59,91,219,.08)] dark:text-white'
                  : 'text-slate-700 hover:bg-white/40 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'size-[18px] shrink-0',
                    isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400',
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className={cn(isCompact && 'md:sr-only lg:not-sr-only')}>{t(labelKey)}</span>
              </>
            )}
          </NavLink>
        );
        if (!isCompact) return <div key={to}>{link}</div>;
        return (
          <Tooltip key={to}>
            {/* Not asChild on the NavLink itself: Radix Slot merges className as strings and would
                stringify NavLink's className function, giving every item the active styles. */}
            <TooltipTrigger asChild>
              <div>{link}</div>
            </TooltipTrigger>
            <TooltipContent side={dir === 'rtl' ? 'left' : 'right'} className="lg:hidden">
              {t(labelKey)}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}

function HeaderTooltip({ label, children }: { label: string; children: ReactNode }): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Search pill → command palette of pages and employees (Ctrl/⌘ + K). */
function SearchPalette(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const employees = useEmployees();

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setIsOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (path: string): void => {
    setIsOpen(false);
    void navigate(path);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t('header.searchLabel')}
        className="flex h-9 items-center gap-2 rounded-xl border border-white/70 bg-white/55 px-2.5 text-sm text-slate-600 shadow-sm backdrop-blur-md transition-colors hover:bg-white/80 focus-visible:ring-[3px] focus-visible:ring-blue-500/40 focus-visible:outline-none sm:w-40 lg:w-48 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden flex-1 text-start sm:inline">{t('header.search')}</span>
        <kbd className="hidden rounded border border-slate-300/70 px-1 text-[10px] text-slate-500 lg:inline dark:border-white/15 dark:text-slate-400" dir="ltr">
          Ctrl K
        </kbd>
      </button>
      <CommandDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title={t('header.searchLabel')}
        description={t('header.searchPlaceholder')}
        closeLabel={t('common.close')}
      >
        <CommandInput placeholder={t('header.searchPlaceholder')} />
        <CommandList>
          <CommandEmpty>{t('header.searchEmpty')}</CommandEmpty>
          <CommandGroup heading={t('header.searchPages')}>
            {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
              <CommandItem key={to} value={`page ${t(labelKey)}`} onSelect={() => go(to)}>
                <Icon aria-hidden="true" />
                {t(labelKey)}
              </CommandItem>
            ))}
          </CommandGroup>
          {(employees.data ?? []).length > 0 ? (
            <CommandGroup heading={t('header.searchEmployees')}>
              {(employees.data ?? []).map((employee) => (
                <CommandItem
                  key={employee.id}
                  value={`${employee.name} ${employee.email}`}
                  onSelect={() => go(`/time-entries?userId=${encodeURIComponent(employee.id)}`)}
                >
                  <PersonAvatar name={employee.name} className="size-6 text-[10px]" />
                  <span className="truncate">{employee.name}</span>
                  <span className="ms-auto truncate text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                    {employee.email}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </CommandDialog>
    </>
  );
}

/** Bell with a red dot when someone arrived late today; lists them. */
function Notifications(): React.JSX.Element {
  const { t, format } = useI18n();
  const navigate = useNavigate();
  const today = todayDate();
  const entries = useTimeEntries({ from: today, to: today, pageSize: 100 });
  const late = (entries.data?.items ?? []).filter((entry) => entry.isLate);

  return (
    <DropdownMenu>
      <HeaderTooltip label={t('header.notifications')}>
        <DropdownMenuTrigger asChild>
          <GlassIconButton aria-label={t('header.notifications')}>
            <Bell className="size-4" aria-hidden="true" />
            {late.length > 0 ? (
              <span className="absolute end-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" aria-hidden="true" />
            ) : null}
          </GlassIconButton>
        </DropdownMenuTrigger>
      </HeaderTooltip>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>{t('header.lateToday')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {late.length === 0 ? (
          <p className="px-2.5 py-3 text-sm text-slate-600 dark:text-slate-400">{t('header.notificationsEmpty')}</p>
        ) : (
          late.slice(0, 6).map((entry) => (
            <DropdownMenuItem key={entry.id} onSelect={() => void navigate(`/time-entries?userId=${encodeURIComponent(entry.userId)}`)}>
              <span className="h-8 w-[3px] shrink-0 rounded-full bg-rose-500" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{entry.employeeName}</span>
                <span className="block text-xs text-slate-600 dark:text-slate-400">
                  {t('entries.late', { minutes: format.number(entry.lateMinutes) })} · {format.time(entry.clockIn)}
                </span>
              </span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void navigate('/time-entries')}>
          <Clock aria-hidden="true" />
          {t('header.viewEntries')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Glass shell from the owner's reference: on lg+ a floating panel with a blue → violet gradient
 * frame; on tablet an edge-to-edge surface with an icon-only sidebar; on phones a Sheet drawer.
 */
export function AppLayout(): React.JSX.Element {
  const { t, language, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { session, signOut } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setIsDrawerOpen(false), [location.pathname]);

  const metadataName: unknown = session?.user.user_metadata['name'];
  const email = session?.user.email ?? '';
  const displayName = typeof metadataName === 'string' && metadataName.trim() ? metadataName : email.split('@')[0] ?? '';

  const handleSignOut = async (): Promise<void> => {
    try {
      await signOut();
      toast.success(t('header.signOut'));
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('error.generic'));
    }
  };

  const toggleLanguage = (): void => {
    const next = language === 'en' ? 'ar' : 'en';
    setLanguage(next);
    toast.success(next === 'ar' ? 'العربية' : 'English');
  };

  const handleToggleTheme = (): void => {
    toggleTheme();
    toast.success(theme === 'dark' ? t('header.themeLight') : t('header.themeDark'));
  };

  const themeLabel = theme === 'dark' ? t('header.themeLight') : t('header.themeDark');

  return (
    <TooltipProvider>
      <div className="min-h-dvh">
        <div className="lg:h-dvh">
          <div className="surface-bg relative flex min-h-dvh lg:h-full lg:min-h-0 lg:overflow-hidden">
            <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-white/60 md:flex md:w-[76px] lg:static lg:h-auto lg:w-60 dark:border-white/10">
              <Brand isCompact />
              <NavLinks isCompact />
            </aside>

            <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
              <SheetContent closeLabel={t('nav.closeMenu')}>
                <SheetTitle>{t('nav.main')}</SheetTitle>
                <SheetDescription>{t('app.adminConsole')}</SheetDescription>
                <Brand isCompact={false} />
                <NavLinks isCompact={false} />
              </SheetContent>
            </Sheet>

            <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
              <header className="flex flex-wrap items-center gap-3 px-4 pt-5 pb-2 sm:px-6 lg:px-7 lg:pt-6">
                <GlassIconButton className="md:hidden" aria-label={t('nav.openMenu')} onClick={() => setIsDrawerOpen(true)}>
                  <Menu className="size-4" aria-hidden="true" />
                </GlassIconButton>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <PersonAvatar name={displayName || email} className="size-10 text-sm ring-2 ring-white" />
                  <div className="min-w-0 leading-tight">
                    <p className="text-[13px] text-slate-600 dark:text-slate-400">{t('header.welcome')}</p>
                    <p className="truncate text-xl font-semibold text-slate-900 dark:text-white">{displayName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SearchPalette />
                  <HeaderTooltip label={t('header.languageLabel')}>
                    <GlassIconButton aria-label={t('header.languageLabel')} onClick={toggleLanguage}>
                      <Languages className="size-4" aria-hidden="true" />
                    </GlassIconButton>
                  </HeaderTooltip>
                  <HeaderTooltip label={themeLabel}>
                    <GlassIconButton aria-label={themeLabel} onClick={handleToggleTheme}>
                      {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
                    </GlassIconButton>
                  </HeaderTooltip>
                  <Notifications />
                  <HeaderTooltip label={`${t('header.signOut')} · ${email}`}>
                    <GlassIconButton aria-label={t('header.signOut')} onClick={() => void handleSignOut()}>
                      <LogOut className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                    </GlassIconButton>
                  </HeaderTooltip>
                </div>
              </header>
              <main className="w-full flex-1 px-4 py-4 sm:px-6 lg:px-7 lg:pb-7">
                <Outlet />
              </main>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
