package models

import (
	"time"
)

type Product struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Name         string    `gorm:"size:255;not null" json:"name"`
	Description  string    `gorm:"type:text" json:"description"`
	Price        float64   `gorm:"not null" json:"price"`
	Pieces       int       `gorm:"not null;default:0" json:"pieces"`
	Category     string    `gorm:"size:100;not null" json:"category"`
	Branch       string    `gorm:"size:100" json:"branch"`
	ImageURL     string    `gorm:"size:255" json:"imageUrl"`
	Badge        string    `gorm:"size:50" json:"badge"`
	IsBestSeller bool      `gorm:"default:false" json:"isBestSeller"`
	IsHero       bool      `gorm:"default:false" json:"isHero"`
	IsNewArrival bool      `gorm:"default:false" json:"isNewArrival"`
	Images           []string  `gorm:"serializer:json" json:"images"`
	Features          []string  `gorm:"serializer:json" json:"features"`
	DescriptionImages []string  `gorm:"serializer:json" json:"descriptionImages"`
	CreatedAt         time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}
