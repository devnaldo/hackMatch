import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';
import { HackathonSummary } from '../types';

interface HackathonCardProps {
  hackathon: HackathonSummary;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const HackathonCard: React.FC<HackathonCardProps> = ({ hackathon }) => {
  return (
    <Link to={`/hackathons/${hackathon._id}`} className="card flex h-full flex-col p-5 transition-colors hover:border-accent">
      <div className="flex items-center justify-between gap-3">
        <span className="tag capitalize">{hackathon.mode}</span>
        <span className="font-mono text-xs text-muted">Teams of {hackathon.teamSize.min}–{hackathon.teamSize.max}</span>
      </div>

      <h2 className="mt-4 text-base font-semibold text-fg">{hackathon.title}</h2>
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

      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {hackathon.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
    </Link>
  );
};

export default HackathonCard;
