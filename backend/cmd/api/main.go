package main

import (
	"log"
	"sumscore-backend/internal/config"
	"sumscore-backend/internal/database"
	"sumscore-backend/internal/repository"
	"sumscore-backend/internal/router"
	"sumscore-backend/internal/service"

	"github.com/gin-gonic/gin"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Set Gin mode
	gin.SetMode(cfg.GinMode)

	// Initialize PostgreSQL
	if err := database.InitPostgres(cfg.DatabaseURL); err != nil {
		log.Fatalf("Failed to connect to PostgreSQL: %v", err)
	}

	// Run migrations
	if err := database.AutoMigrate(); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}
	log.Println("Database migrations completed")

	// Initialize Redis
	if err := database.InitRedis(cfg.RedisURL); err != nil {
		log.Fatalf("Failed to connect to Redis: %v", err)
	}

	// Get database and redis clients
	db := database.GetDB()
	redisClient := database.GetRedis()

	// Initialize repositories
	userRepo := repository.NewUserRepository(db)
	roomRepo := repository.NewRoomRepository(db)
	scoreRepo := repository.NewScoreRepository(db)

	// Initialize services
	userService := service.NewUserService(userRepo, cfg.JWTSecret)
	roomService := service.NewRoomService(db, roomRepo, scoreRepo, redisClient)
	scoreService := service.NewScoreService(db, roomRepo, scoreRepo)

	// Setup router
	r := gin.Default()
	router.Setup(r, userService, roomService, scoreService)

	// Start server
	log.Printf("Server starting on port %s", cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
