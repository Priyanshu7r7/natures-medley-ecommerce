package handlers

import (
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	_ "image/png"
	"math/rand"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/nfnt/resize"
)

func UploadImage(c *gin.Context) {
	
	uploadDir := "./uploads"
	if _, err := os.Stat(uploadDir); os.IsNotExist(err) {
		err := os.MkdirAll(uploadDir, os.ModePerm)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create uploads directory"})
			return
		}
	}

	
	file, err := c.FormFile("image")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Image file is required"})
		return
	}

	
	srcFile, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open uploaded file"})
		return
	}
	defer srcFile.Close()

	
	img, _, err := image.Decode(srcFile)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid image format"})
		return
	}

	
	bounds := img.Bounds()
	if bounds.Dx() > 800 {
		img = resize.Resize(800, 0, img, resize.Lanczos3)
		bounds = img.Bounds()
	}

	
	bgImg := image.NewRGBA(bounds)
	draw.Draw(bgImg, bgImg.Bounds(), &image.Uniform{color.White}, image.Point{}, draw.Src)
	draw.Draw(bgImg, bgImg.Bounds(), img, bounds.Min, draw.Over)

	
	filename := fmt.Sprintf("img_%d_%d.jpg", time.Now().UnixNano(), rand.Intn(1000000))
	filepath := filepath.Join(uploadDir, filename)

	out, err := os.Create(filepath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create output file"})
		return
	}
	defer out.Close()

	
	options := &jpeg.Options{Quality: 80}
	if err := jpeg.Encode(out, bgImg, options); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to compress image"})
		return
	}

	publicUrl := fmt.Sprintf("/uploads/%s", filename)

	c.JSON(http.StatusOK, gin.H{
		"message": "Image uploaded successfully",
		"imageUrl": publicUrl,
	})
}
