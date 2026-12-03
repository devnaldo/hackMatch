import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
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
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await api.get('/hackathons', {
          params: { upcoming: 'true', limit: 3 },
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
      <section className="py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-widest text-accent-text">Hackathon team finder</p>
        <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
          Find your hackathon team.
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Match with teammates by skill, join an open team, or host your own for the next event.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/teams" className="btn btn-primary">
            Find a team
          </Link>
          <Link to="/teams/create" className="btn btn-secondary">
            Host a team
          </Link>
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
              <p className="mt-1 text-sm text-muted">{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line py-12" aria-labelledby="upcoming-hackathons">
        <div className="flex items-center justify-between gap-3">
          <h2 id="upcoming-hackathons" className="text-lg font-semibold text-fg">
            Upcoming hackathons
          </h2>
          <Link to="/hackathons" className="text-sm font-medium text-accent-text hover:underline">
            View all
          </Link>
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
