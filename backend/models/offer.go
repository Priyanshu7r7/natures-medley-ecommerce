package models

import (
	"time"
)

type Offer struct {
	ID                 uint      `gorm:"primaryKey" json:"id"`
	ProductID          uint      `gorm:"not null;index" json:"productId"`
	Product            Product   `gorm:"foreignKey:ProductID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE;" json:"product"`
	DiscountPercentage float64   `gorm:"not null" json:"discountPercentage"`
	StartDate          time.Time `gorm:"not null" json:"startDate"`
	EndDate            time.Time `gorm:"not null" json:"endDate"`
	CreatedAt          time.Time `json:"createdAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
}
