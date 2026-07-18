package handlers

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
)


func GetCoupons(c *gin.Context) {
	var coupons []models.Coupon
	if err := database.DB.Find(&coupons).Error; err != nil {
		log.Println("Error fetching coupons:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch coupons"})
		return
	}
	c.JSON(http.StatusOK, coupons)
}


func CreateCoupon(c *gin.Context) {
	var req struct {
		Code               string `json:"code" binding:"required"`
		DiscountPercentage int    `json:"discountPercentage" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	coupon := models.Coupon{
		Code:               req.Code,
		DiscountPercentage: req.DiscountPercentage,
		IsActive:           true,
	}

	if err := database.DB.Create(&coupon).Error; err != nil {
		log.Println("Error creating coupon:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create coupon. It might already exist."})
		return
	}

	c.JSON(http.StatusCreated, coupon)
}


func DeleteCoupon(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Coupon{}, id).Error; err != nil {
		log.Println("Error deleting coupon:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete coupon"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Coupon deleted successfully"})
}


func ToggleCouponStatus(c *gin.Context) {
	id := c.Param("id")
	var coupon models.Coupon

	if err := database.DB.First(&coupon, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Coupon not found"})
		return
	}

	coupon.IsActive = !coupon.IsActive
	if err := database.DB.Save(&coupon).Error; err != nil {
		log.Println("Error updating coupon status:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update coupon status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Coupon status updated", "isActive": coupon.IsActive})
}


func ValidateCoupon(c *gin.Context) {
	var req struct {
		Code string `json:"code" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Coupon code required"})
		return
	}

	var coupon models.Coupon
	if err := database.DB.Where("code = ?", req.Code).First(&coupon).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Invalid coupon code"})
		return
	}

	if !coupon.IsActive {
		c.JSON(http.StatusBadRequest, gin.H{"error": "This coupon code is no longer active"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"code":               coupon.Code,
		"discountPercentage": coupon.DiscountPercentage,
	})
}
