package service

import (
	"context"
	"errors"
	"sort"
	"sumscore-backend/internal/handler/dto"
	"sumscore-backend/internal/model"
	"sumscore-backend/internal/repository"
	pkgredis "sumscore-backend/pkg/redis"
	"sumscore-backend/pkg/utils"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"gorm.io/gorm"
)

type RoomService struct {
	db          *gorm.DB
	roomRepo    *repository.RoomRepository
	scoreRepo   *repository.ScoreRepository
	redisClient *redis.Client
	roomCache   *pkgredis.RoomCache
}

func NewRoomService(
	db *gorm.DB,
	roomRepo *repository.RoomRepository,
	scoreRepo *repository.ScoreRepository,
	redisClient *redis.Client,
) *RoomService {
	return &RoomService{
		db:          db,
		roomRepo:    roomRepo,
		scoreRepo:   scoreRepo,
		redisClient: redisClient,
		roomCache:   pkgredis.NewRoomCache(redisClient),
	}
}

func (s *RoomService) CreateRoom(ctx context.Context, userID string, name string) (*dto.RoomResponse, error) {
	ownerID, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	// Check if user is already in a room
	currentRoom, _ := s.roomCache.GetUserCurrentRoom(ctx, userID)
	if currentRoom != "" {
		// Verify the room still exists and is active
		room, err := s.roomRepo.GetByCode(ctx, currentRoom)
		if err != nil || room.Status != model.RoomStatusActive {
			// Room no longer exists or is not active, clear the cache
			s.roomCache.ClearUserCurrentRoom(ctx, userID)
		} else {
			// Check if user is still an active member
			member, err := s.roomRepo.GetActiveMember(ctx, room.ID, ownerID)
			if err != nil || member == nil {
				// User is not an active member, clear the cache
				s.roomCache.ClearUserCurrentRoom(ctx, userID)
			} else {
				return nil, errors.New("你已在房间中，请先退出当前房间")
			}
		}
	}

	// Generate unique room code
	code, err := utils.GenerateRoomCode(ctx, s.redisClient)
	if err != nil {
		return nil, err
	}

	room := &model.Room{
		Code:    code,
		OwnerID: ownerID,
		Name:    name,
		Status:  model.RoomStatusActive,
	}

	// Create room in transaction
	err = s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(room).Error; err != nil {
			return err
		}

		// Add owner as first member
		member := &model.RoomMember{
			RoomID:   room.ID,
			UserID:   ownerID,
			Score:    0,
			JoinedAt: time.Now(),
			IsActive: true,
		}
		return tx.Create(member).Error
	})

	if err != nil {
		utils.ReleaseRoomCode(ctx, s.redisClient, code)
		return nil, err
	}

	// Set user current room in cache
	s.roomCache.SetUserCurrentRoom(ctx, userID, code)

	// Fetch complete room data
	return s.GetRoomByCode(ctx, code)
}

func (s *RoomService) GetRoomByCode(ctx context.Context, code string) (*dto.RoomResponse, error) {
	room, err := s.roomRepo.GetByCode(ctx, code)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	return s.toRoomResponse(room), nil
}

func (s *RoomService) JoinRoom(ctx context.Context, code string, userID string) (*dto.RoomResponse, error) {
	uid, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	// Check if user is already in another room
	currentRoom, _ := s.roomCache.GetUserCurrentRoom(ctx, userID)
	if currentRoom != "" && currentRoom != code {
		return nil, errors.New("你已在其他房间中，请先退出")
	}

	room, err := s.roomRepo.GetByCode(ctx, code)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	if room.Status != model.RoomStatusActive {
		return nil, errors.New("房间已关闭")
	}

	// Use transaction to handle concurrent join requests
	err = s.db.Transaction(func(tx *gorm.DB) error {
		// Check if already a member (with row lock)
		var existingMember model.RoomMember
		err := tx.Where("room_id = ? AND user_id = ?", room.ID, uid).First(&existingMember).Error

		if err == nil {
			// Member exists
			if existingMember.IsActive {
				// Already active, nothing to do
				return nil
			}
			// Rejoin - reactivate membership
			return tx.Model(&existingMember).Updates(map[string]interface{}{
				"is_active": true,
				"left_at":   nil,
			}).Error
		}

		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}

		// New member - insert with conflict handling
		member := &model.RoomMember{
			RoomID:   room.ID,
			UserID:   uid,
			Score:    0,
			JoinedAt: time.Now(),
			IsActive: true,
		}
		return tx.Create(member).Error
	})

	if err != nil {
		// If unique constraint violation, user was added by concurrent request
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			s.roomCache.SetUserCurrentRoom(ctx, userID, code)
			return s.GetRoomByCode(ctx, code)
		}
		return nil, err
	}

	s.roomCache.SetUserCurrentRoom(ctx, userID, code)
	return s.GetRoomByCode(ctx, code)
}

func (s *RoomService) LeaveRoom(ctx context.Context, code string, userID string) error {
	uid, err := uuid.Parse(userID)
	if err != nil {
		return errors.New("invalid user ID")
	}

	room, err := s.roomRepo.GetByCode(ctx, code)
	if err != nil {
		return errors.New("房间不存在")
	}

	// Cannot leave if owner
	if room.OwnerID == uid {
		return errors.New("房主不能退出房间，请先结算或转让房主")
	}

	member, err := s.roomRepo.GetActiveMember(ctx, room.ID, uid)
	if err != nil {
		return errors.New("你不在该房间中")
	}

	now := time.Now()
	member.IsActive = false
	member.LeftAt = &now

	if err := s.roomRepo.UpdateMember(ctx, member); err != nil {
		return err
	}

	s.roomCache.ClearUserCurrentRoom(ctx, userID)
	return nil
}

