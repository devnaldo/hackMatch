import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';

const labels: Record<string, string> = {
  '/': 'Home',
  '/dashboard': 'Dashboard',
  '/hackathons': 'Hackathons',
  '/teams': 'Teams',
  '/teams/create': 'Host a team',
  '/people': 'People',
  '/profile': 'Profile',
  '/login': 'Sign in',
  '/register': 'Create account',
};

const HistoryNavigation: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [position, setPosition] = useState(() => {
    const index = (window.history.state?.idx as number | undefined) ?? 0;
    return { current: index, last: index };
  });

  useEffect(() => {
    const current = (window.history.state?.idx as number | undefined) ?? 0;
    setPosition((previous) => ({
      current,
      last: navigationType === 'PUSH' ? current : Math.max(previous.last, current),
    }));
  }, [location.key, navigationType]);

  const section = labels[location.pathname] || (location.pathname.startsWith('/teams/')
    ? 'Team details'
    : location.pathname.startsWith('/hackathons/') ? 'Event details' : 'Profile');

  return (
    <div className="border-b border-line bg-app/95">
      <nav aria-label="Page history" className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <span className="min-w-0 truncate font-mono text-xs text-muted">HACKMATCH / {section.toUpperCase()}</span>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className="btn btn-secondary !w-11 !px-0" disabled={position.current <= 0}
            onClick={() => navigate(-1)} aria-label="Go back" title="Go back">
            <ArrowLeft size={17} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-secondary !w-11 !px-0" disabled={position.current >= position.last}
            onClick={() => navigate(1)} aria-label="Go forward" title="Go forward">
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
};

export default HistoryNavigation;
