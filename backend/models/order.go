package models

import (
	"time"
)

type Order struct {
	ID              uint        `gorm:"primaryKey" json:"id"`
	OrderNumber     string      `gorm:"uniqueIndex;not null" json:"orderNumber"`
	CustomerName    string      `gorm:"not null" json:"customerName"`
	CustomerEmail   string      `gorm:"not null" json:"customerEmail"`
	CustomerPhone   string      `json:"customerPhone"`
	ShippingAddress string      `gorm:"not null" json:"shippingAddress"`
	City            string      `gorm:"not null" json:"city"`
	State           string      `gorm:"not null" json:"state"`
	ZipCode         string      `gorm:"not null" json:"zipCode"`
	Status          string      `gorm:"default:'Pending'" json:"status"`
	AWBNumber       string      `json:"awbNumber"`
	TotalAmount       float64     `gorm:"not null" json:"totalAmount"`
	CouponCode        string      `json:"couponCode"`
	DiscountAmount    float64     `json:"discountAmount"`
	RazorpayOrderID   string      `json:"razorpayOrderId"`
	RazorpayPaymentID string      `json:"razorpayPaymentId"`
	RazorpaySignature string      `json:"razorpaySignature"`
	Items             []OrderItem `gorm:"foreignKey:OrderID;constraint:OnDelete:CASCADE;" json:"items"`
	CreatedAt         time.Time   `json:"createdAt"`
	UpdatedAt         time.Time   `json:"updatedAt"`
}

type OrderItem struct {
	ID          uint    `gorm:"primaryKey" json:"id"`
	OrderID     uint    `gorm:"not null" json:"orderId"`
	ProductID   uint    `gorm:"not null" json:"productId"`
	ProductName string  `gorm:"not null" json:"productName"`
	Quantity    int     `gorm:"not null" json:"quantity"`
	Price       float64 `gorm:"not null" json:"price"`
}
