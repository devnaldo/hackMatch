import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import api from '../api';
import { Hackathon } from '../types';
import { formatDate } from '../utils/format';

const HackathonDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/hackathons/${id}`, { cacheTtl: 60000 });
        if (!cancelled) setHackathon(response.data.data);
      } catch (loadError) {
        if (!cancelled) {
          setHackathon(null);
          const status = (loadError as { response?: { status?: number } }).response?.status;
          setError(status === 404 ? 'This hackathon could not be found.' : 'Could not load this hackathon.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="skeleton h-4 w-24" />
        <div className="mt-4 skeleton h-8 w-2/3" />
        <div className="mt-3 skeleton h-4 w-1/3" />
        <div className="mt-8 skeleton h-4 w-full" />
        <div className="mt-2 skeleton h-4 w-5/6" />
        <div className="mt-8 skeleton h-32 w-full" />
      </div>
    );
  }

  if (error || !hackathon) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error || 'This hackathon could not be found.'}
        </p>
        <Link to="/hackathons" className="mt-4 inline-block text-sm font-medium text-accent-text hover:underline">
          Back to hackathons
        </Link>
      </div>
    );
  }

  const details = [
    { label: 'Date', value: formatDate(hackathon.date) },
    ...(hackathon.endDate && hackathon.endDate !== hackathon.date
      ? [{ label: 'Ends', value: formatDate(hackathon.endDate) }]
      : []),
    { label: 'Registration closes', value: formatDate(hackathon.registrationDeadline) },
    { label: 'Location', value: hackathon.location },
    { label: 'Team size', value: `${hackathon.teamSize.min}–${hackathon.teamSize.max} people` },
    { label: 'Prize pool', value: hackathon.prizePool },
  ];

  const externalUrl = hackathon.registrationLink || hackathon.websiteUrl;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/hackathons" className="text-sm text-muted hover:text-fg">
        Back to hackathons
      </Link>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="tag capitalize">{hackathon.mode}</span>
        {hackathon.tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{hackathon.title}</h1>
      <p className="mt-1 text-sm text-muted">Hosted by {hackathon.organizer}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to={`/teams?hackathonId=${hackathon._id}`} className="btn btn-primary">
          Find a team for this event
        </Link>
        <Link to={`/teams/create?hackathonId=${hackathon._id}`} className="btn btn-secondary">
          Host a team
        </Link>
        {externalUrl && (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            title="Opens the official site in a new tab"
          >
            Apply / Official site <ExternalLink size={14} />
          </a>
        )}
      </div>

      <section className="card mt-8 p-6">
        <h2 className="text-sm font-semibold text-fg">About this hackathon</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{hackathon.description}</p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {details.map((item) => (
            <div key={item.label}>
              <dt className="font-mono text-xs uppercase tracking-wide text-muted">{item.label}</dt>
              <dd className="mt-0.5 text-sm text-fg">{item.value}</dd>
            </div>
          ))}
        </dl>

        {hackathon.rules && (
          <div className="mt-6 border-t border-line pt-5">
            <h2 className="text-sm font-semibold text-fg">Rules</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{hackathon.rules}</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default HackathonDetailPage;
