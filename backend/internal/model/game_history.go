package model

import (
	"time"

	"github.com/google/uuid"
)

type GameHistory struct {
	ID          uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	RoomID      uuid.UUID  `gorm:"type:uuid;not null" json:"room_id"`
	RoomCode    string     `gorm:"size:4" json:"room_code"`
	RoomName    string     `gorm:"size:100" json:"room_name,omitempty"`
	UserID      uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	User        *User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	FinalScore  int        `gorm:"not null" json:"final_score"`
	Rank        int        `json:"rank"`
	PlayerCount int        `json:"player_count"`
	SettledAt   *time.Time `json:"settled_at"`
	CreatedAt   time.Time  `json:"created_at"`
}

func (GameHistory) TableName() string {
	return "game_history"
}
