import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { PublicHackathon } from '../types';
import { formatDate } from '../utils/format';

const STEPS = [
  {
    title: 'Create a profile',
    copy: 'Add your skills, experience level, and the kind of team you want to join.',
  },
  {
    title: 'Find a team',
    copy: 'Search people and open teams by skill, then send a join request.',
  },
  {
    title: 'Build together',
    copy: 'The team leader accepts requests and your roster is ready for the event.',
  },
];

const LandingPage: React.FC = () => {
  const { isAuthenticated, initialized } = useAuthStore();
  const signedIn = isAuthenticated && initialized;
  const [hackathons, setHackathons] = useState<PublicHackathon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await api.get('/hackathons/upcoming', {
          params: { limit: 3 },
          cacheTtl: 60000,
        });
        if (!cancelled) setHackathons(response.data.data.hackathons);
      } catch {
        if (!cancelled) setHackathons([]);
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="page-enter grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-accent-text">Hackathon team finder / Build together</p>
          <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            Find your hackathon team.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
            HackMatch is where hackathon participants show what they bring, find complementary teammates, and
            build a roster before the event starts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {signedIn ? (
              <>
                <Link to="/teams" className="btn btn-primary">
                  Find a team
                </Link>
                <Link to="/teams/create" className="btn btn-secondary">
                  Host a team
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">
                  Create account
                </Link>
                <Link to="/login" className="btn btn-secondary">
                  Sign in
                </Link>
              </>
            )}
          </div>
          {!signedIn && (
            <p className="mt-3 text-sm text-muted">
              Sign in to open event details, browse teams, and view people.
            </p>
          )}
        </div>
        <div className="card overflow-hidden" aria-label="How teams come together">
          <div className="flex items-center justify-between border-b border-line bg-subtle px-5 py-4 font-mono text-xs text-muted">
            <span>TEAM WORKFLOW</span><span>hackmatch / 01</span>
          </div>
          <div className="space-y-5 p-6">
            <div><span className="font-mono text-xs text-accent-text">01 / DISCOVER</span><p className="mt-1 text-sm text-fg">Pick a hackathon that fits your interests.</p></div>
            <div className="border-t border-line pt-5"><span className="font-mono text-xs text-accent-text">02 / CONNECT</span><p className="mt-1 text-sm text-fg">Find teammates whose skills complement yours.</p></div>
            <div className="border-t border-line pt-5"><span className="font-mono text-xs text-accent-text">03 / SHIP</span><p className="mt-1 text-sm text-fg">Join a roster and build something together.</p></div>
          </div>
        </div>
      </section>

      <section className="border-t border-line py-12" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-lg font-semibold text-fg">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="card p-5">
              <span className="font-mono text-xs text-muted">0{index + 1}</span>
              <h3 className="mt-3 text-sm font-semibold text-fg">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line py-12" aria-labelledby="upcoming-hackathons">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="upcoming-hackathons" className="text-lg font-semibold text-fg">
              Upcoming hackathons
            </h2>
            <p className="mt-1 text-sm text-muted">
              {signedIn
                ? 'Pick an event, then find a team that fits.'
                : 'A preview of what is coming up. Sign in to view details and teams.'}
            </p>
          </div>
          {signedIn && (
            <Link to="/hackathons" className="tap-link text-sm font-medium text-accent-text hover:underline">
              View all
            </Link>
          )}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? [0, 1, 2].map((index) => (
                <div key={index} className="card p-5">
                  <div className="skeleton h-4 w-16" />
                  <div className="mt-4 skeleton h-5 w-3/4" />
                  <div className="mt-2 skeleton h-3 w-1/2" />
                  <div className="mt-4 skeleton h-3 w-full" />
                  <div className="mt-2 skeleton h-3 w-5/6" />
                </div>
              ))
            : hackathons.map((hackathon) => (
                <Link
                  to={`/hackathons/${hackathon._id}`}
                  key={hackathon._id}
                  className="card card-interactive group flex flex-col p-5"
                >
                  <span className="font-mono text-xs text-muted">UPCOMING EVENT / {formatDate(hackathon.date)}</span>
                  <h3 className="mt-5 text-base font-semibold text-fg group-hover:text-accent-text">{hackathon.title}</h3>
                  <p className="mt-2 text-sm text-muted">{hackathon.location}</p>
                  <p className="mt-3 text-sm text-muted">Registration closes {formatDate(hackathon.registrationDeadline)}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                    {hackathon.tags.slice(0, 3).map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                  </div>
                </Link>
              ))}
        </div>

        {!loading && hackathons.length === 0 && (
          <p className="mt-6 text-sm text-muted">No upcoming hackathons have been listed yet.</p>
        )}
      </section>
    </div>
  );
};

export default LandingPage;
