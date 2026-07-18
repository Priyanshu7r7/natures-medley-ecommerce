package models

import "time"

type Coupon struct {
	ID                 uint      `gorm:"primaryKey" json:"id"`
	Code               string    `gorm:"uniqueIndex;not null" json:"code"`
	DiscountPercentage int       `gorm:"not null" json:"discountPercentage"`
	IsActive           bool      `gorm:"default:true" json:"isActive"`
	UsageCount         int       `gorm:"default:0" json:"usageCount"`
	CreatedAt          time.Time `json:"createdAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
}
