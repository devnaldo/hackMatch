import React from 'react';
import { Link } from 'react-router-dom';
import { User } from '../types';
import Avatar from './Avatar';
import SkillBadge from './SkillBadge';

interface UserCardProps {
  user: User;
}

const UserCard: React.FC<UserCardProps> = ({ user }) => {
  return (
    <div className="card card-interactive flex h-full flex-col p-5">
      <div className="flex items-center gap-3">
        <Avatar user={user} size={40} />
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-fg">
            <Link to={`/profile/${user._id}`} className="hover:text-accent-text">
              {user.name}
            </Link>
          </h2>
          <p className="truncate text-sm text-muted">{user.college}</p>
        </div>
      </div>

      {user.bio && <p className="mt-3 line-clamp-2 text-sm text-muted">{user.bio}</p>}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {user.skills.slice(0, 4).map((skill) => (
          <SkillBadge key={skill} skill={skill} />
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-4 text-sm">
        <span className="capitalize text-muted">{user.experience}</span>
        <Link to={`/profile/${user._id}`} className="font-medium text-accent-text hover:underline">
          View profile
        </Link>
      </div>
    </div>
  );
};

export default UserCard;
