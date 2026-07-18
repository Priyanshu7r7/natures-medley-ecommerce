package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/handlers"
	"github.com/joho/godotenv"
	"github.com/rs/cors"
)

func main() {
	
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found. Reading configuration from environment variables.")
	}

	
	database.ConnectDB()

	
	handlers.InitPincodeData()

	
	r := gin.Default()
	r.SetTrustedProxies(nil)

	
	corsMiddleware := cors.New(cors.Options{
		AllowedOrigins: []string{"*"}, 
		AllowedMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders: []string{"Origin", "Content-Type", "Authorization"},
	})

	
	r.Use(func(c *gin.Context) {
		corsMiddleware.HandlerFunc(c.Writer, c.Request)
		c.Next()
	})

	
	r.Static("/uploads", "./uploads")

	
	publicApi := r.Group("/api")
	publicApi.GET("/pincode/:code", handlers.CheckPincode)

	
	r.POST("/api/auth/signup", handlers.Signup)
	r.POST("/api/auth/login", handlers.Login)
	r.POST("/api/auth/admin-login", handlers.AdminLogin)
	r.POST("/api/auth/forgot-password", handlers.ForgotPassword)
	r.POST("/api/auth/reset-password", handlers.ResetPassword)

	
	r.GET("/api/user/addresses", handlers.GetAddresses)
	r.POST("/api/user/addresses", handlers.AddAddress)
	r.DELETE("/api/user/addresses/:id", handlers.DeleteAddress)
	r.PUT("/api/user/addresses/:id/default", handlers.SetDefaultAddress)

	
	r.GET("/api/settings", handlers.GetSettings)

	
	api := r.Group("/api/admin")
	{
		
		api.POST("/products", handlers.AddProduct)
		api.GET("/products", handlers.GetProducts)
		api.PUT("/products/:id", handlers.UpdateProduct)
		api.DELETE("/products/:id", handlers.DeleteProduct)
		api.POST("/upload", handlers.UploadImage)
		api.PUT("/settings/:key", handlers.UpdateSetting)

		
		api.POST("/offers", handlers.CreateOffer)
		api.GET("/offers", handlers.GetOffers)
		api.DELETE("/offers/:id", handlers.DeleteOffer)

		
		api.GET("/categories", handlers.GetCategories)
		api.POST("/categories", handlers.CreateCategory)
		api.DELETE("/categories/:id", handlers.DeleteCategory)

		
		api.GET("/orders", handlers.GetOrders)
		api.GET("/orders/:id/tracking", handlers.GetOrderTracking)
		api.PUT("/orders/:id/status", handlers.UpdateOrderStatus)

		
		api.GET("/coupons", handlers.GetCoupons)
		api.POST("/coupons", handlers.CreateCoupon)
		api.DELETE("/coupons/:id", handlers.DeleteCoupon)
		api.PUT("/coupons/:id/toggle", handlers.ToggleCouponStatus)

		
		api.GET("/contact", handlers.GetContactMessages)
		api.PUT("/contact/:id/read", handlers.MarkMessageRead)

		// Customers
		api.GET("/customers", handlers.GetCustomers)
	}

	
	r.GET("/api/categories", handlers.GetCategories)
	r.POST("/api/orders", handlers.CreateOrder)
	r.POST("/api/contact", handlers.SubmitContactMessage)
	r.POST("/api/orders/verify", handlers.VerifyPayment)
	r.GET("/api/my-orders", handlers.GetMyOrders)
	r.GET("/api/orders/:id/tracking", handlers.GetOrderTracking)
	r.POST("/api/coupons/validate", handlers.ValidateCoupon)

	
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status": "up",
			"message": "Into-DIY Backend API is running successfully.",
		})
	})

	
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	
	log.Printf("Server starting on port %s...\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal("Failed to start server: ", err)
	}
}
