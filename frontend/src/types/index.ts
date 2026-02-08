export interface User {
  id: string;
  nickname: string;
  avatar_url?: string;
}

export interface RegisterResponse {
  user: User;
  token: string;
}

export interface Room {
  id: string;
  code: string;
  name?: string;
  owner_id: string;
  status: 'active' | 'settled' | 'closed';
  members: RoomMember[];
  created_at: string;
}

export interface RoomMember {
  user_id: string;
  nickname: string;
  avatar_url?: string;
  score: number;
  is_owner: boolean;
  is_active: boolean;
}

export interface ScoreTransfer {
  id: string;
  loser_id: string;
  loser_name: string;
  winner_id: string;
  winner_name: string;
  amount: number;
  note?: string;
  created_at: string;
  created_by: string;
}

export interface GameHistory {
  id: string;
  room_code: string;
  room_name?: string;
  final_score: number;
  rank: number;
  player_count: number;
  settled_at: string;
}

export interface SettlementResult {
  room_code: string;
  rankings: SettlementRanking[];
}

export interface SettlementRanking {
  user_id: string;
  nickname: string;
  final_score: number;
  rank: number;
}
