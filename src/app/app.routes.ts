import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { About } from './pages/about/about';
import { Contact } from './pages/contact/contact';
import { Shop } from './pages/shop/shop';
import { Auth } from './pages/auth/auth';
import { Checkout } from './pages/checkout/checkout';
import { Account } from './pages/account/account';
import { Admin } from './pages/admin/admin';
import { AdminLogin } from './pages/admin-login/admin-login';
import { adminGuard } from './guards/admin.guard';
import { authGuard } from './guards/auth.guard';
import { ProductDetail } from './pages/product-detail/product-detail';
import { ResetPassword } from './pages/reset-password/reset-password';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'about', component: About },
  { path: 'contact', component: Contact },
  { path: 'shop', component: Shop },
  { path: 'auth', component: Auth },
  { path: 'checkout', component: Checkout, canActivate: [authGuard] },
  { path: 'account', component: Account },
  { path: 'portal/admin-secure-access', component: AdminLogin },
  { path: 'admin', component: Admin, canActivate: [adminGuard] },
  { path: 'product/:id', component: ProductDetail },
  { path: 'reset-password', component: ResetPassword },
  { path: '**', redirectTo: '' }
];
