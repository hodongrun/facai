package utils

import (
	"context"
	"errors"
	"math/rand"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	codeLength = 4
	codeChars  = "0123456789"
)

var rng *rand.Rand

func init() {
	rng = rand.New(rand.NewSource(time.Now().UnixNano()))
}

// GenerateRoomCode generates a unique 6-digit room code
func GenerateRoomCode(ctx context.Context, redisClient *redis.Client) (string, error) {
	for i := 0; i < 100; i++ { // Try up to 100 times
		code := generateRandomCode()

		// Check if code already exists in Redis
		exists, err := redisClient.SIsMember(ctx, "room_codes", code).Result()
		if err != nil {
			return "", err
		}

		if !exists {
			// Add to used codes set
			redisClient.SAdd(ctx, "room_codes", code)
			return code, nil
		}
	}

	return "", errors.New("unable to generate unique room code")
}

// ReleaseRoomCode releases a room code back to the pool
func ReleaseRoomCode(ctx context.Context, redisClient *redis.Client, code string) error {
	return redisClient.SRem(ctx, "room_codes", code).Err()
}

func generateRandomCode() string {
	code := make([]byte, codeLength)
	for i := range code {
		code[i] = codeChars[rng.Intn(len(codeChars))]
	}
	return string(code)
}
