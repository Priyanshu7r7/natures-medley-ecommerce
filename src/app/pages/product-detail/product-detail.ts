import { API_URL } from '../../api.config';
import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService, Product } from '../../services/product.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-product-detail',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.css'
})
export class ProductDetail implements OnInit {
  route = inject(ActivatedRoute);
  router = inject(Router);
  location = inject(Location);
  productService = inject(ProductService);
  cartService = inject(CartService);

  localQuantity = signal(1);
  productId = signal<string>('');

  
  isDescriptionExpanded = signal<boolean>(false);

  
  pincode = signal<string>('');
  isCheckingPincode = signal<boolean>(false);
  deliveryCity = signal<string | null>(null);
  pincodeError = signal<string | null>(null);
  shakePincode = signal<boolean>(false);

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.productId.set(id);
        this.localQuantity.set(1);
        this.activeImage.set('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    const savedPincode = localStorage.getItem('user_pincode');
    const savedCity = localStorage.getItem('user_city');
    if (savedPincode && savedCity) {
      
      this.pincode.set(savedPincode);
      this.deliveryCity.set(savedCity);
      
      fetch(`${API_URL}/api/pincode/${savedPincode}`)
        .then(r => r.json())
        .then(data => {
          if (!data.valid) {
            
            localStorage.removeItem('user_pincode');
            localStorage.removeItem('user_city');
            this.deliveryCity.set(null);
            this.pincode.set('');
          } else {
            
            this.deliveryCity.set(`${data.city}, ${data.state}`);
          }
        })
        .catch(() => {
          
        });
    }
  }

  product = computed(() => {
    return this.productService.allProducts().find(p => p.id === this.productId());
  });

  relatedProducts = computed(() => {
    const currentProduct = this.product();
    if (!currentProduct) return [];
    
    
    return this.productService.allProducts()
      .filter(p => p.category === currentProduct.category && p.id !== currentProduct.id)
      .slice(0, 4);
  });

  cartItem = computed(() => {
    return this.cartService.cartItems().find(item => item.product.id === this.productId());
  });

  quantity = computed(() => {
    const item = this.cartItem();
    return item ? item.quantity : this.localQuantity();
  });

  activeImage = signal<string>('');

  currentImageUrl = computed(() => {
    const p = this.product();
    if (!p) return '';
    return this.activeImage() || p.imageUrl;
  });

  allImages = computed(() => {
    const p = this.product();
    if (!p) return [];
    const imgs = p.images ? [...p.images] : [];
    if (p.imageUrl && !imgs.includes(p.imageUrl)) {
      imgs.unshift(p.imageUrl);
    }
    return imgs;
  });

  setActiveImage(url: string) {
    this.activeImage.set(url);
  }

  toggleDescription() {
    this.isDescriptionExpanded.update(v => !v);
  }

  onImageMouseMove(event: MouseEvent) {
    const el = event.currentTarget as HTMLElement;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = (event.clientX - left) / width * 100;
    const y = (event.clientY - top) / height * 100;
    
    const img = el.querySelector('img.main-image') as HTMLElement;
    if (img) {
      img.style.transformOrigin = `${x}% ${y}%`;
      img.style.transform = 'scale(2)';
    }
  }

  onImageMouseLeave(event: MouseEvent) {
    const el = event.currentTarget as HTMLElement;
    const img = el.querySelector('img.main-image') as HTMLElement;
    if (img) {
      img.style.transformOrigin = 'center center';
      img.style.transform = 'scale(1)';
    }
  }

  increaseQuantity() {
    const item = this.cartItem();
    if (item) {
      this.cartService.updateQuantity(item.product.id, item.quantity + 1);
    } else {
      this.localQuantity.update(q => q + 1);
    }
  }

  decreaseQuantity() {
    const item = this.cartItem();
    if (item) {
      if (item.quantity > 1) {
        this.cartService.updateQuantity(item.product.id, item.quantity - 1);
      } else {
        this.cartService.removeFromCart(item.product.id);
        this.localQuantity.set(1);
      }
    } else {
      this.localQuantity.update(q => (q > 1 ? q - 1 : 1));
    }
  }

  addToCart() {
    const p = this.product();
    if (p) {
      const item = this.cartItem();
      if (!item) {
        this.cartService.addToCart(p, this.localQuantity());
      } else {
        this.cartService.updateQuantity(p.id, item.quantity + 1);
      }
    }
  }

  buyNow() {
    const p = this.product();
    if (p) {
      const item = this.cartItem();
      if (!item) {
        this.cartService.addToCart(p, this.localQuantity());
      }
      this.router.navigate(['/checkout']);
    }
  }

  goBack() {
    this.location.back();
  }

  clearPincodeResult() {
    
    const savedPincode = localStorage.getItem('user_pincode');
    if (this.pincode() !== savedPincode) {
      this.deliveryCity.set(null);
      this.pincodeError.set(null);
    }
  }

  async checkPincode() {
    const code = this.pincode().trim();
    if (code.length !== 6) return;
    
    this.isCheckingPincode.set(true);
    this.pincodeError.set(null);
    this.deliveryCity.set(null);
    this.shakePincode.set(false);

    try {
      const response = await fetch(`${API_URL}/api/pincode/${code}`);
      if (!response.ok) {
        throw new Error('Invalid pincode');
      }
      const data = await response.json();
      if (data.valid) {
        const cityStr = `${data.city}, ${data.state}`;
        this.deliveryCity.set(cityStr);
        localStorage.setItem('user_pincode', code);
        localStorage.setItem('user_city', cityStr);
      } else {
        throw new Error('Invalid pincode');
      }
    } catch (e) {
      this.pincodeError.set('Invalid Pincode. Please check and try again.');
      this.shakePincode.set(true);
      setTimeout(() => this.shakePincode.set(false), 400); 
    } finally {
      this.isCheckingPincode.set(false);
    }
  }
}
