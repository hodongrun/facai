package service

import (
	"context"
	"errors"
	"sumscore-backend/internal/handler/dto"
	"sumscore-backend/internal/model"
	"sumscore-backend/internal/repository"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ScoreService struct {
	db        *gorm.DB
	roomRepo  *repository.RoomRepository
	scoreRepo *repository.ScoreRepository
}

func NewScoreService(
	db *gorm.DB,
	roomRepo *repository.RoomRepository,
	scoreRepo *repository.ScoreRepository,
) *ScoreService {
	return &ScoreService{
		db:        db,
		roomRepo:  roomRepo,
		scoreRepo: scoreRepo,
	}
}

func (s *ScoreService) TransferScore(ctx context.Context, roomCode string, operatorID string, req dto.ScoreTransferRequest) (*dto.ScoreTransferResponse, error) {
	room, err := s.roomRepo.GetByCode(ctx, roomCode)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	if room.Status != model.RoomStatusActive {
		return nil, errors.New("房间已结算，无法记分")
	}

	loserID, err := uuid.Parse(req.LoserID)
	if err != nil {
		return nil, errors.New("invalid loser ID")
	}

	winnerID, err := uuid.Parse(req.WinnerID)
	if err != nil {
		return nil, errors.New("invalid winner ID")
	}

	operatorUUID, err := uuid.Parse(operatorID)
	if err != nil {
		return nil, errors.New("invalid operator ID")
	}

	if loserID == winnerID {
		return nil, errors.New("输家和赢家不能是同一人")
	}

	// Verify both players are active members
	loserMember, err := s.roomRepo.GetActiveMember(ctx, room.ID, loserID)
	if err != nil {
		return nil, errors.New("输家不在房间内")
	}

	winnerMember, err := s.roomRepo.GetActiveMember(ctx, room.ID, winnerID)
	if err != nil {
		return nil, errors.New("赢家不在房间内")
	}

	var transfer model.ScoreTransfer

	// Use transaction for atomicity
	err = s.db.Transaction(func(tx *gorm.DB) error {
		// Create transfer record
		transfer = model.ScoreTransfer{
			RoomID:    room.ID,
			LoserID:   loserID,
			WinnerID:  winnerID,
			Amount:    req.Amount,
			Note:      req.Note,
			CreatedBy: operatorUUID,
		}
		if err := tx.Create(&transfer).Error; err != nil {
			return err
		}

		// Update loser score
		if err := tx.Model(&model.RoomMember{}).
			Where("room_id = ? AND user_id = ?", room.ID, loserID).
			Update("score", gorm.Expr("score - ?", req.Amount)).Error; err != nil {
			return err
		}

		// Update winner score
		if err := tx.Model(&model.RoomMember{}).
			Where("room_id = ? AND user_id = ?", room.ID, winnerID).
			Update("score", gorm.Expr("score + ?", req.Amount)).Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	return &dto.ScoreTransferResponse{
		ID:         transfer.ID.String(),
		LoserID:    loserID.String(),
		LoserName:  loserMember.User.Nickname,
		WinnerID:   winnerID.String(),
		WinnerName: winnerMember.User.Nickname,
		Amount:     transfer.Amount,
		Note:       transfer.Note,
		CreatedAt:  transfer.CreatedAt.Format("2006-01-02 15:04:05"),
		CreatedBy:  operatorID,
	}, nil
}

func (s *ScoreService) GetTransfers(ctx context.Context, roomCode string) ([]dto.ScoreTransferResponse, error) {
	room, err := s.roomRepo.GetByCode(ctx, roomCode)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	transfers, err := s.scoreRepo.GetByRoomID(ctx, room.ID)
	if err != nil {
		return nil, err
	}

	result := make([]dto.ScoreTransferResponse, len(transfers))
	for i, t := range transfers {
		result[i] = dto.ScoreTransferResponse{
			ID:         t.ID.String(),
			LoserID:    t.LoserID.String(),
			LoserName:  t.Loser.Nickname,
			WinnerID:   t.WinnerID.String(),
			WinnerName: t.Winner.Nickname,
			Amount:     t.Amount,
			Note:       t.Note,
			CreatedAt:  t.CreatedAt.Format("2006-01-02 15:04:05"),
			CreatedBy:  t.CreatedBy.String(),
		}
	}

	return result, nil
}

func (s *ScoreService) RevokeTransfer(ctx context.Context, roomCode string, transferID string, operatorID string) error {
	room, err := s.roomRepo.GetByCode(ctx, roomCode)
	if err != nil {
		return errors.New("房间不存在")
	}

	if room.Status != model.RoomStatusActive {
		return errors.New("房间已结算，无法撤销")
	}

	tid, err := uuid.Parse(transferID)
	if err != nil {
		return errors.New("invalid transfer ID")
	}

	transfer, err := s.scoreRepo.GetByID(ctx, tid)
	if err != nil {
		return errors.New("记录不存在")
	}

	if transfer.RoomID != room.ID {
		return errors.New("记录不属于该房间")
	}

	// Reverse the transfer in transaction
	return s.db.Transaction(func(tx *gorm.DB) error {
		// Restore loser score
		if err := tx.Model(&model.RoomMember{}).
			Where("room_id = ? AND user_id = ?", room.ID, transfer.LoserID).
			Update("score", gorm.Expr("score + ?", transfer.Amount)).Error; err != nil {
			return err
		}

		// Deduct winner score
		if err := tx.Model(&model.RoomMember{}).
			Where("room_id = ? AND user_id = ?", room.ID, transfer.WinnerID).
			Update("score", gorm.Expr("score - ?", transfer.Amount)).Error; err != nil {
			return err
		}

		// Delete transfer record
		return tx.Delete(&model.ScoreTransfer{}, "id = ?", tid).Error
	})
}
