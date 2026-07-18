import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth',
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css'
})
export class Auth implements OnInit {
  isLoginMode = signal<boolean>(true);
  isForgotMode = signal<boolean>(false);
  
  
  loginError = signal<string>('');
  signupError = signal<string>('');
  forgotMessage = signal<string>('');
  prefillEmail = signal<string>('');
  
  constructor(private authService: AuthService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['mode'] === 'signup') {
        this.isLoginMode.set(false);
      }
    });
  }

  toggleMode() {
    const nextModeIsLogin = !this.isLoginMode();
    this.isLoginMode.set(nextModeIsLogin);
    this.isForgotMode.set(false);
    this.loginError.set('');
    this.signupError.set('');
    this.forgotMessage.set('');
    this.router.navigate(['/auth'], { 
      queryParams: { mode: nextModeIsLogin ? null : 'signup' },
      queryParamsHandling: 'merge'
    });
  }

  toggleForgotMode() {
    this.isForgotMode.set(true);
    this.loginError.set('');
    this.signupError.set('');
    this.forgotMessage.set('');
  }

  switchToLogin() {
    this.isLoginMode.set(true);
    this.isForgotMode.set(false);
    this.signupError.set('');
    this.loginError.set('');
    this.router.navigate(['/auth'], { 
      queryParams: { mode: null },
      queryParamsHandling: 'merge'
    });
  }

  async onForgot(form: NgForm) {
    if (form.invalid) {
      this.forgotMessage.set('Please enter a valid email address.');
      return;
    }
    
    try {
      const msg = await this.authService.forgotPassword(form.value.email);
      this.forgotMessage.set(msg);
      form.reset();
    } catch (e: any) {
      this.forgotMessage.set(e.message || 'Failed to send reset link.');
    }
  }

  async onLogin(form: NgForm) {
    if (form.invalid) {
      this.loginError.set('Please fill out all required fields.');
      return;
    }
    
    const { email, password } = form.value;
    
    if (password.length < 6) {
      this.loginError.set('Password must be at least 6 characters.');
      return;
    }
    
    this.loginError.set('');
    
    try {
      await this.authService.login(email, password);
    } catch (e: any) {
      this.loginError.set(e.message || 'Login failed.');
    }
  }

  async onSignup(form: NgForm) {
    if (form.invalid) {
      this.signupError.set('Please fill out all required fields properly.');
      return;
    }

    const { name, email, password, confirmPassword } = form.value;

    if (password.length < 6) {
      this.signupError.set('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      this.signupError.set('Passwords do not match.');
      return;
    }

    this.signupError.set('');

    try {
      await this.authService.register(name, email, password);
    } catch (e: any) {
      if (e.message && e.message.toLowerCase().includes('already in use')) {
        this.signupError.set('already_in_use');
        this.prefillEmail.set(email);
      } else {
        this.signupError.set(e.message || 'Signup failed.');
      }
    }
  }
}
