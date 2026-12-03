import React, { useEffect, useState } from 'react';
import { getAvatarColor, getInitials } from '../utils/avatarUtils';
import { loadAvatar } from '../utils/avatarCache';
import { User } from '../types';

type AvatarUser = Pick<User, '_id' | 'name'> & Partial<Pick<User, 'hasAvatar' | 'updatedAt'>>;

interface AvatarProps {
  user: AvatarUser;
  size?: number;
  className?: string;
}

const Avatar: React.FC<AvatarProps> = ({ user, size = 32, className = '' }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const dimensions = { width: size, height: size, borderRadius: '50%' };

  useEffect(() => {
    let active = true;
    setImageUrl(null);

    if (!user.hasAvatar) return () => {
      active = false;
    };

    loadAvatar(user._id, user.updatedAt)
      .then((url) => {
        if (active) setImageUrl(url);
      })
      .catch(() => {
        if (active) setImageUrl(null);
      });

    return () => {
      active = false;
    };
  }, [user._id, user.hasAvatar, user.updatedAt]);

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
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
