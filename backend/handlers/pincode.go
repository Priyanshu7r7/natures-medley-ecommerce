package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
)

type PincodeRecord struct {
	PostOfficeName string `json:"PostOfficeName"`
	Pincode        string `json:"Pincode"`
	City           string `json:"City"`
	District       string `json:"District"`
	State          string `json:"State"`
}

type PincodeData struct {
	Sheet1 []PincodeRecord `json:"Sheet1"`
}

var PincodeMap map[string]PincodeRecord

func InitPincodeData() {
	PincodeMap = make(map[string]PincodeRecord)
	
	
	file, err := os.Open("data/pincodes.json")
	if err != nil {
		file, err = os.Open("backend/data/pincodes.json")
		if err != nil {
			log.Printf("Failed to open pincodes.json: %v", err)
			return
		}
	}
	defer file.Close()

	var data PincodeData
	if err := json.NewDecoder(file).Decode(&data); err != nil {
		log.Printf("Failed to parse pincodes.json: %v", err)
		return
	}

	for _, record := range data.Sheet1 {
		
		if _, exists := PincodeMap[record.Pincode]; !exists {
			PincodeMap[record.Pincode] = record
		}
	}
	log.Printf("Successfully loaded %d unique pincodes.", len(PincodeMap))
}

func CheckPincode(c *gin.Context) {
	code := c.Param("code")
	if record, exists := PincodeMap[code]; exists {
		c.JSON(http.StatusOK, gin.H{
			"valid": true,
			"city":  record.City,
			"state": record.State,
		})
	} else {
		c.JSON(http.StatusNotFound, gin.H{
			"valid": false,
			"error": "Pincode not found",
		})
	}
}
