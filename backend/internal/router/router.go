package router

import (
	"sumscore-backend/internal/handler"
	"sumscore-backend/internal/middleware"
	"sumscore-backend/internal/service"

	"github.com/gin-gonic/gin"
)

func Setup(
	r *gin.Engine,
	userService *service.UserService,
	roomService *service.RoomService,
	scoreService *service.ScoreService,
) {
	// Create handlers
	userHandler := handler.NewUserHandler(userService)
	roomHandler := handler.NewRoomHandler(roomService)
	scoreHandler := handler.NewScoreHandler(scoreService)

	// Apply global middleware
	r.Use(middleware.CORS())

	// API routes
	api := r.Group("/api")

	// Public routes
	api.POST("/user/register", userHandler.Register)

	// Protected routes
	auth := api.Group("")
	auth.Use(middleware.Auth(userService))
	{
		// User routes
		auth.GET("/user/profile", userHandler.GetProfile)
		auth.PUT("/user/profile", userHandler.UpdateProfile)
		auth.GET("/user/history", userHandler.GetHistory)

		// Room routes
		auth.POST("/room/create", roomHandler.CreateRoom)
		auth.GET("/room/current", roomHandler.GetCurrentRoom)
		auth.GET("/room/id/:rid", roomHandler.GetRoomByID)
		auth.GET("/room/:code", roomHandler.GetRoom)
		auth.POST("/room/:code/join", roomHandler.JoinRoom)
		auth.POST("/room/:code/leave", roomHandler.LeaveRoom)
		auth.POST("/room/:code/settle", roomHandler.SettleRoom)

		// Score routes
		auth.POST("/room/:code/score", scoreHandler.TransferScore)
		auth.GET("/room/:code/transfers", scoreHandler.GetTransfers)
		auth.DELETE("/room/:code/transfer/:id", scoreHandler.RevokeTransfer)
	}

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})
}
