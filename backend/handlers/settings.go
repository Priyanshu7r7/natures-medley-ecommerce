package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
)


func GetSettings(c *gin.Context) {
	var settings []models.Setting
	if err := database.DB.Find(&settings).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve settings"})
		return
	}

	
	settingsMap := make(map[string]string)
	for _, setting := range settings {
		settingsMap[setting.Key] = setting.Value
	}

	c.JSON(http.StatusOK, settingsMap)
}


func UpdateSetting(c *gin.Context) {
	key := c.Param("key")

	var payload struct {
		Value string `json:"value" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var setting models.Setting
	
	if err := database.DB.Where("key = ?", key).First(&setting).Error; err != nil {
		setting = models.Setting{Key: key, Value: payload.Value}
		if err := database.DB.Create(&setting).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create setting"})
			return
		}
	} else {
		setting.Value = payload.Value
		if err := database.DB.Save(&setting).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update setting"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Setting updated successfully", "setting": setting})
}
