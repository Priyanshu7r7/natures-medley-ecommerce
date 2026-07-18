import { Component, signal, inject, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { Hero } from '../../components/hero/hero';
import { CategoryGrid } from '../../components/category-grid/category-grid';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';

export interface Category {
  title: string;
  imageUrl: string;
  description: string;
}

export interface IngredientCard {
  name: string;
  hindiName: string;
  icon: string;
  benefit: string;
  description: string;
  flipped: boolean;
}

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterLink, Hero, CategoryGrid],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {
  productService = inject(ProductService);
  cartService = inject(CartService);
  router = inject(Router);

  @ViewChild('carouselTrack') carouselTrack!: ElementRef<HTMLElement>;

  scrollCarousel(dir: 'prev' | 'next') {
    const track = this.carouselTrack?.nativeElement;
    if (!track) return;
    const scrollAmt = track.clientWidth * 0.75;
    track.scrollBy({ left: dir === 'next' ? scrollAmt : -scrollAmt, behavior: 'smooth' });
  }

  categories = signal<Category[]>([
    { title: 'Dry Fruit Powders', imageUrl: 'prod_sweet_sattu.jpg', description: 'Handcrafted dry fruit powders naturally sweetened with Dhaga Mishri. Perfect for everyday energy and immunity.' },
    { title: 'Superfood Seeds', imageUrl: '0002.jpg', description: 'Traditional Ayurvedic digestive seeds mix with Jeera, Saunf, Ajwain, Methi, and Coriander. A 100% natural mukhwas and home remedy for bloating and gas.' },
    { title: 'Kids Nutrition', imageUrl: '0003.jpg', description: 'Specially crafted chocolate dry fruit powder for growing children. Zero refined sugar, 100% nutrition.' }
  ]);

  ingredients = signal<IngredientCard[]>([
    { name: 'Cumin Seeds', hindiName: 'Jeera', icon: '🌱', benefit: 'Aids Digestion', description: 'Stimulates normal secretion of digestive enzymes and significantly speeds up the digestive process.', flipped: false },
    { name: 'Fennel Seeds', hindiName: 'Saunf', icon: '🌿', benefit: 'Reduces Bloating', description: 'Packed with powerful essential oils that calm intestinal muscles and prevent gas and bloating.', flipped: false },
    { name: 'Carom Seeds', hindiName: 'Ajwain', icon: '🌼', benefit: 'Instant Relief', description: 'Contains active thymol which instantly relieves acidity, indigestion, and stomach discomfort.', flipped: false },
    { name: 'Fenugreek', hindiName: 'Methi', icon: '🌾', benefit: 'Balances Sugars', description: 'High in soluble dietary fibre which helps support healthy blood sugar and strong metabolism.', flipped: false },
    { name: 'Coriander Seeds', hindiName: 'Sabhut Dhaniya', icon: '🍃', benefit: 'Cooling Gut Health', description: 'Acts as a natural cooling agent in Ayurveda, reducing internal heat and gut inflammation.', flipped: false }
  ]);

  toggleFlip(index: number) {
    this.ingredients.update(list => {
      const newList = [...list];
      newList[index] = { ...newList[index], flipped: !newList[index].flipped };
      return newList;
    });
  }

  get bestsellerProducts() {
    return this.productService.allProducts().filter(p => p.isBestSeller).slice(0, 3);
  }



  getViewCount(id: string): number {
    const numericId = parseInt(id) || 1;
    return 20 + (numericId * 3);
  }

  addToCart(product: any, event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.cartService.addToCart(product);
  }

  buyNow(product: any, event: Event) {
    event.stopPropagation();
    event.preventDefault();
    this.cartService.addToCart(product);
    this.router.navigate(['/checkout']);
  }
}
