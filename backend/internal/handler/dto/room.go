package dto

// CreateRoomRequest represents room creation request
type CreateRoomRequest struct {
	Name string `json:"name"`
}

// RoomResponse represents room information
type RoomResponse struct {
	ID        string          `json:"id"`
	Code      string          `json:"code"`
	Name      string          `json:"name,omitempty"`
	OwnerID   string          `json:"owner_id"`
	Status    string          `json:"status"`
	Members   []RoomMemberDTO `json:"members"`
	CreatedAt string          `json:"created_at"`
}

// RoomMemberDTO represents room member information
type RoomMemberDTO struct {
	UserID    string `json:"user_id"`
	Nickname  string `json:"nickname"`
	AvatarURL string `json:"avatar_url,omitempty"`
	Score     int    `json:"score"`
	IsOwner   bool   `json:"is_owner"`
	IsActive  bool   `json:"is_active"`
}

// SettlementResult represents room settlement result
type SettlementResult struct {
	RoomCode string              `json:"room_code"`
	Rankings []SettlementRanking `json:"rankings"`
}

// SettlementRanking represents a player's final ranking
type SettlementRanking struct {
	UserID     string `json:"user_id"`
	Nickname   string `json:"nickname"`
	FinalScore int    `json:"final_score"`
	Rank       int    `json:"rank"`
}
