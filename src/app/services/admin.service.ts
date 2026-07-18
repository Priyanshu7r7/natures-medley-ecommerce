import { API_URL } from '../api.config';
import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Product, ProductService } from './product.service';

export interface Offer {
  id?: number;
  productId: number;
  product?: Product; 
  discountPercentage: number;
  startDate: string;
  endDate: string;
}

export interface Coupon {
  id?: number;
  code: string;
  discountPercentage: number;
  isActive: boolean;
  usageCount?: number;
}

export interface ContactMessage {
  id?: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead?: boolean;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  isLoading = signal<boolean>(false);
  isBackendConnected = signal<boolean>(true);
  offers = signal<Offer[]>([]);
  coupons = signal<Coupon[]>([]);
  contactMessages = signal<ContactMessage[]>([]);
  customers = signal<any[]>([]);

  private backendUrl = `${API_URL}/api/admin`;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    public productService: ProductService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.checkBackend().then(() => {
        if (this.isBackendConnected()) {
          this.fetchOffers();
          this.fetchCoupons();
          this.fetchContactMessages();
          this.fetchCustomers();
        }
      });
    }
  }

  async checkBackend() {
    try {
      const response = await fetch(`${this.backendUrl}/products`);
      if (response.ok) this.isBackendConnected.set(true);
    } catch {
      this.isBackendConnected.set(false);
    }
  }

  async fetchCustomers() {
    if (!this.isBackendConnected()) return;
    try {
      const response = await fetch(`${this.backendUrl}/customers`);
      if (response.ok) {
        const data = await response.json();
        this.customers.set(data);
      }
    } catch (e) {
      console.error('Failed to fetch customers', e);
    }
  }

  async fetchContactMessages() {
    if (!this.isBackendConnected()) return;
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`${this.backendUrl}/contact`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        this.contactMessages.set(data);
      }
    } catch (e) {
      console.error('Failed to fetch contact messages', e);
    }
  }

  async markMessageAsRead(id: number) {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`${this.backendUrl}/contact/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        this.contactMessages.update(msgs => 
          msgs.map(m => m.id === id ? { ...m, isRead: true } : m)
        );
      }
    } catch (e) {
      console.error('Failed to mark message as read', e);
    }
  }

  async addProduct(newProduct: Partial<Product>) {

    
    if (!this.isBackendConnected()) {
      const mockProduct = {
        ...newProduct,
        id: Math.random().toString(36).substr(2, 9)
      } as Product;
      
      
      this.productService.allProducts.update(p => [mockProduct, ...p]);
      return;
    }

    
    const backendAddData = {
        name: newProduct.title,
        description: newProduct.description,
        price: Number(newProduct.price),
        category: newProduct.category,
        imageUrl: newProduct.imageUrl,
        images: newProduct.images,
        pieces: Number(newProduct.pieces),
        isBestSeller: newProduct.isBestSeller,
        isHero: newProduct.isHero,

        isNewArrival: newProduct.isNewArrival,
        features: newProduct.features,
        descriptionImages: newProduct.descriptionImages
    };

    
    try {
      const response = await fetch(`${this.backendUrl}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendAddData)
      });
      
      if (!response.ok) throw new Error('Failed to save product');
      const data = await response.json();
      const mapped = {
        id: data.product.id.toString(), title: data.product.name, price: data.product.price,
        category: data.product.category, imageUrl: data.product.imageUrl, images: data.product.images,
        badge: data.product.badge, pieces: data.product.pieces, isBestSeller: data.product.isBestSeller, isHero: data.product.isHero, isNewArrival: data.product.isNewArrival, descriptionImage: data.product.descriptionImage
      };
      this.productService.allProducts.update(p => [mapped, ...p]);
      
      
      await this.productService.fetchProducts();
    } catch (error) {
      console.error('Error adding product to backend', error);
      throw error;
    }
  }

  async updateProduct(id: string, updatedData: Partial<Product>) {

    
    if (!this.isBackendConnected()) {
      this.productService.allProducts.update(p => p.map(prod => prod.id === id ? { ...prod, ...updatedData } : prod));
      return;
    }
    
    
    const backendData = {
        name: updatedData.title,
        description: updatedData.description,
        price: Number(updatedData.price),
        category: updatedData.category,
        imageUrl: updatedData.imageUrl,
        images: updatedData.images,
        pieces: Number(updatedData.pieces),
        isBestSeller: updatedData.isBestSeller,
        isHero: updatedData.isHero,

        isNewArrival: updatedData.isNewArrival,
        features: updatedData.features,
        descriptionImages: updatedData.descriptionImages
    };

    try {
      const response = await fetch(`${this.backendUrl}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendData)
      });
      if (!response.ok) throw new Error('Failed to update product');
      
      this.productService.allProducts.update(p => p.map(prod => prod.id === id ? { ...prod, ...updatedData } : prod));
      
      
      await this.productService.fetchProducts();
    } catch (error) {
      console.error('Error updating product', error);
      throw error;
    }
  }

  async deleteProduct(id: string) {
    if (!this.isBackendConnected()) {
      this.productService.allProducts.update(p => p.filter(prod => prod.id !== id));
      return;
    }

    try {
      
      this.productService.allProducts.update(p => p.filter(prod => prod.id !== id));

      const response = await fetch(`${this.backendUrl}/products/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        
        await this.productService.fetchProducts();
        throw new Error('Failed to delete product on server');
      }
    } catch (error) {
      console.error('Error deleting product', error);
    }
  }

  async uploadImage(file: File): Promise<string> {
    if (!this.isBackendConnected()) {
      
      return URL.createObjectURL(file);
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch(`${this.backendUrl}/upload`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('Failed to upload image');
      
      const data = await response.json();
      return data.imageUrl;
    } catch (error) {
      console.error('Error uploading image', error);
      throw error;
    }
  }

  

  async fetchOffers() {
    if (!this.isBackendConnected()) return;
    try {
      const response = await fetch(`${this.backendUrl}/offers`);
      if (response.ok) {
        const data = await response.json();
        const mappedOffers = data.map((o: any) => ({
          ...o,
          product: o.product ? { ...o.product, title: o.product.name } : undefined
        }));
        this.offers.set(mappedOffers);
      }
    } catch (error) {
      console.error('Error fetching offers', error);
    }
  }

  async addOffer(offer: Partial<Offer>) {
    if (!this.isBackendConnected()) return;
    try {
      const response = await fetch(`${this.backendUrl}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offer)
      });
      if (!response.ok) throw new Error('Failed to create offer');
      await this.fetchOffers(); 
    } catch (error) {
      console.error('Error creating offer', error);
      throw error;
    }
  }

  async deleteOffer(id: number) {
    if (!this.isBackendConnected()) return;
    try {
      
      this.offers.update(o => o.filter(offer => offer.id !== id));

      const response = await fetch(`${this.backendUrl}/offers/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        
        await this.fetchOffers();
        throw new Error('Failed to delete offer on server');
      }
    } catch (error) {
      console.error('Error deleting offer', error);
      throw error;
    }
  }

  

  async addCategory(name: string) {
    if (!this.isBackendConnected()) {
      const newCat: import('./product.service').ProductCategory = {
        id: Math.floor(Math.random() * 10000),
        name
      };
      this.productService.categories.update(cats => [...cats, newCat]);
      return;
    }
    try {
      const response = await fetch(`${this.backendUrl}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (!response.ok) throw new Error('Failed to create category');
      await this.productService.fetchCategories();
    } catch (error) {
      console.error('Error creating category', error);
      throw error;
    }
  }

  

  async deleteCategory(id: number) {
    if (!this.isBackendConnected()) {
      this.productService.categories.update(cats => cats.filter(c => c.id !== id));
      return;
    }
    try {
      const response = await fetch(`${this.backendUrl}/categories/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete category');
      
      
      this.productService.categories.update(cats => cats.filter(c => c.id !== id));
      
      await this.productService.fetchCategories();
    } catch (error) {
      console.error('Error deleting category', error);
      throw error;
    }
  }

  
  async fetchCoupons() {
    try {
      const response = await fetch(`${this.backendUrl}/coupons`);
      if (response.ok) {
        const data = await response.json();
        this.coupons.set(data);
      }
    } catch (error) {
      console.error('Error fetching coupons', error);
    }
  }

  async createCoupon(coupon: Coupon) {
    try {
      const response = await fetch(`${this.backendUrl}/coupons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(coupon)
      });
      if (response.ok) {
        const newCoupon = await response.json();
        this.coupons.update(c => [...c, newCoupon]);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error creating coupon', error);
      return false;
    }
  }

  async deleteCoupon(id: number) {
    try {
      this.coupons.update(c => c.filter(coupon => coupon.id !== id));
      await fetch(`${this.backendUrl}/coupons/${id}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Error deleting coupon', error);
    }
  }

  async toggleCouponStatus(id: number) {
    try {
      
      this.coupons.update(c => c.map(coupon => 
        coupon.id === id ? { ...coupon, isActive: !coupon.isActive } : coupon
      ));
      
      const response = await fetch(`${this.backendUrl}/coupons/${id}/toggle`, {
        method: 'PUT'
      });
      
      if (!response.ok) {
        
        await this.fetchCoupons();
        throw new Error('Failed to toggle coupon status');
      }
    } catch (error) {
      console.error('Error toggling coupon status', error);
    }
  }
}
