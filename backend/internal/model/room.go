package model

import (
	"time"

	"github.com/google/uuid"
)

type RoomStatus string

const (
	RoomStatusActive  RoomStatus = "active"
	RoomStatusSettled RoomStatus = "settled"
	RoomStatusClosed  RoomStatus = "closed"
)

type Room struct {
	ID        uuid.UUID  `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	Code      string     `gorm:"size:4;uniqueIndex;not null" json:"code"`
	OwnerID   uuid.UUID  `gorm:"type:uuid;not null" json:"owner_id"`
	Owner     *User      `gorm:"foreignKey:OwnerID" json:"owner,omitempty"`
	Name      string     `gorm:"size:100" json:"name,omitempty"`
	Status    RoomStatus `gorm:"size:20;default:'active'" json:"status"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
	SettledAt *time.Time `json:"settled_at,omitempty"`
	Members   []RoomMember `gorm:"foreignKey:RoomID" json:"members,omitempty"`
}

func (Room) TableName() string {
	return "rooms"
}
