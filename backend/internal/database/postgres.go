package database

import (
	"log"
	"sumscore-backend/internal/model"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func InitPostgres(databaseURL string) error {
	var err error
	DB, err = gorm.Open(postgres.Open(databaseURL), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return err
	}

	log.Println("Connected to PostgreSQL")
	return nil
}

func AutoMigrate() error {
	return DB.AutoMigrate(
		&model.User{},
		&model.Room{},
		&model.RoomMember{},
		&model.ScoreTransfer{},
		&model.GameHistory{},
	)
}

func GetDB() *gorm.DB {
	return DB
}
