import { API_URL } from '../api.config';
import { Injectable, signal } from '@angular/core';

export interface Address {
  id?: number;
  user_id: number;
  full_name: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  is_default: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AddressService {
  private backendUrl = `${API_URL}/api/user/addresses`;
  addresses = signal<Address[]>([]);

  async fetchAddresses(userId: number) {
    try {
      const response = await fetch(`${this.backendUrl}?user_id=${userId}`);
      if (!response.ok) throw new Error('Failed to fetch addresses');
      const data = await response.json();
      this.addresses.set(data || []);
    } catch (err) {
      console.error(err);
      this.addresses.set([]);
    }
  }

  async addAddress(address: Address) {
    try {
      const response = await fetch(this.backendUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(address)
      });
      if (!response.ok) throw new Error('Failed to add address');
      const newAddress = await response.json();
      
      
      let current = [...this.addresses()];
      if (newAddress.is_default) {
        current = current.map(a => ({ ...a, is_default: false }));
      }
      this.addresses.set([newAddress, ...current]);
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async deleteAddress(id: number) {
    try {
      const response = await fetch(`${this.backendUrl}/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete address');
      this.addresses.update(addrs => addrs.filter(a => a.id !== id));
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async setDefault(id: number) {
    try {
      const response = await fetch(`${this.backendUrl}/${id}/default`, {
        method: 'PUT'
      });
      if (!response.ok) throw new Error('Failed to set default address');
      const updated = await response.json();
      
      this.addresses.update(addrs => addrs.map(a => {
        if (a.id === id) return { ...a, is_default: true };
        return { ...a, is_default: false };
      }));
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
}
