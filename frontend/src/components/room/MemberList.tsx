'use client';

import type { RoomMember } from '@/types';
import MemberCard from './MemberCard';

interface MemberListProps {
  members: RoomMember[];
  currentUserId: string;
  onMemberClick: (member: RoomMember) => void;
}

export default function MemberList({ members, currentUserId, onMemberClick }: MemberListProps) {
  // Sort by score descending
  const sortedMembers = [...members].sort((a, b) => b.score - a.score);

  return (
    <div className="grid grid-cols-4 gap-2 p-3">
      {sortedMembers.map((member) => (
        <MemberCard
          key={member.user_id}
          member={member}
          isCurrentUser={member.user_id === currentUserId}
          onClick={() => onMemberClick(member)}
        />
      ))}
    </div>
  );
}
