import { Component, signal, computed, OnInit, effect, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { AccountService } from '../../services/account.service';
import { OrderService, Order, OrderItem } from '../../services/order.service';
import { ProductService } from '../../services/product.service';
import { AddressService, Address } from '../../services/address.service';
import { API_URL } from '../../api.config';

declare const fbq: any;

@Component({
  selector: 'app-checkout',
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout implements OnInit {
  
  isProcessing = signal(false);
  isSuccess = signal(false);
  taxRate = 0; 
  math = Math;
  orderNumber = '';

  
  couponInput = signal('');
  appliedCoupon = signal<{code: string, discountPercentage: number} | null>(null);
  couponError = signal('');
  isApplyingCoupon = signal(false);

  selectedAddressId = signal<number | null>(null);
  showNewAddressForm = signal<boolean>(false);
  saveNewAddress = signal<boolean>(true);

  
  shippingCost = computed(() => {
    return 0;
  });

  isFreeShipping = computed(() => true);

  discountAmount = computed(() => {
    const coupon = this.appliedCoupon();
    if (!coupon) return 0;
    let exactDiscount = this.cartService.cartSubtotal() * (coupon.discountPercentage / 100);
    let exactSubtotal = this.cartService.cartSubtotal() - exactDiscount;
    let roundedSubtotal = Math.ceil(exactSubtotal - 0.50);
    return this.cartService.cartSubtotal() - roundedSubtotal;
  });

  discountedSubtotal = computed(() => {
    return this.cartService.cartSubtotal() - this.discountAmount();
  });

  calculatedTax = computed(() => {
    return this.discountedSubtotal() * this.taxRate;
  });

  orderTotal = computed(() => {
    const subtotal = this.discountedSubtotal();
    if (this.cartService.cartSubtotal() === 0) return 0;
    return subtotal + this.shippingCost() + this.calculatedTax();
  });

  constructor(
    public cartService: CartService,
    public authService: AuthService,
    public accountService: AccountService,
    public addressService: AddressService,
    private orderService: OrderService,
    private productService: ProductService,
    private router: Router
  ) {
    effect(() => {
      const addresses = this.addressService.addresses();
      
      const currentSelected = untracked(this.selectedAddressId);
      
      if (addresses.length > 0 && !currentSelected) {
        const defaultAddr = addresses.find(a => a.is_default);
        this.selectedAddressId.set(defaultAddr ? defaultAddr.id || null : addresses[0].id || null);
        this.showNewAddressForm.set(false);
      } else if (addresses.length === 0) {
        this.showNewAddressForm.set(true);
      }
    });
  }

  ngOnInit() {
    this.productService.fetchProducts();

    const user = this.authService.buyerUser();
    if (user) {
      this.addressService.fetchAddresses(Number(user.id));
    }

    
    if (this.cartService.totalItems() === 0) {
      this.router.navigate(['/shop']);
    } else {
      try {
        if (typeof fbq === 'function') {
          fbq('track', 'InitiateCheckout', {
            value: this.cartService.cartSubtotal(),
            currency: 'INR'
          });
        }
      } catch (e) {
        console.warn('Facebook Pixel InitiateCheckout failed', e);
      }
    }
  }

  toggleNewAddress() {
    this.showNewAddressForm.set(!this.showNewAddressForm());
    if (this.showNewAddressForm()) {
      this.selectedAddressId.set(null);
    }
  }

  async applyCoupon() {
    const code = this.couponInput().trim().toUpperCase();
    if (!code) {
      this.couponError.set('Please enter a coupon code.');
      return;
    }

    this.isApplyingCoupon.set(true);
    this.couponError.set('');

    try {
      const response = await fetch(`${API_URL}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
        cache: 'no-store'
      });

      const data = await response.json();
      if (response.ok) {
        this.appliedCoupon.set(data);
        this.couponInput.set('');
      } else {
        this.couponError.set(data.error || 'Invalid coupon code');
        this.appliedCoupon.set(null);
      }
    } catch (error) {
      this.couponError.set('Failed to validate coupon. Try again later.');
    } finally {
      this.isApplyingCoupon.set(false);
    }
  }

  removeCoupon() {
    this.appliedCoupon.set(null);
    this.couponError.set('');
  }

  async onSubmit(form: NgForm) {
    
    if (this.showNewAddressForm() && form.invalid) {
      const invalidFields = Object.keys(form.controls).filter(key => form.controls[key]?.invalid);
      alert("Please check your shipping details. Invalid or missing fields: " + invalidFields.join(', '));
      
      Object.keys(form.controls).forEach(key => {
        form.controls[key]?.markAsTouched();
      });
      return;
    }

    if (!this.showNewAddressForm() && !this.selectedAddressId()) {
      alert("Please select a shipping address.");
      return;
    }

    this.isProcessing.set(true);
    
    setTimeout(async () => {
      try {
        const user = this.authService.buyerUser();
        const orderItems: OrderItem[] = this.cartService.cartItems().map(item => ({
          productId: Number(item.product.id),
          quantity: item.quantity
        }));

        let finalName = '';
        let finalEmail = user?.email || form.value.email || '';
        let finalPhone = '';
        let finalAddress = '';
        let finalCity = '';
        let finalState = '';
        let finalZipCode = '';

        if (this.showNewAddressForm()) {
          finalName = `${form.value.firstName} ${form.value.lastName}`.trim();
          finalPhone = form.value.phone;
          finalAddress = form.value.address;
          finalCity = form.value.city;
          finalState = form.value.state;
          finalZipCode = form.value.zip;

          
          if (this.saveNewAddress() && user) {
            const newAddr: Address = {
              user_id: Number(user.id),
              full_name: finalName,
              phone: finalPhone,
              street: finalAddress,
              city: finalCity,
              state: finalState,
              pincode: finalZipCode,
              is_default: this.addressService.addresses().length === 0
            };
            try {
              await this.addressService.addAddress(newAddr);
            } catch (e) {
              console.error("Failed to save address", e);
            }
          }
        } else {
          const selected = this.addressService.addresses().find(a => a.id === this.selectedAddressId());
          if (selected) {
            finalName = selected.full_name;
            finalPhone = selected.phone;
            finalAddress = selected.street;
            finalCity = selected.city;
            finalState = selected.state;
            finalZipCode = selected.pincode;
          }
        }

        const newOrder: Order = {
          customerName: finalName,
          customerEmail: finalEmail,
          customerPhone: finalPhone,
          shippingAddress: finalAddress,
          city: finalCity,
          state: finalState,
          zipCode: finalZipCode,
          couponCode: this.appliedCoupon()?.code || '',
          items: orderItems
        };

        const createdOrder = await this.orderService.createOrder(newOrder);
        
        
        const options = {
            "key": "rzp_live_T9P62UxwCFJfrL",
            "amount": createdOrder.totalAmount ? Math.round(createdOrder.totalAmount * 100) : 0, 
            "currency": "INR",
            "name": "Nature's Medley",
            "description": "Premium Traditional Superfoods",
            "image": window.location.origin + "/logo2.png",
            "order_id": createdOrder.razorpayOrderId,
            "handler": async (response: any) => {
                try {
                    await this.orderService.verifyPayment({
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_signature: response.razorpay_signature
                    });
                    
                    
                    this.orderNumber = createdOrder.orderNumber || '';
                    this.cartService.clearCart();
                    
                    try {
                      if (typeof fbq === 'function') {
                        fbq('track', 'Purchase', {
                          value: createdOrder.totalAmount,
                          currency: 'INR',
                          content_ids: orderItems.map(i => String(i.productId)),
                          content_type: 'product'
                        });
                      }
                    } catch(e) {
                      console.warn('Facebook Pixel Purchase failed', e);
                    }
                    
                    this.productService.fetchProducts(); 
                    this.isSuccess.set(true);
                    this.isProcessing.set(false);
                } catch (e: any) {
                    console.error("Verification error", e);
                    alert(`Payment verification failed: ${e.message}`);
                    this.isProcessing.set(false);
                }
            },
            "prefill": {
                "name": finalName,
                "email": finalEmail,
                "contact": finalPhone || "" 
            },
            "theme": {
                "color": "#425f38"
            },
            "modal": {
                "ondismiss": () => {
                    this.isProcessing.set(false);
                }
            }
        };

        const rzp1 = new (window as any).Razorpay(options);
        rzp1.on('payment.failed', (response: any) => {
                alert(`Payment Failed: ${response.error.description}`);
                this.isProcessing.set(false);
        });
        rzp1.open();

      } catch (error: any) {
        console.error('Failed to create order', error);
        alert(`Order Failed: ${error.message || 'There was an error processing your order. Please try again.'}`);
        this.isProcessing.set(false);
      }
    }, 500);
  }

  continueShopping() {
    this.router.navigate(['/shop']);
  }
}
