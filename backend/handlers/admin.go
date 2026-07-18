package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
)


func AddProduct(c *gin.Context) {
	var payload map[string]interface{}
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	product := models.Product{}
	if v, ok := payload["name"].(string); ok {
		product.Name = v
	}
	if v, ok := payload["description"].(string); ok {
		product.Description = v
	}
	if v, ok := payload["price"].(float64); ok {
		product.Price = v
	} else if vStr, ok := payload["price"].(string); ok {
		if f, err := strconv.ParseFloat(vStr, 64); err == nil {
			product.Price = f
		}
	}
	if v, ok := payload["pieces"].(float64); ok {
		product.Pieces = int(v)
	} else if vStr, ok := payload["pieces"].(string); ok {
		if f, err := strconv.ParseFloat(vStr, 64); err == nil {
			product.Pieces = int(f)
		}
	}
	if v, ok := payload["category"].(string); ok {
		product.Category = v
	}
	if v, ok := payload["imageUrl"].(string); ok {
		product.ImageURL = v
	}
	if v, ok := payload["badge"].(string); ok {
		product.Badge = v
	}
	if v, ok := payload["isBestSeller"].(bool); ok {
		product.IsBestSeller = v
	}
	if v, ok := payload["isHero"].(bool); ok {
		product.IsHero = v
	}

	if v, ok := payload["isNewArrival"].(bool); ok {
		product.IsNewArrival = v
	}
	if v, ok := payload["descriptionImages"]; ok {
		if imgs, ok := v.([]interface{}); ok {
			for _, img := range imgs {
				if s, ok := img.(string); ok {
					product.DescriptionImages = append(product.DescriptionImages, s)
				}
			}
		}
	}
	if v, ok := payload["images"]; ok {
		if imgs, ok := v.([]interface{}); ok {
			for _, img := range imgs {
				if s, ok := img.(string); ok {
					product.Images = append(product.Images, s)
				}
			}
		}
	}



	if err := database.DB.Create(&product).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create product"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Product created successfully", "product": product})
}


func GetProducts(c *gin.Context) {
	var products []models.Product
	if err := database.DB.Find(&products).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve products"})
		return
	}

	c.JSON(http.StatusOK, products)
}


func UpdateProduct(c *gin.Context) {
	id := c.Param("id")
	var product models.Product

	if err := database.DB.First(&product, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}

	var payload map[string]interface{}
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	
	updates := map[string]interface{}{}
	if v, ok := payload["name"].(string); ok {
		updates["name"] = v
	}
	if v, ok := payload["description"].(string); ok {
		updates["description"] = v
	}
	if v, ok := payload["price"].(float64); ok {
		updates["price"] = v
	} else if vStr, ok := payload["price"].(string); ok {
		if f, err := strconv.ParseFloat(vStr, 64); err == nil {
			updates["price"] = f
		}
	}
	if v, ok := payload["pieces"].(float64); ok {
		updates["pieces"] = int(v)
	} else if vStr, ok := payload["pieces"].(string); ok {
		if f, err := strconv.ParseFloat(vStr, 64); err == nil {
			updates["pieces"] = int(f)
		}
	}
	if v, ok := payload["category"].(string); ok {
		updates["category"] = v
	}
	if v, ok := payload["imageUrl"].(string); ok {
		updates["image_url"] = v
	}
	if v, ok := payload["badge"].(string); ok {
		updates["badge"] = v
	}
	if _, ok := payload["isBestSeller"]; ok {
		updates["is_best_seller"] = payload["isBestSeller"]
	}
	if _, ok := payload["isHero"]; ok {
		updates["is_hero"] = payload["isHero"]
	}

	if _, ok := payload["isNewArrival"]; ok {
		updates["is_new_arrival"] = payload["isNewArrival"]
	}
	if v, ok := payload["descriptionImages"]; ok {
		var imgs []string
		if imgArr, ok := v.([]interface{}); ok {
			for _, img := range imgArr {
				if s, ok := img.(string); ok {
					imgs = append(imgs, s)
				}
			}
		}
		product.DescriptionImages = imgs
		if imgBytes, err := json.Marshal(imgs); err == nil {
			updates["description_images"] = string(imgBytes)
		}
	}
	if v, ok := payload["images"]; ok {
		var imgs []string
		if imgArr, ok := v.([]interface{}); ok {
			for _, img := range imgArr {
				if s, ok := img.(string); ok {
					imgs = append(imgs, s)
				}
			}
		}
		product.Images = imgs
		if imgBytes, err := json.Marshal(imgs); err == nil {
			updates["images"] = string(imgBytes)
		}
	}

	if err := database.DB.Model(&product).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update product"})
		return
	}

	
	database.DB.First(&product, id)
	c.JSON(http.StatusOK, gin.H{"message": "Product updated successfully", "product": product})
}


func DeleteProduct(c *gin.Context) {
	id := c.Param("id")
	var product models.Product

	if err := database.DB.First(&product, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}

	if err := database.DB.Where("id = ?", id).Delete(&product).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete product"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Product deleted successfully"})
}


func CreateOffer(c *gin.Context) {
	var offer models.Offer
	if err := c.ShouldBindJSON(&offer); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	
	var product models.Product
	if err := database.DB.First(&product, offer.ProductID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}

	if err := database.DB.Create(&offer).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create offer"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Offer created successfully", "offer": offer})
}


func GetOffers(c *gin.Context) {
	var offers []models.Offer
	if err := database.DB.Preload("Product").Find(&offers).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve offers"})
		return
	}

	c.JSON(http.StatusOK, offers)
}


func DeleteOffer(c *gin.Context) {
	id := c.Param("id")
	var offer models.Offer

	if err := database.DB.First(&offer, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Offer not found"})
		return
	}

	if err := database.DB.Delete(&offer).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete offer"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Offer deleted successfully"})
}

func GetCustomers(c *gin.Context) {
	var users []models.User
	// Select only non-sensitive fields
	if err := database.DB.Select("id, name, email, role, created_at").Order("created_at desc").Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve customers"})
		return
	}

	c.JSON(http.StatusOK, users)
}
