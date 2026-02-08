package service

import (
	"context"
	"errors"
	"sumscore-backend/internal/handler/dto"
	"sumscore-backend/internal/model"
	"sumscore-backend/internal/repository"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type UserService struct {
	userRepo  *repository.UserRepository
	jwtSecret string
}

func NewUserService(userRepo *repository.UserRepository, jwtSecret string) *UserService {
	return &UserService{
		userRepo:  userRepo,
		jwtSecret: jwtSecret,
	}
}

func (s *UserService) RegisterOrLogin(ctx context.Context, req dto.RegisterRequest) (*dto.RegisterResponse, error) {
	// Try to find existing user by device ID
	user, err := s.userRepo.GetByDeviceID(ctx, req.DeviceID)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, err
	}

	if user == nil {
		// Create new user
		nickname := req.Nickname
		if nickname == "" {
			nickname = "玩家"
		}
		user = &model.User{
			DeviceID: req.DeviceID,
			Nickname: nickname,
		}
		if err := s.userRepo.Create(ctx, user); err != nil {
			return nil, err
		}
	}

	// Generate JWT token
	token, err := s.generateToken(user.ID.String())
	if err != nil {
		return nil, err
	}

	return &dto.RegisterResponse{
		User: dto.UserResponse{
			ID:        user.ID.String(),
			Nickname:  user.Nickname,
			AvatarURL: user.AvatarURL,
		},
		Token: token,
	}, nil
}

func (s *UserService) GetProfile(ctx context.Context, userID string) (*dto.UserResponse, error) {
	id, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	user, err := s.userRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	return &dto.UserResponse{
		ID:        user.ID.String(),
		Nickname:  user.Nickname,
		AvatarURL: user.AvatarURL,
	}, nil
}

func (s *UserService) UpdateProfile(ctx context.Context, userID string, req dto.UpdateProfileRequest) (*dto.UserResponse, error) {
	id, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	user, err := s.userRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Nickname != "" {
		user.Nickname = req.Nickname
	}
	if req.AvatarURL != "" {
		user.AvatarURL = req.AvatarURL
	}

	if err := s.userRepo.Update(ctx, user); err != nil {
		return nil, err
	}

	return &dto.UserResponse{
		ID:        user.ID.String(),
		Nickname:  user.Nickname,
		AvatarURL: user.AvatarURL,
	}, nil
}

func (s *UserService) GetGameHistory(ctx context.Context, userID string) ([]dto.GameHistoryResponse, error) {
	id, err := uuid.Parse(userID)
	if err != nil {
		return nil, errors.New("invalid user ID")
	}

	histories, err := s.userRepo.GetGameHistory(ctx, id)
	if err != nil {
		return nil, err
	}

	result := make([]dto.GameHistoryResponse, len(histories))
	for i, h := range histories {
		settledAt := ""
		if h.SettledAt != nil {
			settledAt = h.SettledAt.Format("2006-01-02 15:04:05")
		}
		result[i] = dto.GameHistoryResponse{
			ID:          h.ID.String(),
			RoomCode:    h.RoomCode,
			RoomName:    h.RoomName,
			FinalScore:  h.FinalScore,
			Rank:        h.Rank,
			PlayerCount: h.PlayerCount,
			SettledAt:   settledAt,
		}
	}

	return result, nil
}

func (s *UserService) generateToken(userID string) (string, error) {
	claims := jwt.MapClaims{
		"user_id": userID,
		"exp":     time.Now().Add(30 * 24 * time.Hour).Unix(), // 30 days
		"iat":     time.Now().Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.jwtSecret))
}

func (s *UserService) ValidateToken(tokenString string) (string, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("invalid signing method")
		}
		return []byte(s.jwtSecret), nil
	})

	if err != nil {
		return "", err
	}

	if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
		if userID, ok := claims["user_id"].(string); ok {
			return userID, nil
		}
	}

	return "", errors.New("invalid token")
}
