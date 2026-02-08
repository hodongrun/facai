package database

import (
	"context"
	"log"
	"strings"

	"github.com/redis/go-redis/v9"
)

var RedisClient *redis.Client

func InitRedis(redisURL string) error {
	// Parse redis URL: redis://host:port
	addr := strings.TrimPrefix(redisURL, "redis://")

	RedisClient = redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: "",
		DB:       0,
	})

	ctx := context.Background()
	_, err := RedisClient.Ping(ctx).Result()
	if err != nil {
		return err
	}

	log.Println("Connected to Redis")
	return nil
}

func GetRedis() *redis.Client {
	return RedisClient
}
