import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft } from 'lucide-react';
import api from '../api';
import { Hackathon } from '../types';

interface PaletteItem {
  label: string;
  hint: string;
  to: string;
}

const STATIC_ITEMS: PaletteItem[] = [
  { label: 'Dashboard', hint: 'Overview', to: '/dashboard' },
  { label: 'Hackathons', hint: 'Browse events', to: '/hackathons' },
  { label: 'Open teams', hint: 'Browse teams', to: '/teams' },
  { label: 'Find teammates', hint: 'Skill matches', to: '/match' },
  { label: 'Project ideas', hint: 'Ideas board', to: '/ideas' },
  { label: 'Notifications', hint: 'Inbox', to: '/notifications' },
  { label: 'Profile', hint: 'Your profile', to: '/profile' },
  { label: 'My team', hint: 'Team workspace', to: '/my-team' },
];

const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hackathons, setHackathons] = useState<PaletteItem[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const onOpen = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('hackmatch:open-command', onOpen as EventListener);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hackmatch:open-command', onOpen as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActive(0);
      return;
    }

    inputRef.current?.focus();
    let cancelled = false;
    api
      .get('/hackathons?upcoming=true', { cacheTtl: 60000 })
      .then((response) => {
        if (cancelled) return;
        const items = (response.data.data as Hackathon[]).map((hackathon) => ({
          label: hackathon.title,
          hint: 'Hackathon',
          to: `/hackathons/${hackathon._id}`,
        }));
        setHackathons(items);
      })
      .catch(() => setHackathons([]));

    return () => {
      cancelled = true;
    };
  }, [open]);

  const results = useMemo(() => {
    const all = [...STATIC_ITEMS, ...hackathons];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return all.slice(0, 8);
    return all.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(normalized)).slice(0, 8);
  }, [query, hackathons]);

  const go = (item?: PaletteItem) => {
    if (!item) return;
    setOpen(false);
    navigate(item.to);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center bg-black/60 px-4 pt-24 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-edge bg-panel shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-edge px-4 py-3">
          <Search size={15} className="text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((value) => Math.min(value + 1, results.length - 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((value) => Math.max(value - 1, 0));
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="Search pages and hackathons…"
            aria-label="Command palette search"
            className="flex-1 bg-transparent text-sm text-fg placeholder:text-muted focus:outline-none"
          />
          <kbd className="mono rounded border border-edge px-1.5 py-0.5 text-[11px] text-muted">esc</kbd>
        </div>

        <ul className="max-h-72 overflow-y-auto py-1">
          {results.length === 0 && <li className="px-4 py-6 text-center text-xs text-muted">No matches.</li>}
          {results.map((item, index) => (
            <li key={`${item.to}-${item.label}`}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => go(item)}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs ${
                  index === active ? 'bg-panel-2 text-fg' : 'text-muted'
                }`}
              >
                <span className="font-semibold">{item.label}</span>
                <span className="mono text-[11px] uppercase tracking-wider text-muted">{item.hint}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-edge px-4 py-2 text-[11px] text-muted">
          <span className="mono">navigate ↑↓</span>
          <span className="inline-flex items-center gap-1 mono">
            open <CornerDownLeft size={10} />
          </span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
