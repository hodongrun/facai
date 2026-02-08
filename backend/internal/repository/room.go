package repository

import (
	"context"
	"sumscore-backend/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type RoomRepository struct {
	db *gorm.DB
}

func NewRoomRepository(db *gorm.DB) *RoomRepository {
	return &RoomRepository{db: db}
}

func (r *RoomRepository) Create(ctx context.Context, room *model.Room) error {
	return r.db.WithContext(ctx).Create(room).Error
}

func (r *RoomRepository) GetByID(ctx context.Context, id uuid.UUID) (*model.Room, error) {
	var room model.Room
	err := r.db.WithContext(ctx).
		Preload("Owner").
		Preload("Members", "is_active = ?", true).
		Preload("Members.User").
		First(&room, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &room, nil
}

func (r *RoomRepository) GetByCode(ctx context.Context, code string) (*model.Room, error) {
	var room model.Room
	err := r.db.WithContext(ctx).
		Preload("Owner").
		Preload("Members", "is_active = ?", true).
		Preload("Members.User").
		First(&room, "code = ?", code).Error
	if err != nil {
		return nil, err
	}
	return &room, nil
}

func (r *RoomRepository) Update(ctx context.Context, room *model.Room) error {
	return r.db.WithContext(ctx).Save(room).Error
}

func (r *RoomRepository) AddMember(ctx context.Context, member *model.RoomMember) error {
	return r.db.WithContext(ctx).Create(member).Error
}

func (r *RoomRepository) GetMember(ctx context.Context, roomID, userID uuid.UUID) (*model.RoomMember, error) {
	var member model.RoomMember
	err := r.db.WithContext(ctx).
		Preload("User").
		First(&member, "room_id = ? AND user_id = ?", roomID, userID).Error
	if err != nil {
		return nil, err
	}
	return &member, nil
}

func (r *RoomRepository) GetActiveMember(ctx context.Context, roomID, userID uuid.UUID) (*model.RoomMember, error) {
	var member model.RoomMember
	err := r.db.WithContext(ctx).
		Preload("User").
		First(&member, "room_id = ? AND user_id = ? AND is_active = ?", roomID, userID, true).Error
	if err != nil {
		return nil, err
	}
	return &member, nil
}

func (r *RoomRepository) UpdateMember(ctx context.Context, member *model.RoomMember) error {
	return r.db.WithContext(ctx).Save(member).Error
}

func (r *RoomRepository) GetActiveMembers(ctx context.Context, roomID uuid.UUID) ([]model.RoomMember, error) {
	var members []model.RoomMember
	err := r.db.WithContext(ctx).
		Preload("User").
		Where("room_id = ? AND is_active = ?", roomID, true).
		Find(&members).Error
	return members, err
}

func (r *RoomRepository) UpdateMemberScore(ctx context.Context, roomID, userID uuid.UUID, scoreDelta int) error {
	return r.db.WithContext(ctx).
		Model(&model.RoomMember{}).
		Where("room_id = ? AND user_id = ?", roomID, userID).
		Update("score", gorm.Expr("score + ?", scoreDelta)).Error
}

// GetByIDPrefix finds a room by ID prefix (first 8 characters), including settled rooms
func (r *RoomRepository) GetByIDPrefix(ctx context.Context, idPrefix string) (*model.Room, error) {
	var room model.Room
	err := r.db.WithContext(ctx).
		Preload("Owner").
		Preload("Members").
		Preload("Members.User").
		Where("id::text LIKE ?", idPrefix+"%").
		First(&room).Error
	if err != nil {
		return nil, err
	}
	return &room, nil
}
