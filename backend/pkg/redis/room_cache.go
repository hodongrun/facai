package redis

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type RoomCache struct {
	client *redis.Client
}

func NewRoomCache(client *redis.Client) *RoomCache {
	return &RoomCache{client: client}
}

// SetRoom caches room information
func (c *RoomCache) SetRoom(ctx context.Context, roomCode string, roomData map[string]interface{}) error {
	key := fmt.Sprintf("room:%s", roomCode)

	// Convert map to flat slice for HSet
	args := make([]interface{}, 0, len(roomData)*2)
	for k, v := range roomData {
		args = append(args, k, v)
	}

	err := c.client.HSet(ctx, key, args...).Err()
	if err != nil {
		return err
	}
	return c.client.Expire(ctx, key, 24*time.Hour).Err()
}

// GetRoom retrieves room information from cache
func (c *RoomCache) GetRoom(ctx context.Context, roomCode string) (map[string]string, error) {
	key := fmt.Sprintf("room:%s", roomCode)
	return c.client.HGetAll(ctx, key).Result()
}

// DeleteRoom removes room from cache
func (c *RoomCache) DeleteRoom(ctx context.Context, roomCode string) error {
	key := fmt.Sprintf("room:%s", roomCode)
	membersKey := fmt.Sprintf("room:%s:members", roomCode)
	return c.client.Del(ctx, key, membersKey).Err()
}

// UpdateMemberScore updates a member's score in cache
func (c *RoomCache) UpdateMemberScore(ctx context.Context, roomCode string, userID string, memberData map[string]interface{}) error {
	key := fmt.Sprintf("room:%s:members", roomCode)
	data, err := json.Marshal(memberData)
	if err != nil {
		return err
	}
	return c.client.HSet(ctx, key, userID, string(data)).Err()
}

// GetRoomMembers retrieves all members from cache
func (c *RoomCache) GetRoomMembers(ctx context.Context, roomCode string) (map[string]string, error) {
	key := fmt.Sprintf("room:%s:members", roomCode)
	return c.client.HGetAll(ctx, key).Result()
}

// RemoveMember removes a member from cache
func (c *RoomCache) RemoveMember(ctx context.Context, roomCode string, userID string) error {
	key := fmt.Sprintf("room:%s:members", roomCode)
	return c.client.HDel(ctx, key, userID).Err()
}

// SetUserCurrentRoom sets the current room for a user
func (c *RoomCache) SetUserCurrentRoom(ctx context.Context, userID, roomCode string) error {
	key := fmt.Sprintf("user:%s:current_room", userID)
	return c.client.Set(ctx, key, roomCode, 24*time.Hour).Err()
}

// GetUserCurrentRoom gets the current room for a user
func (c *RoomCache) GetUserCurrentRoom(ctx context.Context, userID string) (string, error) {
	key := fmt.Sprintf("user:%s:current_room", userID)
	result, err := c.client.Get(ctx, key).Result()
	if err == redis.Nil {
		return "", nil
	}
	return result, err
}

// ClearUserCurrentRoom clears the current room for a user
func (c *RoomCache) ClearUserCurrentRoom(ctx context.Context, userID string) error {
	key := fmt.Sprintf("user:%s:current_room", userID)
	return c.client.Del(ctx, key).Err()
}
