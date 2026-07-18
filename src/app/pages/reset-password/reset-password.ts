import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [CommonModule, FormsModule],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css'
})
export class ResetPassword implements OnInit {
  token = signal<string | null>(null);
  
  
  errorMessage = signal<string>('');
  successMessage = signal<string>('');
  
  constructor(
    private route: ActivatedRoute, 
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.token.set(params['token'] || null);
    });
  }

  async onReset(form: NgForm) {
    if (form.invalid) {
      this.errorMessage.set('Please fill out all required fields properly.');
      return;
    }

    const { password, confirmPassword } = form.value;
    const currentToken = this.token();

    if (!currentToken) {
      this.errorMessage.set('Invalid or missing reset token.');
      return;
    }

    if (password.length < 6) {
      this.errorMessage.set('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.errorMessage.set('');

    try {
      const msg = await this.authService.resetPassword(currentToken, password);
      this.successMessage.set(msg);
      form.reset();
      
      
      setTimeout(() => {
        this.router.navigate(['/auth']);
      }, 3000);
    } catch (e: any) {
      this.errorMessage.set(e.message || 'Failed to reset password.');
    }
  }
}
