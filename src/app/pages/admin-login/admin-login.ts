import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.css'
})
export class AdminLogin {
  email = signal('');
  password = signal('');
  error = signal('');
  isLoading = signal(false);

  constructor(private authService: AuthService) {}

  async onSubmit() {
    this.error.set('');
    this.isLoading.set(true);

    try {
      await this.authService.adminLogin(this.email(), this.password());
    } catch (e: any) {
      this.error.set(e.message || 'Invalid admin credentials. Access Denied.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
