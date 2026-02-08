'use client';

import { generateAvatarColor } from '@/lib/utils';
import { Crown } from 'lucide-react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  badge?: 'owner';
}

export default function Avatar({ src, name, size = 'md', ring, badge }: AvatarProps) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  const ringClass = ring ? 'ring-2 ring-blue-500' : '';
  const initial = name.slice(0, 2);
  const bgColor = generateAvatarColor(name);

  const avatarElement = src ? (
    <img
      src={src}
      alt={name}
      className={`${sizes[size]} rounded-full object-cover ${ringClass}`}
    />
  ) : (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center text-white font-medium ${ringClass}`}
      style={{ backgroundColor: bgColor }}
    >
      {initial}
    </div>
  );

  if (!badge) {
    return avatarElement;
  }

  return (
    <div className="relative inline-block">
      {avatarElement}
      {badge === 'owner' && (
        <div className="absolute -top-0.5 -right-0.5 bg-yellow-400 rounded-full p-0.5">
          <Crown className="w-2.5 h-2.5 text-white" />
        </div>
      )}
    </div>
  );
}
