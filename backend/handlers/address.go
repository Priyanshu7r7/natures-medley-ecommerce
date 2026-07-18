package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
)


func GetAddresses(c *gin.Context) {
	userIDStr := c.Query("user_id")
	if userIDStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user_id parameter is required"})
		return
	}

	userID, err := strconv.ParseUint(userIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user_id"})
		return
	}

	var addresses []models.Address
	if err := database.DB.Where("user_id = ?", uint(userID)).Order("created_at desc").Find(&addresses).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch addresses"})
		return
	}

	c.JSON(http.StatusOK, addresses)
}


func AddAddress(c *gin.Context) {
	var address models.Address

	if err := c.ShouldBindJSON(&address); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	
	if address.IsDefault {
		
		database.DB.Model(&models.Address{}).Where("user_id = ?", address.UserID).Update("is_default", false)
	} else {
		
		var count int64
		database.DB.Model(&models.Address{}).Where("user_id = ?", address.UserID).Count(&count)
		if count == 0 {
			address.IsDefault = true
		}
	}

	if err := database.DB.Create(&address).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add address"})
		return
	}

	c.JSON(http.StatusCreated, address)
}


func DeleteAddress(c *gin.Context) {
	id := c.Param("id")

	var address models.Address
	if err := database.DB.First(&address, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Address not found"})
		return
	}

	if err := database.DB.Delete(&address).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete address"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Address deleted successfully"})
}


func SetDefaultAddress(c *gin.Context) {
	id := c.Param("id")

	var address models.Address
	if err := database.DB.First(&address, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Address not found"})
		return
	}

	
	database.DB.Model(&models.Address{}).Where("user_id = ?", address.UserID).Update("is_default", false)

	
	address.IsDefault = true
	database.DB.Save(&address)

	c.JSON(http.StatusOK, address)
}
