import { Component, Inject, PLATFORM_ID, signal, OnInit } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { computed } from '@angular/core';
import { ProductService, Product } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { SettingsService } from '../../services/settings.service';

export interface NavCategory {
  name: string;
}

export interface NavItem {
  label: string;
  link?: string;
  categories?: any[];
}

@Component({
  selector: 'app-header',
  imports: [CommonModule, RouterModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  isMobileMenuOpen = signal(false);
  isAccountMenuOpen = signal(false);
  activeCategory = signal<NavCategory | null>(null);

  navItems = computed<NavItem[]>(() => {
    const products = this.productService.allProducts();
    return [
      { label: 'Home', link: '/' },
      {
        label: 'Products',
        link: '/shop',
        categories: this.productService.categories().map(c => {
          let desc = 'Explore our premium selection';
          if (c.name.includes('Powder')) desc = 'Nutrient-rich blends for daily wellness';
          if (c.name.includes('Seed')) desc = '100% natural, raw & roasted seeds';
          if (c.name.includes('Blend')) desc = 'Expertly crafted for kids & adults';
          return {
            name: c.name,
            description: desc
          };
        })
      },
      { label: 'About Us', link: '/about' },
      { label: 'Contact Us', link: '/contact' }
    ];
  });

  rawSearchQuery = signal('');
  isSearchFocused = signal(false);

  searchSuggestions = computed(() => {
    const query = this.rawSearchQuery().toLowerCase().trim();
    if (query.length < 2) return { products: [], categories: [] as string[] };
    
    const products = this.productService.searchProducts(query).slice(0, 4);
    
    const matchedCategories: string[] = [];
    this.productService.categories().forEach(cat => {
      if (cat.name.toLowerCase().includes(query)) matchedCategories.push(cat.name);
    });
    
    const categories = Array.from(new Set(matchedCategories)).slice(0, 3);
    
    return { products, categories };
  });

  constructor(@Inject(PLATFORM_ID) private platformId: Object, private router: Router, private productService: ProductService, public authService: AuthService, public cartService: CartService, public settingsService: SettingsService) {
  }

  onSearchInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.rawSearchQuery.set(input.value);
  }

  hideSearchDropdown() {
    setTimeout(() => this.isSearchFocused.set(false), 200);
  }

  toggleAccountMenu() {
    this.isAccountMenuOpen.update(v => !v);
  }

  toggleCartDrawer() {
    this.cartService.isCartDrawerOpen.update(v => !v);
  }

  logout() {
    this.isAccountMenuOpen.set(false);
    this.authService.logout();
  }

  navigateToAuth() {
    this.router.navigate(['/auth']);
  }

  setActiveCategory(category: NavCategory) {
    this.activeCategory.set(category);
  }

  onGlobalSearch(query: string) {
    if (query.trim()) {
      this.isSearchFocused.set(false);
      this.router.navigate(['/shop'], { queryParams: { q: query.trim() } });
    }
  }

  ngOnInit() {
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen.update(v => !v);
    if (isPlatformBrowser(this.platformId)) {
      if (this.isMobileMenuOpen()) {
        document.body.style.overflow = 'hidden'; 
      } else {
        document.body.style.overflow = '';
      }
    }
  }

  closeMobileMenu() {
    this.isMobileMenuOpen.set(false);
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }
}
