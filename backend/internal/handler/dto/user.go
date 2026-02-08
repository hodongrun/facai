package dto

// RegisterRequest represents user registration request
type RegisterRequest struct {
	DeviceID string `json:"device_id" binding:"required"`
	Nickname string `json:"nickname"`
}

// RegisterResponse represents user registration response
type RegisterResponse struct {
	User  UserResponse `json:"user"`
	Token string       `json:"token"`
}

// UserResponse represents user information
type UserResponse struct {
	ID        string `json:"id"`
	Nickname  string `json:"nickname"`
	AvatarURL string `json:"avatar_url,omitempty"`
}

// UpdateProfileRequest represents profile update request
type UpdateProfileRequest struct {
	Nickname  string `json:"nickname"`
	AvatarURL string `json:"avatar_url"`
}

// GameHistoryResponse represents game history item
type GameHistoryResponse struct {
	ID          string `json:"id"`
	RoomCode    string `json:"room_code"`
	RoomName    string `json:"room_name,omitempty"`
	FinalScore  int    `json:"final_score"`
	Rank        int    `json:"rank"`
	PlayerCount int    `json:"player_count"`
	SettledAt   string `json:"settled_at"`
}
