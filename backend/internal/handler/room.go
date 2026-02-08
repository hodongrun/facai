package handler

import (
	"net/http"
	"sumscore-backend/internal/handler/dto"
	"sumscore-backend/internal/service"

	"github.com/gin-gonic/gin"
)

type RoomHandler struct {
	roomService *service.RoomService
}

func NewRoomHandler(roomService *service.RoomService) *RoomHandler {
	return &RoomHandler{roomService: roomService}
}

// CreateRoom creates a new room
func (h *RoomHandler) CreateRoom(c *gin.Context) {
	userID := c.GetString("user_id")

	var req dto.CreateRoomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		// Name is optional, so just use empty
		req = dto.CreateRoomRequest{}
	}

	room, err := h.roomService.CreateRoom(c.Request.Context(), userID, req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, room)
}

// GetRoom returns room information by code
func (h *RoomHandler) GetRoom(c *gin.Context) {
	code := c.Param("code")

	room, err := h.roomService.GetRoomByCode(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, room)
}

// GetRoomByID returns room information by ID prefix (for QR code verification)
func (h *RoomHandler) GetRoomByID(c *gin.Context) {
	rid := c.Param("rid")

	room, err := h.roomService.GetRoomByIDPrefix(c.Request.Context(), rid)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, room)
}

// JoinRoom joins an existing room
func (h *RoomHandler) JoinRoom(c *gin.Context) {
	userID := c.GetString("user_id")
	code := c.Param("code")

	room, err := h.roomService.JoinRoom(c.Request.Context(), code, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, room)
}

// LeaveRoom leaves the current room
func (h *RoomHandler) LeaveRoom(c *gin.Context) {
	userID := c.GetString("user_id")
	code := c.Param("code")

	err := h.roomService.LeaveRoom(c.Request.Context(), code, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "已退出房间"})
}

// SettleRoom settles the room and archives results
func (h *RoomHandler) SettleRoom(c *gin.Context) {
	userID := c.GetString("user_id")
	code := c.Param("code")

	result, err := h.roomService.SettleRoom(c.Request.Context(), code, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetCurrentRoom returns the user's current active room
func (h *RoomHandler) GetCurrentRoom(c *gin.Context) {
	userID := c.GetString("user_id")

	room, err := h.roomService.GetUserCurrentRoom(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if room == nil {
		c.JSON(http.StatusOK, gin.H{"room": nil})
		return
	}

	c.JSON(http.StatusOK, gin.H{"room": room})
}
