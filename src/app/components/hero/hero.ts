import { Component, signal, computed, OnDestroy, PLATFORM_ID, Inject } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../services/product.service';

export interface HeroSlide {
  tabLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  image: string;
  benefitPills: string[];
  ctaText: string;
  urgencyText: string;
  urgencyPercentage: number;
}

@Component({
  selector: 'app-hero',
  imports: [CommonModule, RouterModule],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero implements OnDestroy {
  activeSlideIndex = signal(0);
  private intervalId: any;



  slides = computed(() => {
    const heroProducts = this.productService.allProducts().filter(p => p.isHero);
    if (heroProducts.length > 0) {
      return heroProducts.slice(0, 3).map((p, index) => ({
        tabLabel: `0${index + 1} • ${p.category || 'Featured'}`,
        badge: `🌿 ${p.badge || 'PREMIUM WELLNESS'}`,
        title: p.title,
        subtitle: p.description ? (p.description.length > 150 ? p.description.substring(0, 150) + '...' : p.description) : '',
        image: p.imageUrl,
        benefitPills: ['100% Pure', 'Premium Quality', 'Best Seller'],
        ctaText: `Shop ${p.category} — ₹${p.price}`,
        urgencyText: 'Limited stock remaining!',
        urgencyPercentage: Math.floor(Math.random() * 40) + 50 
      }));
    }
    return [];
  });

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private productService: ProductService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.startAutoRotate();
    }
  }

  startAutoRotate() {
    this.intervalId = setInterval(() => {
      this.nextSlide();
    }, 5000); 
  }

  nextSlide() {
    if (this.slides().length > 0) {
      this.activeSlideIndex.update(idx => (idx + 1) % this.slides().length);
    }
  }

  setSlide(index: number) {
    this.activeSlideIndex.set(index);
    this.resetAutoRotate();
  }

  tiltTransform = signal('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  isTilting = signal(false);

  onMouseMove(event: MouseEvent, element: HTMLElement) {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    
    const rotateX = ((y - centerY) / centerY) * -25;
    const rotateY = ((x - centerX) / centerX) * 25;
    
    this.isTilting.set(true);
    this.tiltTransform.set(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.1, 1.1, 1.1)`);
  }

  onMouseLeave() {
    this.isTilting.set(false);
    this.tiltTransform.set('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  }

  resetAutoRotate() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.startAutoRotate();
  }

  pauseRotation() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  resumeRotation() {
    this.resetAutoRotate();
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}
