import { Injectable, signal, computed, Inject, PLATFORM_ID, effect, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Product, ProductService } from './product.service';

declare const fbq: any;

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  cartItems = signal<CartItem[]>([]);
  isCartDrawerOpen = signal(false);

  
  totalItems = computed(() => {
    return this.cartItems().reduce((total, item) => total + item.quantity, 0);
  });

  cartSubtotal = computed(() => {
    return this.cartItems().reduce((total, item) => total + (item.product.price * item.quantity), 0);
  });

  constructor(@Inject(PLATFORM_ID) private platformId: Object, private productService: ProductService) {
    if (isPlatformBrowser(this.platformId)) {
      const savedCart = localStorage.getItem('diy_cart');
      if (savedCart) {
        try {
          this.cartItems.set(JSON.parse(savedCart));
        } catch (e) {
          console.error('Error parsing cart from local storage', e);
        }
      }
    }

    // Keep cart prices in sync with live product offers
    effect(() => {
      const products = this.productService.allProducts();
      if (products.length > 0) {
        let cartUpdated = false;
        const currentItems = untracked(() => this.cartItems());
        
        const updatedItems = currentItems.map(item => {
          const freshProduct = products.find(p => p.id === item.product.id);
          // If the product exists and the price or offer badge has changed, update it in the cart
          if (freshProduct && (freshProduct.price !== item.product.price || freshProduct.badge !== item.product.badge)) {
            cartUpdated = true;
            return { ...item, product: freshProduct };
          }
          return item;
        });
        
        if (cartUpdated) {
          untracked(() => {
            this.cartItems.set(updatedItems);
            this.saveCart();
          });
        }
      }
    });
  }

  private saveCart() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('diy_cart', JSON.stringify(this.cartItems()));
    }
  }

  addToCart(product: Product, quantity: number = 1) {
    this.cartItems.update(items => {
      const existingItem = items.find(item => item.product.id === product.id);
      if (existingItem) {
        return items.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + quantity } 
            : item
        );
      } else {
        return [...items, { product, quantity }];
      }
    });
    this.saveCart();
    this.isCartDrawerOpen.set(true);

    if (isPlatformBrowser(this.platformId)) {
      try {
        if (typeof fbq === 'function') {
          fbq('track', 'AddToCart', {
            content_name: product.title,
            value: product.price,
            currency: 'INR'
          });
        }
      } catch (e) {
        console.warn('Facebook Pixel tracking failed', e);
      }
    }
  }

  removeFromCart(productId: string) {
    this.cartItems.update(items => items.filter(item => item.product.id !== productId));
    this.saveCart();
  }

  updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.cartItems.update(items => 
      items.map(item => 
        item.product.id === productId 
          ? { ...item, quantity } 
          : item
      )
    );
    this.saveCart();
  }

  clearCart() {
    this.cartItems.set([]);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('diy_cart');
    }
  }
}
