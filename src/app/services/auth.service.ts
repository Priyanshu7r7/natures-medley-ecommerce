import { API_URL } from '../api.config';
import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from './cart.service';

export interface User {
  id: string;
  email: string;
  name: string;
  initial: string;
  role?: 'user' | 'admin';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  isBuyerLoggedIn = signal<boolean>(false);
  isAdminLoggedIn = signal<boolean>(false);
  buyerUser = signal<User | null>(null);
  adminUser = signal<User | null>(null);

  
  private backendUrl = `${API_URL}/api/auth`;

  constructor(@Inject(PLATFORM_ID) private platformId: Object, private router: Router, private cartService: CartService) {
    if (isPlatformBrowser(this.platformId)) {
      
      const savedBuyer = localStorage.getItem('diy_user');
      if (savedBuyer) {
        const user = JSON.parse(savedBuyer);
        this.buyerUser.set(user);
        this.isBuyerLoggedIn.set(true);
      }

      
      const savedAdmin = localStorage.getItem('diy_admin_user');
      if (savedAdmin) {
        const admin = JSON.parse(savedAdmin);
        this.adminUser.set(admin);
        this.isAdminLoggedIn.set(true);
      }
    }
  }

  
  async login(email: string, password?: string) {
    try {
      const response = await fetch(`${this.backendUrl}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password: password || '' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      const user: User = data.user;
      user.initial = user.name.charAt(0).toUpperCase();

      this.buyerUser.set(user);
      this.isBuyerLoggedIn.set(true);
      
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('diy_user', JSON.stringify(user));
        localStorage.setItem('diy_token', data.token);
      }
      
      if (this.cartService.totalItems() > 0) {
        this.router.navigate(['/checkout']);
      } else {
        this.router.navigate(['/']);
      }
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    }
  }

  
  async register(name: string, email: string, password?: string) {
    try {
      const response = await fetch(`${this.backendUrl}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password: password || '' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      const user: User = data.user;
      user.initial = user.name.charAt(0).toUpperCase();

      this.buyerUser.set(user);
      this.isBuyerLoggedIn.set(true);
      
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('diy_user', JSON.stringify(user));
        localStorage.setItem('diy_token', data.token);
      }
      
      if (this.cartService.totalItems() > 0) {
        this.router.navigate(['/checkout']);
      } else {
        this.router.navigate(['/']);
      }
    } catch (err) {
      console.error('Register error:', err);
      throw err;
    }
  }

  
  logout() {
    this.buyerUser.set(null);
    this.isBuyerLoggedIn.set(false);
    
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('diy_user');
      localStorage.removeItem('diy_token');
    }
    
    this.router.navigate(['/']);
  }

  
  async adminLogin(email: string, password?: string) {
    try {
      const response = await fetch(`${this.backendUrl}/admin-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password: password || '' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Admin login failed');
      }

      const admin: User = data.user;
      admin.initial = admin.name.charAt(0).toUpperCase();
      
      this.adminUser.set(admin);
      this.isAdminLoggedIn.set(true);
      
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('diy_admin_user', JSON.stringify(admin));
        localStorage.setItem('diy_admin_token', data.token);
      }
      
      this.router.navigate(['/admin']);
    } catch (err) {
      console.error('Admin Login error:', err);
      throw err;
    }
  }

  
  adminLogout() {
    this.adminUser.set(null);
    this.isAdminLoggedIn.set(false);
    
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('diy_admin_user');
      localStorage.removeItem('diy_admin_token');
    }
    
    this.router.navigate(['/portal/admin-secure-access']);
  }

  
  async forgotPassword(email: string) {
    try {
      const response = await fetch(`${this.backendUrl}/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data.message;
    } catch (err) {
      console.error('Forgot Password error:', err);
      throw err;
    }
  }

  
  async resetPassword(token: string, newPassword: string) {
    try {
      const response = await fetch(`${this.backendUrl}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Reset failed');
      }

      return data.message;
    } catch (err) {
      console.error('Reset Password error:', err);
      throw err;
    }
  }
}
