package handlers

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"math/rand"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/intodiy/backend/database"
	"github.com/intodiy/backend/models"
	razorpay "github.com/razorpay/razorpay-go"
	"gorm.io/gorm"
)

type CreateOrderRequest struct {
	CustomerName    string      `json:"customerName" binding:"required"`
	CustomerEmail   string      `json:"customerEmail" binding:"required"`
	CustomerPhone   string      `json:"customerPhone" binding:"required"`
	ShippingAddress string      `json:"shippingAddress" binding:"required"`
	City            string      `json:"city" binding:"required"`
	State           string      `json:"state" binding:"required"`
	ZipCode         string      `json:"zipCode" binding:"required"`
	CouponCode      string      `json:"couponCode"`
	Items           []OrderItem `json:"items" binding:"required,min=1"`
}

type OrderItem struct {
	ProductID uint `json:"productId" binding:"required"`
	Quantity  int  `json:"quantity" binding:"required,min=1"`
}

func CreateOrder(c *gin.Context) {
	var req CreateOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	
	var totalAmount float64
	var orderItems []models.OrderItem

	tx := database.DB.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	for _, item := range req.Items {
		var product models.Product
		if err := tx.First(&product, item.ProductID).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Product ID %d not found", item.ProductID)})
			return
		}

		if product.Pieces < item.Quantity {
			tx.Rollback()
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Insufficient stock for %s. Only %d left.", product.Name, product.Pieces)})
			return
		}

		price := product.Price
		
		
		var offer models.Offer
		now := time.Now()
		if err := tx.Where("product_id = ? AND start_date <= ? AND end_date >= ?", product.ID, now, now).Order("id desc").First(&offer).Error; err == nil {
			discount := (product.Price * offer.DiscountPercentage) / 100
			calcPrice := product.Price - discount
			price = math.Ceil(calcPrice - 0.50)
		} else {
			price = math.Ceil(price - 0.50)
		}

		totalAmount += price * float64(item.Quantity)

		product.Pieces -= item.Quantity
		if err := tx.Save(&product).Error; err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update product stock"})
			return
		}

		orderItems = append(orderItems, models.OrderItem{
			ProductID:   product.ID,
			ProductName: product.Name,
			Quantity:    item.Quantity,
			Price:       price,
		})
	}

	
	var discountAmount float64 = 0.0
	if req.CouponCode != "" {
		var coupon models.Coupon
		if err := tx.Where("code = ? AND is_active = ?", req.CouponCode, true).First(&coupon).Error; err == nil {
			exactDiscount := totalAmount * (float64(coupon.DiscountPercentage) / 100.0)
			exactSubtotal := totalAmount - exactDiscount
			roundedSubtotal := math.Ceil(exactSubtotal - 0.50)
			discountAmount = totalAmount - roundedSubtotal
		}
	}

	discountedSubtotal := totalAmount - discountAmount

	tax := 0.0
	shippingCost := 0.0
	finalTotal := discountedSubtotal + shippingCost + tax

	
	rand.Seed(time.Now().UnixNano())
	orderNumber := fmt.Sprintf("DIY-%d", rand.Intn(90000)+10000)

	
	keyID := os.Getenv("RAZORPAY_KEY_ID")
	keySecret := os.Getenv("RAZORPAY_KEY_SECRET")
	
	var razorpayOrderID string

	if keyID != "" && keySecret != "" {
		client := razorpay.NewClient(keyID, keySecret)
		
		data := map[string]interface{}{
			"amount":   int(finalTotal * 100),
			"currency": "INR",
			"receipt":  orderNumber,
		}
		body, err := client.Order.Create(data, nil)
		if err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to create Razorpay order: %v", err)})
			return
		}
		razorpayOrderID = body["id"].(string)
	} else {
		
		
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Razorpay credentials not configured on the server."})
		return
	}

	order := models.Order{
		OrderNumber:     orderNumber,
		CustomerName:    req.CustomerName,
		CustomerEmail:   req.CustomerEmail,
		CustomerPhone:   req.CustomerPhone,
		ShippingAddress: req.ShippingAddress,
		City:            req.City,
		State:           req.State,
		ZipCode:         req.ZipCode,
		TotalAmount:     finalTotal,
		CouponCode:      req.CouponCode,
		DiscountAmount:  discountAmount,
		Status:          "Pending Payment",
		RazorpayOrderID: razorpayOrderID,
		Items:           orderItems,
	}

	if err := tx.Create(&order).Error; err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order"})
		return
	}

	tx.Commit()

	c.JSON(http.StatusOK, order)
}

type VerifyPaymentRequest struct {
	RazorpayOrderID   string `json:"razorpay_order_id"`
	RazorpayPaymentID string `json:"razorpay_payment_id"`
	RazorpaySignature string `json:"razorpay_signature"`
}

