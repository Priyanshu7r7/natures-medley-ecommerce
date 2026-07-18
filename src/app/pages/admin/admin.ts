import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../services/admin.service';
import { Product } from '../../services/product.service';
import { OrderService, Order, OrderItem } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { SettingsService } from '../../services/settings.service';

@Component({
  selector: 'app-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {
  isAddModalOpen = signal(false);

  
  newProduct = {
    title: '',
    description: '',
    price: 0,
    category: 'Resin Mold',
    imageUrl: '',
    images: [] as string[],
    pieces: 0,
    isBestSeller: false,
    isHero: false,

    isNewArrival: false,
    features: [] as string[],
    descriptionImages: [] as string[],
    id: '' 
  };
  selectedFiles: File[] = [];
  imagePreviewUrls: string[] = [];
  descriptionImageFiles: File[] = [];
  descriptionImagePreviewUrls: string[] = [];
  featuresInput: string = '';
  isSaving = signal<boolean>(false);
  activeTab = signal<string>(typeof localStorage !== 'undefined' && localStorage.getItem('adminActiveTab') ? localStorage.getItem('adminActiveTab')! : 'products');

  setActiveTab(tab: string) {
    this.activeTab.set(tab);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('adminActiveTab', tab);
    }
  }
  
  
  announcementEditText = signal('');
  isSavingSettings = signal(false);
  
  
  selectedCategory = signal<string>('All');
  isCategoryDropdownOpen = signal<boolean>(false);
  
  filteredProducts = computed(() => {
    const all = this.adminService.productService.allProducts();
    const cat = this.selectedCategory();
    if (cat === 'All') return all;
    if (cat === 'Hero') return all.filter(p => p.isHero);

    return all.filter(p => p.category === cat);
  });

  toggleCategoryDropdown() {
    this.isCategoryDropdownOpen.update(v => !v);
  }

  selectCategory(cat: string) {
    this.selectedCategory.set(cat);
    this.isCategoryDropdownOpen.set(false);
  }

  
  isOfferModalOpen = signal<boolean>(false);
  offerCategoryFilter = signal<string>('');
  
  newOffer = {
    productId: 0,
    discountPercentage: 0,
    startDate: '',
    endDate: ''
  };

  
  isCouponModalOpen = signal<boolean>(false);
  
  newCoupon = {
    code: '',
    discountPercentage: 0
  };

  
  orders = signal<Order[]>([]);
  isOrdersLoading = signal<boolean>(false);
  selectedOrder = signal<Order | null>(null);

  
  viewMessage: any = null;

  constructor(public adminService: AdminService, private orderService: OrderService, public authService: AuthService, public settingsService: SettingsService) {}

  async ngOnInit() {
    
    await this.adminService.productService.fetchProducts();
    await this.loadOrders();
    
    this.announcementEditText.set(this.settingsService.announcementText());
  }

  logout() {
    this.authService.adminLogout();
  }

  async loadOrders() {
    this.isOrdersLoading.set(true);
    try {
      const fetchedOrders = await this.orderService.getAdminOrders();
      this.orders.set(fetchedOrders);
    } catch (e) {
      console.error('Failed to load orders', e);
    } finally {
      this.isOrdersLoading.set(false);
    }
  }

  
  pendingOrderForAwb = signal<Order | null>(null);
  awbInput = signal('');

  async updateOrderStatus(order: Order, status: string) {
    if (!order.id) return;
    
    if (status === 'Shipped') {
      this.awbInput.set('');
      this.pendingOrderForAwb.set(order);
      return;
    }

    try {
      await this.orderService.updateOrderStatus(order.id, status, '');
      
      const fetchedOrders = await this.orderService.getAdminOrders();
      this.orders.set(fetchedOrders);
    } catch (e) {
      alert('Failed to update order status');
    }
  }

  closeAwbModal() {
    this.pendingOrderForAwb.set(null);
    this.awbInput.set('');
  }

  async confirmShipment() {
    const order = this.pendingOrderForAwb();
    if (!order || !order.id) return;
    
    const awb = this.awbInput().trim();
    if (!awb) {
      alert('AWB Tracking Number is required to ship this order.');
      return;
    }

    try {
      await this.orderService.updateOrderStatus(order.id, 'Shipped', awb);
      const fetchedOrders = await this.orderService.getAdminOrders();
      this.orders.set(fetchedOrders);
      this.closeAwbModal();
    } catch (e) {
      alert('Failed to update order status');
    }
  }

  openOrderDetails(order: Order) {
    this.selectedOrder.set(order);
  }

  closeOrderDetails() {
    this.selectedOrder.set(null);
  }

  openAddModal() {
    this.resetForm();
    this.selectedFiles = [];
    this.imagePreviewUrls = [];
    this.isAddModalOpen.set(true);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      for (let i = 0; i < input.files.length; i++) {
        const file = input.files[i];
        this.selectedFiles.push(file);
        this.imagePreviewUrls.push(URL.createObjectURL(file));
      }
    }
  }

  removeNewImage(index: number) {
    this.selectedFiles.splice(index, 1);
    this.imagePreviewUrls.splice(index, 1);
  }

  removeExistingImage(index: number) {
    this.newProduct.images.splice(index, 1);
  }

  onDescriptionImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      Array.from(input.files).forEach(file => {
        
        if (this.newProduct.descriptionImages.length + this.descriptionImageFiles.length < 6) {
          this.descriptionImageFiles.push(file);
          this.descriptionImagePreviewUrls.push(URL.createObjectURL(file));
        }
      });
    }
  }

  removeExistingDescriptionImage(index: number) {
    this.newProduct.descriptionImages.splice(index, 1);
  }

  removeNewDescriptionImage(index: number) {
    this.descriptionImageFiles.splice(index, 1);
    this.descriptionImagePreviewUrls.splice(index, 1);
  }

  
  editSettings() {
    this.announcementEditText.set(this.settingsService.announcementText());
  }

  async saveSettings() {
    if (!this.announcementEditText().trim()) return;
    
    this.isSavingSettings.set(true);
    const success = await this.settingsService.updateAnnouncement(this.announcementEditText());
    this.isSavingSettings.set(false);
    
    if (success) {
      alert('Settings saved successfully!');
    } else {
      alert('Failed to save settings.');
    }
  }

  editProduct(product: Product) {
    let existingImages = product.images ? [...product.images] : [];
    if (product.imageUrl && product.imageUrl !== 'https://via.placeholder.com/300' && !existingImages.includes(product.imageUrl)) {
      existingImages.unshift(product.imageUrl);
    }

    this.newProduct = {
      title: product.title,
      description: product.description || '',
      price: product.originalPrice ?? product.price,
      category: product.category,
      imageUrl: product.imageUrl,
      images: existingImages,
      pieces: product.pieces || 0,
      isBestSeller: product.isBestSeller || false,
      isHero: product.isHero || false,

      isNewArrival: product.isNewArrival || false,
      features: product.features || [],
      descriptionImages: product.descriptionImages || [],
      id: product.id
    };
    this.featuresInput = (product.features || []).join(', ');
    this.selectedFiles = [];
    this.imagePreviewUrls = [];
    this.descriptionImageFiles = [];
    this.descriptionImagePreviewUrls = [];
    this.isAddModalOpen.set(true);
  }

  closeAddModal() {
    this.isAddModalOpen.set(false);
    this.resetForm();
  }

  resetForm() {
    this.newProduct = {
      title: '',
      description: '',
      price: 0,
      category: 'Resin Mold',
      imageUrl: '',
      images: [] as string[],
      pieces: 0,
      isBestSeller: false,
      isHero: false,

      isNewArrival: false,
      features: [] as string[],
      descriptionImages: [] as string[],
      id: ''
    };
    this.featuresInput = '';
    this.descriptionImageFiles = [];
    this.descriptionImagePreviewUrls = [];
  }

  async saveProduct() {
    if (!this.newProduct.title || !this.newProduct.price || !this.newProduct.category) {
      alert('Product Name, Price, and Category are required. Please scroll up and fill them out.');
      return;
    }

    if (this.newProduct.isBestSeller) {
      const currentBestsellers = this.adminService.productService.allProducts().filter(p => p.isBestSeller && p.id !== this.newProduct.id);
      if (currentBestsellers.length >= 3) {
        alert('Maximum of 3 Bestseller products allowed. Please unmark another product as Bestseller first.');
        return;
      }
    }

    if (this.newProduct.isHero) {
      const currentHeros = this.adminService.productService.allProducts().filter(p => p.isHero && p.id !== this.newProduct.id);
      if (currentHeros.length >= 3) {
        alert('Maximum of 3 Hero products allowed in the hero section. Please unmark another product as Hero first.');
        return;
      }
    }

    this.isSaving.set(true);
    try {
      let finalImages = [...this.newProduct.images];
      
      
      if (this.selectedFiles.length > 0) {
        const uploadPromises = this.selectedFiles.map(file => this.adminService.uploadImage(file));
        const newUploadedUrls = await Promise.all(uploadPromises);
        finalImages = [...finalImages, ...newUploadedUrls];
      }

      
      finalImages = Array.from(new Set(finalImages));

      let finalImageUrl = finalImages.length > 0 ? finalImages[0] : 'https://via.placeholder.com/300';
      
      let finalDescImages = [...this.newProduct.descriptionImages];
      
      if (this.descriptionImageFiles.length > 0) {
        const descUploadPromises = this.descriptionImageFiles.map(file => this.adminService.uploadImage(file));
        const newDescUploadedUrls = await Promise.all(descUploadPromises);
        finalDescImages = [...finalDescImages, ...newDescUploadedUrls];
      }

      const parsedFeatures = this.featuresInput.split(',').map(f => f.trim()).filter(f => f.length > 0);

      if (this.newProduct.id) {
        
        await this.adminService.updateProduct(this.newProduct.id, {
          title: this.newProduct.title,
          description: this.newProduct.description,
          price: this.newProduct.price,
          category: this.newProduct.category,
          imageUrl: finalImageUrl,
          images: finalImages,
          pieces: this.newProduct.pieces,
          isBestSeller: this.newProduct.isBestSeller,
          isHero: this.newProduct.isHero,

          isNewArrival: this.newProduct.isNewArrival,
          features: parsedFeatures,
          descriptionImages: finalDescImages
        });
      } else {
        
        await this.adminService.addProduct({
          title: this.newProduct.title,
          description: this.newProduct.description,
          price: this.newProduct.price,
          category: this.newProduct.category,
          imageUrl: finalImageUrl,
          images: finalImages,
          pieces: this.newProduct.pieces,
          isBestSeller: this.newProduct.isBestSeller,
          isHero: this.newProduct.isHero,

          isNewArrival: this.newProduct.isNewArrival,
          features: parsedFeatures,
          descriptionImages: finalDescImages,
          badge: 'New'
        });
      }
      this.closeAddModal();
    } catch (e) {
      alert('Error saving product');
    } finally {
      this.isSaving.set(false);
    }
  }

  deleteProduct(id: string) {
    if (confirm('Are you sure you want to delete this product?')) {
      this.adminService.deleteProduct(id);
    }
  }

  
  
  onOfferCategoryChange() {
    this.newOffer.productId = 0; 
  }

  get filteredOfferProducts(): Product[] {
    const cat = this.offerCategoryFilter();
    let products = this.adminService.productService.allProducts();
    
    if (cat) {
      products = products.filter(p => p.category === cat);
    }
    return products;
  }

  openOfferModal() {
    this.newOffer = { productId: 0, discountPercentage: 0, startDate: '', endDate: '' };
    this.offerCategoryFilter.set('');
    this.isOfferModalOpen.set(true);
  }

  closeOfferModal() {
    this.isOfferModalOpen.set(false);
  }

  async saveOffer() {
    if (!this.newOffer.productId || !this.newOffer.discountPercentage || !this.newOffer.startDate || !this.newOffer.endDate) {
      alert('All fields are required');
      return;
    }

    this.isSaving.set(true);
    try {
      await this.adminService.addOffer({
        productId: Number(this.newOffer.productId),
        discountPercentage: this.newOffer.discountPercentage,
        startDate: new Date(this.newOffer.startDate).toISOString(),
        endDate: new Date(this.newOffer.endDate).toISOString()
      });
      this.closeOfferModal();
    } catch (e) {
      alert('Error saving offer');
    } finally {
      this.isSaving.set(false);
    }
  }

  deleteOffer(id: number | undefined) {
    if (id && confirm('Are you sure you want to delete this offer?')) {
      this.adminService.deleteOffer(id);
    }
  }

  
  isCategoryModalOpen = signal(false);
  newCategoryName = '';

  openCategoryModal() {
    this.newCategoryName = '';
    this.isCategoryModalOpen.set(true);
  }

  closeCategoryModal() {
    this.isCategoryModalOpen.set(false);
  }

  async saveCategory() {
    if (!this.newCategoryName.trim()) return;
    this.isSaving.set(true);
    try {
      await this.adminService.addCategory(this.newCategoryName.trim());
      this.closeCategoryModal();
    } catch (e) {
      alert('Error creating category');
    } finally {
      this.isSaving.set(false);
    }
  }

  deleteCategory(id: number) {
    if (confirm('Are you sure you want to delete this category?')) {
      this.adminService.deleteCategory(id);
    }
  }

  
  openCouponModal() {
    this.newCoupon = { code: '', discountPercentage: 0 };
    this.isCouponModalOpen.set(true);
  }

  closeCouponModal() {
    this.isCouponModalOpen.set(false);
  }

  async saveCoupon() {
    if (!this.newCoupon.code || this.newCoupon.discountPercentage <= 0 || this.newCoupon.discountPercentage > 100) {
      alert('Please enter a valid code and a percentage between 1 and 100.');
      return;
    }

    this.isSaving.set(true);
    const success = await this.adminService.createCoupon({
      code: this.newCoupon.code.toUpperCase(),
      discountPercentage: this.newCoupon.discountPercentage,
      isActive: true
    });

    this.isSaving.set(false);
    if (success) {
      this.closeCouponModal();
    } else {
      alert('Failed to save coupon. The code might already exist.');
    }
  }

  deleteCoupon(id: number | undefined) {
    if (id && confirm('Are you sure you want to delete this coupon?')) {
      this.adminService.deleteCoupon(id);
    }
  }

  toggleCoupon(id: number | undefined) {
    if (id) {
      this.adminService.toggleCouponStatus(id);
    }
  }
}
