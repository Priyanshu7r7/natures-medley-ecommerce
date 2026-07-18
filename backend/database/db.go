package database

import (
	"fmt"
	"log"
	"os"

	"github.com/intodiy/backend/models"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func ConnectDB() {
	host := os.Getenv("DB_HOST")
	user := os.Getenv("DB_USER")
	password := os.Getenv("DB_PASSWORD")
	dbname := os.Getenv("DB_NAME")
	port := os.Getenv("DB_PORT")

	
	if host == "" {
		host = "localhost"
	}
	if user == "" {
		user = "postgres"
	}
	if password == "" {
		password = "postgres" 
	}
	if dbname == "" {
		dbname = "intodiy"
	}
	if port == "" {
		port = "5432"
	}

	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=Asia/Kolkata",
		host, user, password, dbname, port)

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to PostgreSQL database! \n", err)
	}

	log.Println("Connection to PostgreSQL database successful.")

	
	err = db.AutoMigrate(&models.Category{}, &models.Product{}, &models.Offer{}, &models.Order{}, &models.OrderItem{}, &models.User{}, &models.Address{}, &models.Setting{}, &models.Coupon{}, &models.ContactMessage{})
	if err != nil {
		log.Fatal("Failed to run auto-migrations! \n", err)
	}

	log.Println("Auto-migration complete. Database tables are up to date.")
	DB = db

	
	seedCategories(db)
	seedProducts(db)
	seedAdmin(db)
	seedSettings()
}

func seedCategories(db *gorm.DB) {
	var count int64
	db.Model(&models.Category{}).Count(&count)
	if count == 0 {
		log.Println("Categories table is empty. Seeding default categories...")
		categories := []models.Category{
			{Name: "Dry Fruit Powders"},
			{Name: "Superfood Seeds"},
			{Name: "Specialty Blends"},
			{Name: "A2 Desi Ghee"},
			{Name: "Cold Pressed Oils"},
		}

		for _, cat := range categories {
			if err := db.Create(&cat).Error; err != nil {
				log.Printf("Failed to seed category %s: %v\n", cat.Name, err)
			}
		}
		log.Println("Categories seeded successfully.")
	}
}

func seedProducts(db *gorm.DB) {
	var count int64
	db.Model(&models.Product{}).Count(&count)
	if count == 0 {
		log.Println("Products table is empty. Seeding default products...")
		products := []models.Product{
			{
				Name:         "Nature's Medley Dry Fruit Powder (With Dhaga Mishri)",
				Description:  "Our signature blend of premium almonds, walnuts, pistachios, and seeds, sweetened naturally with pure Dhaga Mishri. Excellent for daily energy, brain health, and immunity.",
				Price:        649,
				Category:     "Dry Fruit Powders",
				Branch:       "With Dhaga Mishri",
				ImageURL:     "prod_sweet_sattu.jpg",
				Badge:        "BESTSELLER • 18% OFF",
				IsHero:       true,
				Features:     []string{"Ayurvedic", "No Sugar", "Protein Rich", "High Fibre"},
			},
			{
				Name:         "Nature's Medley 5-Seed Digestive Mix (Jeera • Saunf • Ajwain • Methi • Dhaniya)",
				Description:  "A traditional blend of 5 powerful seeds for better digestion, gut health, and daily wellness. Rich in micronutrients and natural active compounds.",
				Price:        349,
				Category:     "Superfood Seeds",
				Branch:       "Energy Seed Mix",
				ImageURL:     "prod_seeds_jar.png",
				Badge:        "GUT FRIENDLY • 12% OFF",
				IsHero:       true,
			},
			{
				Name:         "Nature's Medley #KIDS Dry Fruit Powder (Instant Nutritious Drink)",
				Description:  "Over 15 premium dry fruits & seeds with almonds, cashews, walnuts, and pure cocoa. Sweetened only with Dhaga Mishri. Just add milk!",
				Price:        599,
				Category:     "Specialty Blends",
				Branch:       "Kids Brain & Bone Growth",
				ImageURL:     "prod_kids_dryfruit.png",
				Badge:        "KIDS FAVORITE • NO REFINED SUGAR",
				IsHero:       true,
			},
			{
				Name:         "Pure Almond & Walnut Superfood Powder (Unsweetened)",
				Description:  "100% pure unsweetened dry fruit powder packed with clean plant protein and healthy fats to support muscle repair, brain function, and heart health.",
				Price:        749,
				Category:     "Dry Fruit Powders",
				Branch:       "Unsweetened Pure Blend",
				ImageURL:     "prod_dryfruit_benefits.jpg",
				Badge:        "100% PURE",
				IsHero:       false,
			},
			{
				Name:         "Kids Brain & Bone Nourishment Sattu Blend",
				Description:  "Specifically crafted for growing children, loaded with clean plant protein, calcium, magnesium, and vital antioxidants for optimal growth.",
				Price:        549,
				Category:     "Specialty Blends",
				Branch:       "Kids Brain & Bone Growth",
				ImageURL:     "prod_kids_sattu.png",
				Badge:        "NEW ARRIVAL",
				IsHero:       false,
			},
		}

		for _, prod := range products {
			if err := db.Create(&prod).Error; err != nil {
				log.Printf("Failed to seed product %s: %v\n", prod.Name, err)
			}
		}
		log.Println("Products seeded successfully.")
	}
}

func seedAdmin(db *gorm.DB) {
	var count int64
	db.Model(&models.User{}).Where("role = ?", "admin").Count(&count)
	if count == 0 {
		log.Println("No admin user found. Seeding default admin...")
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
		if err != nil {
			log.Printf("Failed to hash default admin password: %v\n", err)
			return
		}

		admin := models.User{
			Name:         "Admin",
			Email:        "admin@khusifoods.com",
			PasswordHash: string(hashedPassword),
			Role:         "admin",
		}

		if err := db.Create(&admin).Error; err != nil {
			log.Printf("Failed to create default admin: %v\n", err)
		} else {
			log.Println("Default admin seeded successfully.")
		}
	}
}

func seedSettings() {
	var setting models.Setting
	if err := DB.Where("key = ?", "announcement_text").First(&setting).Error; err != nil {
		DB.Create(&models.Setting{
			Key:   "announcement_text",
			Value: "Free Delivery on orders above ₹499 across 500+ pin codes! | Use code: <strong>MEDLEY10</strong> for 10% OFF",
		})
	}
}
