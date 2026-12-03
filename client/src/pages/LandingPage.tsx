import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy, Users, Lightbulb, Calendar, Sparkles, Terminal, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import api, { API_BASE_URL } from '../api';
import { Hackathon } from '../types';
import Countdown from '../components/Countdown';

interface Stats {
  hackathons: number;
  teams: number;
  ideas: number;
}

const STEPS = [
  { kicker: '01', title: 'Build your skill card', copy: 'List your stack, experience level, and what you want to work on.' },
  { kicker: '02', title: 'Get matched', copy: 'See teammates and open teams ranked by skill complementarity.' },
  { kicker: '03', title: 'Team up and ship', copy: 'Send a request, get accepted, and coordinate in the team room.' },
];

const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuthStore();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [stats, setStats] = useState<Stats>({ hackathons: 0, teams: 0, ideas: 0 });
  const [loading, setLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [hackathonRes, teamRes, ideaRes] = await Promise.all([
          api.get('/hackathons?upcoming=true', { cacheTtl: 60000 }),
          api.get('/teams?limit=1', { cacheTtl: 30000 }),
          api.get('/ideas', { cacheTtl: 30000 }),
        ]);

        if (cancelled) return;
        const upcoming = hackathonRes.data.data as Hackathon[];
        setHackathons(upcoming);
        setStats({
          hackathons: upcoming.length,
          teams: teamRes.data.data.pagination.total,
          ideas: ideaRes.data.data.length,
        });
      } catch {
        if (!cancelled) setApiOnline(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="text-fg">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-glow opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 lg:px-8 lg:pt-24">
          <div className="max-w-3xl">
            <span className="badge badge-green">
              <Terminal size={11} /> hackathon team builder
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Find your hackathon team <span className="text-primary">before the deadline.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              HackMatch matches you with teammates by complementary skills and shared events, so you spend less time
              recruiting and more time building.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-primary px-5 py-2.5">
                {isAuthenticated ? 'Go to dashboard' : 'Create a free account'} <ArrowRight size={15} />
              </Link>
              <Link to="/hackathons" className="btn btn-ghost px-5 py-2.5">
                Browse hackathons
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                { label: 'Upcoming events', value: stats.hackathons, icon: <Trophy size={13} /> },
                { label: 'Open teams', value: stats.teams, icon: <Users size={13} /> },
                { label: 'Project ideas', value: stats.ideas, icon: <Lightbulb size={13} /> },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-edge bg-panel/70 p-3">
                  <div className="flex items-center gap-1.5 text-primary">{item.icon}</div>
                  <dd className="mono mt-1 text-2xl font-bold text-fg">{loading ? '—' : item.value}</dd>
                  <dt className="mono mt-0.5 text-[11px] uppercase tracking-wider text-muted">{item.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-14">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="mono text-xs uppercase tracking-[0.2em] text-muted">// upcoming hackathons</h2>
              <Link to="/hackathons" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                View all <ArrowRight size={12} />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="card p-5">
                    <div className="skeleton h-4 w-20" />
                    <div className="mt-4 skeleton h-5 w-3/4" />
                    <div className="mt-3 skeleton h-3 w-full" />
                    <div className="mt-6 skeleton h-8 w-28" />
                  </div>
                ))}
              </div>
            ) : hackathons.length === 0 ? (
              <div className="card p-8 text-center text-xs text-muted">No upcoming hackathons yet. Check back soon.</div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {hackathons.slice(0, 3).map((hackathon) => (
                  <Link key={hackathon._id} to={`/hackathons/${hackathon._id}`} className="card group p-5 transition-colors hover:border-primary/50">
                    <div className="flex items-center justify-between">
                      <span className="badge badge-violet">{hackathon.mode}</span>
                      <Countdown date={hackathon.date} />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-fg group-hover:text-primary">{hackathon.title}</h3>
                    <p className="mt-1 truncate text-xs text-muted">by {hackathon.organizer}</p>
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                      <Calendar size={12} /> {new Date(hackathon.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {hackathon.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="badge">{tag}</span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-edge bg-panel/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="mono text-xs uppercase tracking-[0.2em] text-muted">// how it works</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.kicker} className="card p-6">
                <span className="mono text-xs font-bold text-primary">{step.kicker}</span>
                <h3 className="mt-3 text-sm font-bold text-fg">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-edge">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Sparkles size={18} className="text-primary" />
              <div>
                <p className="text-sm font-bold text-fg">Ready to build something real?</p>
                <p className="text-xs text-muted">Join a team for the next hackathon in under two minutes.</p>
              </div>
            </div>
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-primary">
              {isAuthenticated ? 'Open dashboard' : 'Get started'} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-edge">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="mono font-bold text-fg">&gt;_ HackMatch</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/hackathons" className="hover:text-fg">Hackathons</Link>
            <Link to="/ideas" className="hover:text-fg">Project ideas</Link>
            <a
              href={`${API_BASE_URL}/api/health`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-fg"
            >
              <CheckCircle2 size={12} className={apiOnline ? 'text-primary' : 'text-peach'} />
              API {apiOnline ? 'operational' : 'checking'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
