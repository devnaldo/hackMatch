import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, MapPin } from 'lucide-react';
import { HackathonSummary } from '../types';
import { formatDate } from '../utils/format';

interface HackathonCardProps {
  hackathon: HackathonSummary;
}

const HackathonCard: React.FC<HackathonCardProps> = ({ hackathon }) => {
  const externalUrl = hackathon.registrationLink || hackathon.websiteUrl;

  return (
    <div className="card card-interactive flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="tag capitalize">{hackathon.mode}</span>
        <span className="font-mono text-xs text-muted">
          Teams of {hackathon.teamSize.min}–{hackathon.teamSize.max}
        </span>
      </div>

      <h2 className="mt-4 text-base font-semibold text-fg">
        <Link to={`/hackathons/${hackathon._id}`} className="hover:text-accent-text">
          {hackathon.title}
        </Link>
      </h2>
      <p className="mt-1 text-sm text-muted">{hackathon.organizer}</p>
      <p className="mt-3 line-clamp-2 text-sm text-muted">{hackathon.description}</p>

      <div className="mt-4 space-y-1.5 text-sm text-muted">
        <p className="flex items-center gap-2">
          <Calendar size={14} /> {formatDate(hackathon.date)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin size={14} /> {hackathon.location}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {hackathon.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-sm">
        <Link to={`/hackathons/${hackathon._id}`} className="font-medium text-accent-text hover:underline">
          View details
        </Link>
        {externalUrl && (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-muted hover:text-fg"
            title="Opens the official site in a new tab"
          >
            Apply <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  );
};

export default HackathonCard;
