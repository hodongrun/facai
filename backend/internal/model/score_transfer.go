package model

import (
	"time"

	"github.com/google/uuid"
)

type ScoreTransfer struct {
	ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	RoomID    uuid.UUID `gorm:"type:uuid;not null;index" json:"room_id"`
	LoserID   uuid.UUID `gorm:"type:uuid;not null" json:"loser_id"`
	Loser     *User     `gorm:"foreignKey:LoserID" json:"loser,omitempty"`
	WinnerID  uuid.UUID `gorm:"type:uuid;not null" json:"winner_id"`
	Winner    *User     `gorm:"foreignKey:WinnerID" json:"winner,omitempty"`
	Amount    int       `gorm:"not null" json:"amount"`
	Note      string    `gorm:"size:200" json:"note,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	CreatedBy uuid.UUID `gorm:"type:uuid" json:"created_by"`
}

func (ScoreTransfer) TableName() string {
	return "score_transfers"
}
