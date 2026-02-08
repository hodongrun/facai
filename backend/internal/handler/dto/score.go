package dto

// ScoreTransferRequest represents score transfer request
type ScoreTransferRequest struct {
	LoserID  string `json:"loser_id" binding:"required"`
	WinnerID string `json:"winner_id" binding:"required"`
	Amount   int    `json:"amount" binding:"required,gt=0"`
	Note     string `json:"note"`
}

// ScoreTransferResponse represents score transfer record
type ScoreTransferResponse struct {
	ID         string `json:"id"`
	LoserID    string `json:"loser_id"`
	LoserName  string `json:"loser_name"`
	WinnerID   string `json:"winner_id"`
	WinnerName string `json:"winner_name"`
	Amount     int    `json:"amount"`
	Note       string `json:"note,omitempty"`
	CreatedAt  string `json:"created_at"`
	CreatedBy  string `json:"created_by"`
}