func VerifyPayment(c *gin.Context) {
	var req VerifyPaymentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	keySecret := os.Getenv("RAZORPAY_KEY_SECRET")
	if keySecret == "" {
		
		UpdateOrderToPaid(c, req)
		return
	}

	
	data := req.RazorpayOrderID + "|" + req.RazorpayPaymentID
	h := hmac.New(sha256.New, []byte(keySecret))
	h.Write([]byte(data))
	expectedSignature := hex.EncodeToString(h.Sum(nil))

	if expectedSignature != req.RazorpaySignature {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payment signature"})
		return
	}

	UpdateOrderToPaid(c, req)
}

func UpdateOrderToPaid(c *gin.Context, req VerifyPaymentRequest) {
	var order models.Order
	if err := database.DB.Where("razorpay_order_id = ?", req.RazorpayOrderID).First(&order).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}

	order.Status = "Paid"
	order.RazorpayPaymentID = req.RazorpayPaymentID
	order.RazorpaySignature = req.RazorpaySignature

	if err := database.DB.Save(&order).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update order status"})
		return
	}

	
	if order.CouponCode != "" {
		database.DB.Model(&models.Coupon{}).Where("code = ?", order.CouponCode).UpdateColumn("usage_count", gorm.Expr("usage_count + ?", 1))
	}

	c.JSON(http.StatusOK, gin.H{"status": "success", "order": order})
}

func GetOrders(c *gin.Context) {
	var orders []models.Order
	if err := database.DB.Preload("Items").Order("created_at desc").Find(&orders).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch orders"})
		return
	}

	c.JSON(http.StatusOK, orders)
}

func UpdateOrderStatus(c *gin.Context) {
	id := c.Param("id")
	var req struct {
		Status    string `json:"status" binding:"required"`
		AWBNumber string `json:"awbNumber"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	
	validStatuses := map[string]bool{"Pending": true, "Verified": true, "Shipped": true, "Delivered": true, "Cancelled": true}
	if !validStatuses[req.Status] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status"})
		return
	}

	var order models.Order
	if err := database.DB.First(&order, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}

	order.Status = req.Status
	if req.AWBNumber != "" {
		order.AWBNumber = req.AWBNumber
	}
	
	if err := database.DB.Save(&order).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update order status"})
		return
	}

	c.JSON(http.StatusOK, order)
}

func GetMyOrders(c *gin.Context) {
	email := c.Query("email")
	if email == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Email parameter is required"})
		return
	}

	var orders []models.Order
	if err := database.DB.Where("customer_email = ? AND status != ?", email, "Pending Payment").Preload("Items").Order("created_at desc").Find(&orders).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch orders"})
		return
	}

	c.JSON(http.StatusOK, orders)
}

func GetOrderTracking(c *gin.Context) {
	id := c.Param("id")
	var order models.Order
	if err := database.DB.First(&order, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found"})
		return
	}

	if order.AWBNumber == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Order does not have a tracking number yet"})
		return
	}

	email := os.Getenv("SHIPROCKET_EMAIL")
	password := os.Getenv("SHIPROCKET_PASSWORD")

	if email == "" || password == "" {
		
		mockTracking := gin.H{
			"tracking_data": gin.H{
				"track_status": 1,
				"shipment_status": 6,
				"shipment_track_activities": []gin.H{
					{"date": time.Now().Add(-48 * time.Hour).Format("2006-01-02 15:04:05"), "status": "PICKED UP", "activity": "Shipment Picked Up", "location": "Warehouse, Delhi"},
					{"date": time.Now().Add(-24 * time.Hour).Format("2006-01-02 15:04:05"), "status": "IN TRANSIT", "activity": "Shipment arrived at Hub", "location": "Processing Center, Mumbai"},
					{"date": time.Now().Format("2006-01-02 15:04:05"), "status": "OUT FOR DELIVERY", "activity": "Out for delivery", "location": "Local Hub"},
				},
			},
		}
		c.JSON(http.StatusOK, mockTracking)
		return
	}

	
	authPayload := map[string]string{"email": email, "password": password}
	authBytes, _ := json.Marshal(authPayload)
	
	authRes, err := http.Post("https://apiv2.shiprocket.in/v1/external/auth/login", "application/json", bytes.NewBuffer(authBytes))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to connect to tracking provider"})
		return
	}
	defer authRes.Body.Close()
	
	var authData struct {
		Token string `json:"token"`
	}
	if err := json.NewDecoder(authRes.Body).Decode(&authData); err != nil || authData.Token == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Tracking authentication failed"})
		return
	}

	req, _ := http.NewRequest("GET", "https://apiv2.shiprocket.in/v1/external/courier/track/awb/"+order.AWBNumber, nil)
	req.Header.Set("Authorization", "Bearer "+authData.Token)
	
	client := &http.Client{Timeout: 10 * time.Second}
	trackRes, err := client.Do(req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tracking data"})
		return
	}
	defer trackRes.Body.Close()

	var trackData interface{}
	json.NewDecoder(trackRes.Body).Decode(&trackData)

	c.JSON(http.StatusOK, trackData)
}
