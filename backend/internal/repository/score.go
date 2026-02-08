package repository

import (
	"context"
	"sumscore-backend/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ScoreRepository struct {
	db *gorm.DB
}

func NewScoreRepository(db *gorm.DB) *ScoreRepository {
	return &ScoreRepository{db: db}
}

func (r *ScoreRepository) Create(ctx context.Context, transfer *model.ScoreTransfer) error {
	return r.db.WithContext(ctx).Create(transfer).Error
}

func (r *ScoreRepository) GetByID(ctx context.Context, id uuid.UUID) (*model.ScoreTransfer, error) {
	var transfer model.ScoreTransfer
	err := r.db.WithContext(ctx).
		Preload("Loser").
		Preload("Winner").
		First(&transfer, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &transfer, nil
}

func (r *ScoreRepository) GetByRoomID(ctx context.Context, roomID uuid.UUID) ([]model.ScoreTransfer, error) {
	var transfers []model.ScoreTransfer
	err := r.db.WithContext(ctx).
		Preload("Loser").
		Preload("Winner").
		Where("room_id = ?", roomID).
		Order("created_at DESC").
		Find(&transfers).Error
	return transfers, err
}

func (r *ScoreRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&model.ScoreTransfer{}, "id = ?", id).Error
}

func (r *ScoreRepository) CreateGameHistory(ctx context.Context, history *model.GameHistory) error {
	return r.db.WithContext(ctx).Create(history).Error
}

func (r *ScoreRepository) CreateGameHistoryBatch(ctx context.Context, histories []model.GameHistory) error {
	return r.db.WithContext(ctx).Create(&histories).Error
}
