package main

import (
	"log"

	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
	"github.com/joho/godotenv"
)

func main() {
	
	godotenv.Load()
	database.ConnectDB()

	products := []models.Product{
		{Name: "Geometric Bear Coaster Mold", Price: 1199, Category: "Resin Mold", Branch: "Coaster tray mold", ImageURL: "media__1781600990285.png", Badge: "Best Seller", Pieces: 50},
		{Name: "3D Roman Pillar Candle Mold", Price: 1499, Category: "Candle Mold", Branch: "3D Geometry", ImageURL: "media__1781568928129.png", Pieces: 30},
		{Name: "Minimalist Vase Plaster Mold", Price: 1799, Category: "Plaster Mold", Branch: "Gypsum vase mold", ImageURL: "media__1781568006821.png", Badge: "New", Pieces: 25},
		{Name: "Holographic Star Tray Mold", Price: 1999, Category: "Laser holographic mold", Branch: "", ImageURL: "media__1781600292016.png", Pieces: 15},
		{Name: "Peony Flower Soap Mold", Price: 999, Category: "Cake Mold & Soap Mold", Branch: "Soap mold", ImageURL: "media__1781567466699.png", Pieces: 100},
		{Name: "Crushed Crystal Filling", Price: 699, Category: "Craft filling materials", Branch: "Crushed stone", ImageURL: "media__1781569152505.png", Pieces: 200},
		{Name: "Precision Tweezer Set", Price: 799, Category: "Craft making tools & accessories", Branch: "Resin tools", ImageURL: "media__1781569245185.png", Pieces: 40},
		{Name: "Intricate Lace Fondant Mold", Price: 1199, Category: "Fondant molds", Branch: "", ImageURL: "media__1781601776546.png", Pieces: 60},
		{Name: "Abstract Human Body Candle Mold", Price: 1599, Category: "Candle Mold", Branch: "Statues & bodies", ImageURL: "media__1781600467860.png", Badge: "Trending", Pieces: 10},
		{Name: "Epoxy Resin Starter Kit", Price: 3599, Category: "Craft filling materials", Branch: "Epoxy resin", ImageURL: "media__1781566004380.png", Pieces: 5},
		{Name: "Miniature Succulent Plaster Mold", Price: 899, Category: "Plaster Mold", Branch: "Plaster flowerpot", ImageURL: "media__1781601051302.png", Pieces: 75},
		{Name: "Alphabet Keychain Resin Mold", Price: 1349, Category: "Resin Mold", Branch: "Keychain Mold", ImageURL: "media__1781601945553.png", Pieces: 120},
	}

	for _, p := range products {
		if err := database.DB.Create(&p).Error; err != nil {
			log.Printf("Failed to insert product %s: %v\n", p.Name, err)
		} else {
			log.Printf("Successfully inserted: %s\n", p.Name)
		}
	}

	log.Println("Seeding complete!")
}
