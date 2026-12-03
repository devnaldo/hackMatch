import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import { getAvatarUrlWithFallback } from '../utils/avatarUtils';
import { Bell, Menu, X, LogOut, User as UserIcon, Users, Search, Settings } from 'lucide-react';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/hackathons', label: 'Hackathons' },
  { to: '/teams', label: 'Teams' },
  { to: '/match', label: 'Matches' },
  { to: '/ideas', label: 'Ideas' },
];

const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuthStore();
  const { unreadCount, fetchNotifications } = useNotificationStore();
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) fetchNotifications();
  }, [isAuthenticated, fetchNotifications]);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const openCommandPalette = () => window.dispatchEvent(new Event('hackmatch:open-command'));

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <nav className="sticky top-0 z-50 border-b border-edge bg-ink/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2 select-none">
            <span className="mono text-base font-bold text-primary">&gt;_</span>
            <span className="text-base font-bold tracking-tight text-fg">
              Hack<span className="text-primary">Match</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {isAuthenticated &&
              NAV_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive(link.to) ? 'bg-panel-2 text-primary' : 'text-muted hover:text-fg'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            {!isAuthenticated && (
              <>
                <Link to="/hackathons" className="rounded-md px-3 py-1.5 text-xs font-semibold text-muted hover:text-fg">
                  Hackathons
                </Link>
                <Link to="/ideas" className="rounded-md px-3 py-1.5 text-xs font-semibold text-muted hover:text-fg">
                  Ideas
                </Link>
              </>
            )}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={openCommandPalette}
              className="inline-flex items-center gap-1.5 rounded-md border border-edge bg-panel px-2.5 py-1.5 text-[11px] text-muted hover:text-fg"
              aria-label="Open command palette"
            >
              <Search size={12} />
              <span className="mono">⌘K</span>
            </button>

            {isAuthenticated && user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative rounded-md border border-edge bg-panel p-1.5 text-muted hover:text-fg"
                  aria-label="Notifications"
                >
                  <Bell size={15} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-ink">
                      {unreadCount}
                    </span>
                  )}
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((value) => !value)}
                    className="flex items-center gap-2 rounded-full border border-edge bg-panel p-0.5 pr-2 hover:border-primary/50"
                    aria-haspopup="menu"
                    aria-expanded={dropdownOpen}
                  >
                    <img src={getAvatarUrlWithFallback(user.profilePicture, user.name)} alt={user.name} className="h-7 w-7 rounded-full" />
                    <span className="hidden text-xs font-semibold text-fg lg:block">{user.name.split(' ')[0]}</span>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-lg border border-edge bg-panel py-1 shadow-xl" role="menu">
                      <div className="border-b border-edge px-4 py-2">
                        <p className="truncate text-xs font-bold text-fg">{user.name}</p>
                        <p className="truncate text-[10px] text-muted">{user.email}</p>
                      </div>
                      <Link to="/profile" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-muted hover:bg-panel-2 hover:text-fg">
                        <UserIcon size={13} /> Edit profile
                      </Link>
                      <Link to="/my-team" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-muted hover:bg-panel-2 hover:text-fg">
                        <Users size={13} /> My team
                      </Link>
                      {user.role === 'admin' && (
                        <Link to="/admin" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-secondary hover:bg-panel-2">
                          <Settings size={13} /> Admin console
                        </Link>
                      )}
                      <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 border-t border-edge px-4 py-2 text-left text-xs font-semibold text-dusty-rose hover:bg-panel-2">
                        <LogOut size={13} /> Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="px-3 py-1.5 text-xs font-semibold text-muted hover:text-fg">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary !py-1.5">
                  Get started
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center md:hidden">
            <button type="button" onClick={() => setIsOpen((value) => !value)} className="rounded-md p-2 text-muted hover:text-fg" aria-label="Toggle menu">
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-edge bg-ink md:hidden">
          <div className="space-y-1 px-3 py-3">
            {isAuthenticated ? (
              <>
                {NAV_LINKS.map((link) => (
                  <Link key={link.to} to={link.to} onClick={() => setIsOpen(false)} className={`block rounded-md px-3 py-2 text-sm ${isActive(link.to) ? 'bg-panel-2 text-primary' : 'text-muted'}`}>
                    {link.label}
                  </Link>
                ))}
                <Link to="/notifications" onClick={() => setIsOpen(false)} className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-muted">
                  Notifications
                  {unreadCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-ink">{unreadCount}</span>}
                </Link>
                <Link to="/my-team" onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm text-muted">
                  My team
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm text-secondary">
                    Admin console
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="block w-full rounded-md px-3 py-2 text-left text-sm font-semibold text-dusty-rose">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/hackathons" onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm text-muted">
                  Hackathons
                </Link>
                <Link to="/ideas" onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm text-muted">
                  Ideas
                </Link>
                <Link to="/login" onClick={() => setIsOpen(false)} className="block rounded-md px-3 py-2 text-sm text-muted">
                  Sign in
                </Link>
                <Link to="/register" onClick={() => setIsOpen(false)} className="btn btn-primary mt-2 w-full">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
