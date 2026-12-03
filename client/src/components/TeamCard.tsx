import React from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { TeamSummary } from '../types';
import SkillBadge from './SkillBadge';
import Avatar from './Avatar';

interface TeamCardProps {
  team: TeamSummary;
}

const TeamCard: React.FC<TeamCardProps> = ({ team }) => {
  const isFull = team.memberCount >= team.maxSize;

  return (
    <div className="card card-interactive flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className={`tag ${isFull ? '' : 'border-success bg-success-soft text-success'}`}>{isFull ? 'Full' : 'Open'}</span>
        <span className="flex items-center gap-1.5 font-mono text-xs text-muted">
          <Users size={13} /> {team.memberCount}/{team.maxSize}
        </span>
      </div>

      <h2 className="mt-4 text-base font-semibold text-fg">
        <Link to={`/teams/${team._id}`} className="tap-link hover:text-accent-text">
          {team.teamName}
        </Link>
      </h2>
      {team.hackathon && <p className="mt-1 text-sm text-muted">{team.hackathon.title}</p>}
      <p className="mt-3 line-clamp-2 text-sm text-muted">{team.description}</p>

      {team.requiredSkills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {team.requiredSkills.slice(0, 4).map((skill) => (
            <SkillBadge key={skill} skill={skill} />
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
          {team.leader && <Avatar user={team.leader} size={20} />}
          <span className="truncate">Led by {team.leader?.name || 'Unknown'}</span>
        </span>
        <Link to={`/teams/${team._id}`} className="tap-link shrink-0 text-sm font-medium text-accent-text hover:underline">
          View team
        </Link>
      </div>
    </div>
  );
};

export default TeamCard;
