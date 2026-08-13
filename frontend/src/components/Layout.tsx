import { useState, useMemo, useCallback, useRef, type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../api/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import ChangePasswordModal from './ChangePasswordModal';
import SupportRowsModal from './SupportRowsModal';
import { DashboardIcon, ClipboardIcon, AlertIcon, UsersIcon, LayersIcon, PaletteIcon, LogoutIcon, LockIcon } from './icons';

const navItems = [
  { path: '/', label: 'Dashboard', icon: DashboardIcon, module: 'dashboard' },
  { path: '/komplain', label: 'Komplain', icon: ClipboardIcon, module: 'komplain' },
  { path: '/insiden', label: 'Insiden', icon: AlertIcon, module: 'insiden' },
];

function HamburgerButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="shrink-0 w-9 h-9 rounded-md flex flex-col items-center justify-center gap-1.5 hover:opacity-80"
      style={{ color: 'var(--nav-text)' }}
      title={open ? 'Ciutkan' : 'Buka menu'}
    >
      <span className="block h-0.5 rounded transition-all duration-200"
        style={{ width: 18, background: 'currentColor', transform: open ? 'translateY(4px) rotate(45deg)' : 'none' }} />
      <span className="block h-0.5 rounded transition-all duration-200"
        style={{ width: 18, background: 'currentColor', opacity: open ? 0 : 1 }} />
      <span className="block h-0.5 rounded transition-all duration-200"
        style={{ width: 18, background: 'currentColor', transform: open ? 'translateY(-4px) rotate(-45deg)' : 'none' }} />
    </button>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [open, setOpen] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showSupportRows, setShowSupportRows] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeSidebar = useCallback(() => {
    setOpen(false);
    setShowThemeMenu(false);
  }, []);

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(closeSidebar, 3000);
  }, [closeSidebar]);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const navigateAndClose = useCallback((path: string) => {
    navigate(path);
    closeSidebar();
  }, [navigate, closeSidebar]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const modules = user?.modules ?? [];

  const visibleNavItems = useMemo(
    () => navItems.filter((item) => modules.length === 0 || modules.includes(item.module)),
    [modules]
  );

  const renderNavButton = (label: string, Icon: any, onClick: () => void, active: boolean) => (
    <button
      onClick={onClick}
      className="w-full rounded-md text-sm font-medium transition-colors flex items-center px-3 py-2.5"
      style={{ background: active ? 'var(--active-bg)' : 'transparent', color: active ? 'var(--active-text)' : 'var(--nav-text)' }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--hover-bg)'; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
    >
      <Icon className="mr-2.5" size={19} />
      {label}
    </button>
  );

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--bg-primary)' }}>
      <header
        className="flex items-center gap-3 px-3 border-b shrink-0"
        style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--sidebar-border)', height: 52 }}
      >
        <HamburgerButton open={open} onClick={() => setOpen(!open)} />
        <img src="/logo.png" alt="RSUD Dr. Murjani" className="shrink-0 rounded" style={{ width: 30, height: 30 }} />
        <div className="min-w-0">
          <h1 className="text-sm font-bold leading-tight" style={{ color: 'var(--nav-text)' }}>DIGI-CARE</h1>
          <p className="text-[10px] leading-tight opacity-70" style={{ color: 'var(--nav-text)' }}>RSUD Dr. Murjani</p>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside
          className={`flex flex-col border-r transition-all duration-200 ${open ? 'w-64' : 'w-0'} overflow-hidden`}
          style={{ background: 'var(--sidebar-bg)', borderColor: 'var(--sidebar-border)' }}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            {visibleNavItems.map((item) => renderNavButton(
              item.label, item.icon, () => navigateAndClose(item.path), location.pathname === item.path
            ))}
            {renderNavButton('User', UsersIcon, () => navigateAndClose('/users'), location.pathname === '/users')}
            {renderNavButton('Data Pendukung', LayersIcon, () => setShowSupportRows(true), false)}
          </nav>

          <div className="p-2 border-t space-y-1.5" style={{ borderColor: 'var(--sidebar-border)' }}>
            <div className="relative">
              <button
                onClick={() => setShowThemeMenu(!showThemeMenu)}
                className="w-full rounded-md text-sm font-medium transition-all border flex items-center px-3 py-2 gap-2"
                style={{ background: 'transparent', color: 'var(--nav-text)', borderColor: 'var(--border-color)' }}
              >
                <PaletteIcon size={20} />
                <span className="flex-1 text-left">Tema</span>
                <span>{showThemeMenu ? '▲' : '▼'}</span>
              </button>
              {showThemeMenu && (
                <div
                  className="absolute bottom-full left-0 right-0 mb-1 z-50 rounded-lg border shadow-lg overflow-hidden"
                  style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                >
                  {(['dark', 'minimal'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => { setTheme(t); setShowThemeMenu(false); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm"
                      style={{
                        background: theme === t ? 'var(--active-bg)' : 'transparent',
                        color: theme === t ? 'var(--active-text)' : 'var(--text-primary)',
                      }}
                    >
                      <PaletteIcon size={16} />
                      <span>{t === 'dark' ? 'Dark' : 'Minimal'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="text-sm truncate" style={{ color: 'var(--nav-text)' }}>
              {user?.full_name}
              <span className="block text-xs opacity-70 truncate">{user?.role}</span>
            </div>
            <button onClick={() => setShowChangePassword(true)} className="w-full flex items-center gap-2 text-sm text-left hover:opacity-80" style={{ color: 'var(--nav-text)' }}>
              <LockIcon size={16} />
              <span>Ubah Password</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 text-sm text-left"
              style={{ color: '#f87171' }}
            >
              <LogoutIcon size={18} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-auto">
          <div className="p-6">{children}</div>
        </main>
      </div>

      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
      {showSupportRows && <SupportRowsModal onClose={() => setShowSupportRows(false)} />}
    </div>
  );
}