import { API_URL } from '../api.config';
import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';


export interface ProductCategory {
  id: number;
  name: string;
}

export interface Product {
  id: string;
  title: string;
  description?: string;
  descriptionImages?: string[];
  price: number;
  category: string;
  imageUrl: string;
  badge?: string;
  pieces?: number;
  originalPrice?: number;
  discountPercentage?: number;
  isBestSeller?: boolean;
  isHero?: boolean;

  isNewArrival?: boolean;
  images?: string[];
  features?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  
  
  private readonly MOCK_CATEGORIES: ProductCategory[] = [
    { id: 1, name: 'Dry Fruit Powders' },
    { id: 2, name: 'Superfood Seeds' },
    { id: 3, name: 'Specialty Blends' }
  ];

  private readonly MOCK_PRODUCTS: Product[] = [
    {
      id: '1',
      title: 'Nature\'s Medley Dry Fruit Powder (With Dhaga Mishri)',
      description: 'Our signature blend of premium almonds, walnuts, pistachios, and seeds, sweetened naturally with pure Dhaga Mishri. Excellent for daily energy, brain health, and immunity.',
      price: 649,
      originalPrice: 799,
      discountPercentage: 18,
      category: 'Dry Fruit Powders',
      imageUrl: 'prod_sweet_sattu.jpg',
      badge: 'BESTSELLER • 18% OFF',
      pieces: 50,
      features: ['Ayurvedic', 'No Sugar', 'Protein Rich', 'High Fibre']
    },
    {
      id: '2',
      title: 'Nature\'s Medley 5-Seed Digestive Mix (Jeera • Saunf • Ajwain • Methi • Dhaniya)',
      description: 'A traditional blend of 5 powerful seeds for better digestion, gut health, and daily wellness. Rich in micronutrients and natural active compounds.',
      price: 349,
      originalPrice: 399,
      discountPercentage: 12,
      category: 'Superfood Seeds',
      imageUrl: 'prod_seeds_jar.jpg',
      badge: 'GUT FRIENDLY • 12% OFF',
      pieces: 50
    },
    {
      id: '3',
      title: 'Nature\'s Medley #KIDS Dry Fruit Powder (Instant Nutritious Drink)',
      description: 'Over 15 premium dry fruits & seeds with almonds, cashews, walnuts, and pure cocoa. Sweetened only with Dhaga Mishri. Just add milk!',
      price: 599,
      originalPrice: 699,
      discountPercentage: 14,
      category: 'Specialty Blends',
      imageUrl: 'prod_kids_dryfruit.png',
      badge: 'KIDS FAVORITE • NO REFINED SUGAR',
      pieces: 50
    },
    {
      id: '4',
      title: 'Pure Almond & Walnut Superfood Powder (Unsweetened)',
      description: '100% pure unsweetened dry fruit powder packed with clean plant protein and healthy fats to support muscle repair, brain function, and heart health.',
      price: 749,
      category: 'Dry Fruit Powders',
      imageUrl: 'prod_dryfruit_benefits.jpg',
      badge: '100% PURE',
      pieces: 50
    },
    {
      id: '5',
      title: 'Kids Brain & Bone Nourishment Sattu Blend',
      description: 'Specifically crafted for growing children, loaded with clean plant protein, calcium, magnesium, and vital antioxidants for optimal growth.',
      price: 549,
      category: 'Specialty Blends',
      imageUrl: 'prod_kids_sattu.png',
      badge: 'NEW ARRIVAL',
      pieces: 50
    }
  ];

  categories = signal<ProductCategory[]>([]);
  allProducts = signal<Product[]>([]);

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      this.fetchCategories();
      this.fetchProducts();
    }
  }

  async fetchCategories() {
    try {
      const response = await fetch(`${API_URL}/api/categories`);
      if (response.ok) {
        const data = await response.json();
        
        
        const mappedCategories: ProductCategory[] = data.map((cat: any) => ({
          id: cat.id,
          name: cat.name
        }));
        
        
        this.categories.set(mappedCategories);
      } else {
        console.warn('Using fallback Nature\'s Medley categories');
        this.categories.set(this.MOCK_CATEGORIES);
      }
    } catch (error) {
      console.warn('Using fallback Nature\'s Medley categories');
      this.categories.set(this.MOCK_CATEGORIES);
    }
  }

  async fetchProducts() {
    try {
      
      const [productsRes, offersRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/products`, { cache: 'no-store' }),
        fetch(`${API_URL}/api/admin/offers`, { cache: 'no-store' })
      ]);

      if (!productsRes.ok) throw new Error('Failed to fetch products');
      
      const productsData = await productsRes.json();
      let offersData: any[] = [];
      
      if (offersRes.ok) {
        offersData = await offersRes.json();
      }

      const now = new Date();
      
      const activeOffers = offersData.filter(offer => {
        const start = new Date(offer.startDate);
        const end = new Date(offer.endDate);
        return now >= start && now <= end;
      });
      
      
      activeOffers.sort((a, b) => b.id - a.id);

      const mappedProducts: Product[] = productsData.map((p: any) => {
        let originalPrice = p.price;
        let finalPrice = p.price;
        let discountPercentage = 0;
        let badge = p.badge;

        
        const offer = activeOffers.find(o => o.productId === p.id);
        if (offer) {
          discountPercentage = offer.discountPercentage;
          let calcPrice = originalPrice - (originalPrice * (discountPercentage / 100));
          finalPrice = Math.ceil(calcPrice - 0.50);
          badge = `${discountPercentage}% OFF`;
        } else {
          finalPrice = Math.ceil(originalPrice - 0.50);
        }

        return {
          id: p.id.toString(),
          title: p.name,
          description: p.description,
          price: finalPrice,
          originalPrice: offer ? originalPrice : undefined,
          discountPercentage: offer ? discountPercentage : undefined,
          category: p.category,
          imageUrl: p.imageUrl,
          badge: badge,
          pieces: p.pieces,
          isBestSeller: p.isBestSeller,
          isHero: p.isHero,

          isNewArrival: p.isNewArrival,
          images: p.images,
          features: p.features,
          descriptionImages: p.descriptionImages
        };
      });

      
      mappedProducts.sort((a, b) => parseInt(b.id) - parseInt(a.id));
      
      this.allProducts.set(mappedProducts);
    } catch (error) {
      console.warn('Using fallback Nature\'s Medley products');
      this.allProducts.set(this.MOCK_PRODUCTS);
    }
  }

  
  searchProducts(query: string): Product[] {
    const q = query.toLowerCase().trim();
    if (!q) return [];
    
    return this.allProducts().filter(p => 
      p.title.toLowerCase().includes(q) || 
      p.category.toLowerCase().includes(q)
    );
  }
}
