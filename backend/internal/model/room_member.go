package model

import (
	"time"

	"github.com/google/uuid"
)

type RoomMember struct {
	ID       uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	RoomID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"room_id"`
	UserID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	User     *User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Score    int        `gorm:"default:0" json:"score"`
	JoinedAt time.Time  `json:"joined_at"`
	LeftAt   *time.Time `json:"left_at,omitempty"`
	IsActive bool       `gorm:"default:true" json:"is_active"`
}

func (RoomMember) TableName() string {
	return "room_members"
}

// UniqueIndex for room_id and user_id
func (RoomMember) Indexes() []string {
	return []string{"idx_room_members_room_user UNIQUE (room_id, user_id)"}
}
