import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Shield, UserRound, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Avatar from './Avatar';
import BrandMark from './BrandMark';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';
import HistoryNavigation from './HistoryNavigation';

const NAV_LINKS = [
  { to: '/hackathons', label: 'Hackathons' },
  { to: '/teams', label: 'Teams' },
  { to: '/people', label: 'People' },
];

const Navbar: React.FC = () => {
  const { user, isAuthenticated, initialized, logout } = useAuthStore();
  const signedIn = isAuthenticated && initialized && Boolean(user);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menuOpen]);

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
      menuButtonRef.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') || []);
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = (current + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
    if (items[next]) {
      event.preventDefault();
      items[next].focus();
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to={signedIn ? '/dashboard' : '/'} aria-label="HackMatch home" className="tap-link">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {(signedIn ? NAV_LINKS : []).map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`tap-link rounded-lg px-3 text-sm transition-colors ${
                isActive(link.to) ? 'bg-subtle font-medium text-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {signedIn && <NotificationBell />}
          {signedIn && user ? (
            <div className="relative" ref={menuRef} onKeyDown={onMenuKeyDown}>
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex min-h-11 items-center gap-2 rounded-lg border border-line p-1 pr-2 text-sm hover:bg-subtle"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                aria-label="Account menu"
              >
                <Avatar user={user} size={26} />
                <span className="max-w-28 truncate text-muted">{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} className="text-muted" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  id="account-menu"
                  className="card absolute right-0 mt-2 w-48 overflow-hidden p-1"
                >
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-fg">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <Link
                    to="/dashboard"
                    role="menuitem"
                    className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted hover:bg-subtle hover:text-fg"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/profile"
                    role="menuitem"
                    className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-subtle hover:text-fg"
                  >
                    <UserRound size={14} /> Profile
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      role="menuitem"
                      className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-subtle hover:text-fg"
                    >
                      <Shield size={14} /> Admin
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-subtle hover:text-fg"
                  >
                    <LogOut size={14} /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Create account
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          {signedIn && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="btn btn-secondary !h-11 !w-11 !px-0"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-line bg-card px-4 py-3 md:hidden" onKeyDown={(event) => {
          if (event.key === 'Escape') setMobileOpen(false);
        }}>
          <nav className="space-y-1" aria-label="Mobile">
            {(signedIn ? NAV_LINKS : []).map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm ${
                  isActive(link.to) ? 'bg-subtle font-medium text-fg' : 'text-muted'
                }`}
              >
                {link.label}
              </Link>
            ))}
            {signedIn && user ? (
              <>
                <Link to="/dashboard" className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted">
                  Dashboard
                </Link>
                <Link to="/profile" className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted">
                  Profile
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted">
                    Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-left text-sm text-muted"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/login" className="btn btn-secondary flex-1">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary flex-1">
                  Create account
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
      <HistoryNavigation />
    </header>
  );
};

export default Navbar;
