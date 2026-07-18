import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductService, Product, ProductCategory } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { AccountService } from '../../services/account.service';

export type PriceRange = 'all' | 'under1000' | '1000to2000' | 'over2000';

@Component({
  selector: 'app-shop',
  imports: [CommonModule, RouterLink],
  templateUrl: './shop.html',
  styleUrl: './shop.css'
})
export class Shop implements OnInit {
  
  get categories() { return this.productService.categories; }


  activeCategories = signal<string[]>([]);
  activePriceRange = signal<PriceRange>('all');
  activeSort = signal<string>('Sort by: Featured');
  
  searchQuery = signal<string>('');
  categorySearchQuery = signal<string>('');
  
  layoutView = signal<'grid' | 'list'>('grid');
  quickViewProduct = signal<Product | null>(null);
  isMobileFilterOpen = signal<boolean>(false);

  constructor(private route: ActivatedRoute, private productService: ProductService, public cartService: CartService, public accountService: AccountService) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['category']) {
        const cats = Array.isArray(params['category']) ? params['category'] : [params['category']];
        this.activeCategories.set(cats);
      }
    });
  }



  
  counts = computed(() => {
    const parentCounts: Record<string, number> = {};
    
    parentCounts['All Products'] = this.productService.allProducts().length;

    this.productService.allProducts().forEach(p => {
      parentCounts[p.category] = (parentCounts[p.category] || 0) + 1;
    });
    return { parent: parentCounts };
  });

  
  displayedCategories = computed(() => {
    const query = this.categorySearchQuery().toLowerCase();
    if (!query) return this.categories();

    return this.categories().map(cat => {
      if (cat.name.toLowerCase().includes(query)) {
        return cat; 
      }
      return null;
    }).filter(c => c !== null) as ProductCategory[];
  });

  
  filteredProducts = computed(() => {
    let products = [...this.productService.allProducts()];
    
    
    const activeCats = this.activeCategories();
    if (activeCats.length > 0) {
      products = products.filter(p => activeCats.includes(p.category));
    }
    
    
    if (this.activePriceRange() === 'under1000') {
      products = products.filter(p => p.price < 1000);
    } else if (this.activePriceRange() === '1000to2000') {
      products = products.filter(p => p.price >= 1000 && p.price <= 2000);
    } else if (this.activePriceRange() === 'over2000') {
      products = products.filter(p => p.price > 2000);
    }

    
    const query = this.searchQuery().toLowerCase();
    if (query) {
      products = products.filter(p => 
        p.title.toLowerCase().includes(query) || 
        p.category.toLowerCase().includes(query)
      );
    }
    
    
    const sort = this.activeSort();
    if (sort === 'Price: Low to High') {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === 'Price: High to Low') {
      products.sort((a, b) => b.price - a.price);
    } else if (sort === 'Newest Arrivals') {
      
      products.sort((a, b) => (b.isNewArrival === a.isNewArrival ? 0 : b.isNewArrival ? 1 : -1));
    }
    

    return products;
  });

  
  toggleCategory(cat: string) {
    const current = this.activeCategories();
    if (current.includes(cat)) {
      this.activeCategories.set(current.filter(c => c !== cat));
    } else {
      this.activeCategories.set([...current, cat]);
    }
  }

  isCategoryActive(cat: string): boolean {
    return this.activeCategories().includes(cat);
  }

  setPriceRange(range: PriceRange) {
    this.activePriceRange.set(range);
  }

  onSortChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.activeSort.set(select.value);
  }

  onSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  onCategorySearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.categorySearchQuery.set(input.value);
  }

  setLayout(view: 'grid' | 'list') {
    this.layoutView.set(view);
  }
  
  
  removeCategory(cat: string) {
    this.activeCategories.set(this.activeCategories().filter(c => c !== cat));
  }
  
  clearCategories() {
    this.activeCategories.set([]);
  }
  
  removePrice() {
    this.activePriceRange.set('all');
  }

  addToCart(product: Product, event: Event) {
    event.stopPropagation();
    this.cartService.addToCart(product);
  }

  toggleSavedItem(productId: string, event: Event) {
    event.stopPropagation();
    this.accountService.toggleSavedItem(productId);
  }

  
  openQuickView(product: Product, event: Event) {
    event.stopPropagation();
    this.quickViewProduct.set(product);
  }

  closeQuickView() {
    this.quickViewProduct.set(null);
  }
}
