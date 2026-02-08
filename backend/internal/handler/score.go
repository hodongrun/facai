package handler

import (
	"net/http"
	"sumscore-backend/internal/handler/dto"
	"sumscore-backend/internal/service"

	"github.com/gin-gonic/gin"
)

type ScoreHandler struct {
	scoreService *service.ScoreService
}

func NewScoreHandler(scoreService *service.ScoreService) *ScoreHandler {
	return &ScoreHandler{scoreService: scoreService}
}

// TransferScore records a score transfer
func (h *ScoreHandler) TransferScore(c *gin.Context) {
	userID := c.GetString("user_id")
	code := c.Param("code")

	var req dto.ScoreTransferRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "请提供完整的记分信息"})
		return
	}

	transfer, err := h.scoreService.TransferScore(c.Request.Context(), code, userID, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, transfer)
}

// GetTransfers returns all score transfers for a room
func (h *ScoreHandler) GetTransfers(c *gin.Context) {
	code := c.Param("code")

	transfers, err := h.scoreService.GetTransfers(c.Request.Context(), code)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, transfers)
}

// RevokeTransfer revokes a score transfer
func (h *ScoreHandler) RevokeTransfer(c *gin.Context) {
	userID := c.GetString("user_id")
	code := c.Param("code")
	transferID := c.Param("id")

	err := h.scoreService.RevokeTransfer(c.Request.Context(), code, transferID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "已撤销"})
}
