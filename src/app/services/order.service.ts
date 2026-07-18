import { API_URL } from '../api.config';
import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface OrderItem {
  id?: number;
  orderId?: number;
  productId: number;
  productName?: string;
  quantity: number;
  price?: number;
}

export interface Order {
  id?: number;
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: string;
  city: string;
  state: string;
  zipCode: string;
  status?: string;
  awbNumber?: string;
  razorpayOrderId?: string;
  totalAmount?: number;
  couponCode?: string;
  discountAmount?: number;
  items: OrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  
  private backendUrl = `${API_URL}/api`;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  async createOrder(order: Order): Promise<Order> {
    if (!isPlatformBrowser(this.platformId)) {
        throw new Error('Not running in browser');
    }

    const response = await fetch(`${this.backendUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(order)
    });

    if (!response.ok) {
      let errMsg = 'Failed to create order';
      try {
        const errData = await response.json();
        if (errData && errData.error) {
          errMsg = errData.error;
        }
      } catch(e) {}
      throw new Error(errMsg);
    }

    return await response.json();
  }

  async getAdminOrders(): Promise<Order[]> {
    if (!isPlatformBrowser(this.platformId)) return [];

    const response = await fetch(`${this.backendUrl}/admin/orders`);
    if (!response.ok) {
      throw new Error('Failed to fetch orders');
    }

    return await response.json();
  }

  async getMyOrders(email: string): Promise<Order[]> {
    if (!isPlatformBrowser(this.platformId)) return [];

    const response = await fetch(`${this.backendUrl}/my-orders?email=${encodeURIComponent(email)}`);
    if (!response.ok) {
      throw new Error('Failed to fetch my orders');
    }

    return await response.json();
  }

  async updateOrderStatus(id: number, status: string, awbNumber?: string): Promise<Order> {
    const payload: any = { status };
    if (awbNumber) {
      payload.awbNumber = awbNumber;
    }

    const response = await fetch(`${this.backendUrl}/admin/orders/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('Failed to update order status');
    }

    return await response.json();
  }

  async trackOrder(id: number): Promise<any> {
    if (!isPlatformBrowser(this.platformId)) return null;

    const response = await fetch(`${this.backendUrl}/orders/${id}/tracking`);
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to fetch tracking data');
    }

    return await response.json();
  }

  async verifyPayment(paymentDetails: { razorpay_order_id: string, razorpay_payment_id: string, razorpay_signature: string }) {
    if (!isPlatformBrowser(this.platformId)) return null;

    const response = await fetch(`${this.backendUrl}/orders/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentDetails)
    });
    if (!response.ok) {
      let errMsg = 'Payment verification failed';
      try {
        const errData = await response.json();
        if (errData && errData.error) errMsg = errData.error;
      } catch(e) {}
      throw new Error(errMsg);
    }
    return await response.json();
  }
}
