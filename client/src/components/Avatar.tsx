import React from 'react';
import { getAvatarColor, getAvatarUrl, getInitials } from '../utils/avatarUtils';
import { User } from '../types';

type AvatarUser = Pick<User, '_id' | 'name'> & Partial<Pick<User, 'hasAvatar' | 'updatedAt'>>;

interface AvatarProps {
  user: AvatarUser;
  size?: number;
  className?: string;
}

const Avatar: React.FC<AvatarProps> = ({ user, size = 32, className = '' }) => {
  const dimensions = { width: size, height: size, borderRadius: '50%' };

  if (user.hasAvatar) {
    return (
      <img
        src={getAvatarUrl({ _id: user._id, hasAvatar: true, updatedAt: user.updatedAt })}
        alt=""
        width={size}
        height={size}
        style={dimensions}
        className={`shrink-0 object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ ...dimensions, backgroundColor: getAvatarColor(user.name), color: '#ffffff' }}
      className={`inline-flex shrink-0 items-center justify-center font-mono font-medium ${className}`}
    >
      <span style={{ fontSize: Math.max(12, Math.round(size * 0.38)) }}>{getInitials(user.name)}</span>
    </span>
  );
};

export default Avatar;
