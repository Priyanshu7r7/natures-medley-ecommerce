import { Injectable, signal } from '@angular/core';
import { API_URL } from '../api.config';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  announcementText = signal<string>('Free Delivery on orders above ₹499 across 500+ pin codes! | Use code: <strong>MEDLEY10</strong> for 10% OFF');
  private baseUrl = `${API_URL}/api`;

  constructor() {
    this.fetchSettings();
  }

  async fetchSettings() {
    try {
      const response = await fetch(`${this.baseUrl}/settings`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Failed to fetch settings');
      
      const data = await response.json();
      if (data && data.announcement_text) {
        this.announcementText.set(data.announcement_text);
      }
    } catch (e) {
      console.error('Error fetching settings:', e);
    }
  }

  async updateAnnouncement(text: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/admin/settings/announcement_text`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: text })
      });
      
      if (!response.ok) throw new Error('Failed to update setting');
      
      this.announcementText.set(text);
      return true;
    } catch (e) {
      console.error('Error updating setting:', e);
      return false;
    }
  }
}
