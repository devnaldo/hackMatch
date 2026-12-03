import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { HackathonSummary } from '../types';
import HackathonCard from '../components/HackathonCard';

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
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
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
      <section className="py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-accent-text">Hackathon team finder</p>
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
            <Link to="/hackathons" className="text-sm font-medium text-accent-text hover:underline">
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
            : hackathons.map((hackathon) => <HackathonCard key={hackathon._id} hackathon={hackathon} />)}
        </div>

        {!loading && hackathons.length === 0 && (
          <p className="mt-6 text-sm text-muted">No upcoming hackathons have been listed yet.</p>
        )}
      </section>
    </div>
  );
};

export default LandingPage;