func (s *RoomService) SettleRoom(ctx context.Context, code string, userID string) (*dto.SettlementResult, error) {
	uid, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	room, err := s.roomRepo.GetByCode(ctx, code)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	// Only owner can settle
	if room.OwnerID != uid {
		return nil, errors.New("只有房主可以结算房间")
	}

	if room.Status != model.RoomStatusActive {
		return nil, errors.New("房间已结算")
	}

	// Get all active members
	members, err := s.roomRepo.GetActiveMembers(ctx, room.ID)
	if err != nil {
		return nil, err
	}

	// Sort by score descending
	sort.Slice(members, func(i, j int) bool {
		return members[i].Score > members[j].Score
	})

	now := time.Now()
	rankings := make([]dto.SettlementRanking, len(members))
	histories := make([]model.GameHistory, len(members))

	for i, m := range members {
		rankings[i] = dto.SettlementRanking{
			UserID:     m.UserID.String(),
			Nickname:   m.User.Nickname,
			FinalScore: m.Score,
			Rank:       i + 1,
		}

		histories[i] = model.GameHistory{
			RoomID:      room.ID,
			RoomCode:    room.Code,
			RoomName:    room.Name,
			UserID:      m.UserID,
			FinalScore:  m.Score,
			Rank:        i + 1,
			PlayerCount: len(members),
			SettledAt:   &now,
		}
	}

	// Update room status and create history in transaction
	err = s.db.Transaction(func(tx *gorm.DB) error {
		room.Status = model.RoomStatusSettled
		room.SettledAt = &now
		if err := tx.Save(room).Error; err != nil {
			return err
		}

		// Mark all members as inactive
		if err := tx.Model(&model.RoomMember{}).
			Where("room_id = ?", room.ID).
			Updates(map[string]interface{}{"is_active": false, "left_at": now}).Error; err != nil {
			return err
		}

		// Create game history records
		return tx.Create(&histories).Error
	})

	if err != nil {
		return nil, err
	}

	// Clear cache
	s.roomCache.DeleteRoom(ctx, code)
	for _, m := range members {
		s.roomCache.ClearUserCurrentRoom(ctx, m.UserID.String())
	}
	utils.ReleaseRoomCode(ctx, s.redisClient, code)

	return &dto.SettlementResult{
		RoomCode: code,
		Rankings: rankings,
	}, nil
}

// GetRoomByIDPrefix finds a room by ID prefix (for QR code verification)
func (s *RoomService) GetRoomByIDPrefix(ctx context.Context, idPrefix string) (*dto.RoomResponse, error) {
	room, err := s.roomRepo.GetByIDPrefix(ctx, idPrefix)
	if err != nil {
		return nil, errors.New("房间不存在")
	}

	return s.toRoomResponseWithAllMembers(room), nil
}

func (s *RoomService) toRoomResponseWithAllMembers(room *model.Room) *dto.RoomResponse {
	members := make([]dto.RoomMemberDTO, len(room.Members))
	for i, m := range room.Members {
		members[i] = dto.RoomMemberDTO{
			UserID:    m.UserID.String(),
			Nickname:  m.User.Nickname,
			AvatarURL: m.User.AvatarURL,
			Score:     m.Score,
			IsOwner:   m.UserID == room.OwnerID,
			IsActive:  m.IsActive,
		}
	}

	return &dto.RoomResponse{
		ID:        room.ID.String(),
		Code:      room.Code,
		Name:      room.Name,
		OwnerID:   room.OwnerID.String(),
		Status:    string(room.Status),
		Members:   members,
		CreatedAt: room.CreatedAt.Format("2006-01-02 15:04:05"),
	}
}

// GetUserCurrentRoom returns the current active room for a user
func (s *RoomService) GetUserCurrentRoom(ctx context.Context, userID string) (*dto.RoomResponse, error) {
	uid, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	// Get room code from cache
	roomCode, err := s.roomCache.GetUserCurrentRoom(ctx, userID)
	if err != nil {
		return nil, err
	}
	if roomCode == "" {
		return nil, nil // No current room
	}

	// Verify room exists and is active
	room, err := s.roomRepo.GetByCode(ctx, roomCode)
	if err != nil {
		// Room doesn't exist, clear cache
		s.roomCache.ClearUserCurrentRoom(ctx, userID)
		return nil, nil
	}

	if room.Status != model.RoomStatusActive {
		// Room is not active, clear cache
		s.roomCache.ClearUserCurrentRoom(ctx, userID)
		return nil, nil
	}

	// Verify user is still an active member
	member, err := s.roomRepo.GetActiveMember(ctx, room.ID, uid)
	if err != nil || member == nil {
		// User is not an active member, clear cache
		s.roomCache.ClearUserCurrentRoom(ctx, userID)
		return nil, nil
	}

	return s.toRoomResponse(room), nil
}

func (s *RoomService) toRoomResponse(room *model.Room) *dto.RoomResponse {
	members := make([]dto.RoomMemberDTO, len(room.Members))
	for i, m := range room.Members {
		members[i] = dto.RoomMemberDTO{
			UserID:    m.UserID.String(),
			Nickname:  m.User.Nickname,
			AvatarURL: m.User.AvatarURL,
			Score:     m.Score,
			IsOwner:   m.UserID == room.OwnerID,
			IsActive:  m.IsActive,
		}
	}

	return &dto.RoomResponse{
		ID:        room.ID.String(),
		Code:      room.Code,
		Name:      room.Name,
		OwnerID:   room.OwnerID.String(),
		Status:    string(room.Status),
		Members:   members,
		CreatedAt: room.CreatedAt.Format("2006-01-02 15:04:05"),
	}
}
