'use client';

import type { RoomMember } from '@/types';
import Avatar from '@/components/ui/Avatar';
import { formatScore, getScoreColor } from '@/lib/utils';

interface MemberCardProps {
  member: RoomMember;
  isCurrentUser: boolean;
  onClick: () => void;
}

export default function MemberCard({ member, isCurrentUser, onClick }: MemberCardProps) {
  return (
    <div
      className="flex flex-col items-center p-2 rounded-lg bg-white shadow-sm cursor-pointer
        hover:shadow-md transition-shadow active:scale-95"
      onClick={onClick}
    >
      <Avatar
        src={member.avatar_url}
        name={member.nickname}
        size="md"
        ring={isCurrentUser}
        badge={member.is_owner ? 'owner' : undefined}
      />
      <span className="mt-1 font-medium text-gray-800 truncate max-w-full text-xs">
        {member.nickname}
      </span>
      <span className={`text-base font-bold ${getScoreColor(member.score)}`}>
        {formatScore(member.score)}
      </span>
    </div>
  );
}
