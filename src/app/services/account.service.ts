import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CartItem } from './cart.service';

export interface Order {
  orderNumber: string;
  date: string;
  total: number;
  items: CartItem[];
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class AccountService {
  orders = signal<Order[]>([]);
  savedProductIds = signal<string[]>([]);

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      this.loadState();
    }
  }

  private loadState() {
    try {
      const savedOrders = localStorage.getItem('diy_orders');
      if (savedOrders) this.orders.set(JSON.parse(savedOrders));

      const savedIds = localStorage.getItem('diy_saved_items');
      if (savedIds) this.savedProductIds.set(JSON.parse(savedIds));
    } catch (e) {
      console.error('Failed to load account state', e);
    }
  }

  private saveState() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('diy_orders', JSON.stringify(this.orders()));
      localStorage.setItem('diy_saved_items', JSON.stringify(this.savedProductIds()));
    }
  }

  
  addOrder(order: Order) {
    this.orders.update(orders => [order, ...orders]);
    this.saveState();
  }

  
  toggleSavedItem(productId: string) {
    this.savedProductIds.update(ids => {
      if (ids.includes(productId)) {
        return ids.filter(id => id !== productId);
      } else {
        return [...ids, productId];
      }
    });
    this.saveState();
  }

  isSaved(productId: string): boolean {
    return this.savedProductIds().includes(productId);
  }
}
