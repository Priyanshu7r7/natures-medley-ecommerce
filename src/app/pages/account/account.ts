import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AccountService } from '../../services/account.service';
import { AuthService } from '../../services/auth.service';
import { ProductService, Product } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { OrderService, Order } from '../../services/order.service';
import { AddressService, Address } from '../../services/address.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-account',
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './account.html',
  styleUrl: './account.css'
})
export class Account implements OnInit {
  activeTab = signal<'orders' | 'saved' | 'addresses'>('orders');
  myOrders = signal<Order[]>([]);
  isLoadingOrders = signal<boolean>(false);
  itemToRemove = signal<string | null>(null);

  constructor(
    public accountService: AccountService,
    public authService: AuthService,
    private productService: ProductService,
    public cartService: CartService,
    private orderService: OrderService,
    public addressService: AddressService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    if (!this.authService.isBuyerLoggedIn()) {
      this.router.navigate(['/auth']);
      return;
    }

    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'saved') {
        this.activeTab.set('saved');
      } else if (params['tab'] === 'addresses') {
        this.activeTab.set('addresses');
        this.loadAddresses();
      } else {
        this.activeTab.set('orders');
        this.loadMyOrders();
      }
    });
  }

  async loadMyOrders() {
    const user = this.authService.buyerUser();
    if (!user || !user.email) return;

    this.isLoadingOrders.set(true);
    try {
      const orders = await this.orderService.getMyOrders(user.email);
      this.myOrders.set(orders);
    } catch (e) {
      console.error('Failed to load my orders', e);
    } finally {
      this.isLoadingOrders.set(false);
    }
  }

  setTab(tab: 'orders' | 'saved' | 'addresses') {
    this.activeTab.set(tab);
    if (tab === 'orders') {
      this.loadMyOrders();
    } else if (tab === 'addresses') {
      this.loadAddresses();
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge'
    });
  }

  
  isAddingAddress = signal<boolean>(false);
  newAddress = signal<Partial<Address>>({
    full_name: '', street: '', city: '', state: '', pincode: '', phone: '', is_default: false
  });

  async loadAddresses() {
    const user = this.authService.buyerUser();
    if (user && user.id) {
      
      
      await this.addressService.fetchAddresses(Number(user.id));
    }
  }

  openAddAddress() {
    this.isAddingAddress.set(true);
    this.newAddress.set({
      full_name: '', street: '', city: '', state: '', pincode: '', phone: '', is_default: false
    });
  }

  closeAddAddress() {
    this.isAddingAddress.set(false);
  }

  async saveAddress() {
    const user = this.authService.buyerUser();
    if (!user || !user.id) return;
    
    const addr = this.newAddress();
    if (!addr.full_name || !addr.street || !addr.city || !addr.state || !addr.pincode || !addr.phone) {
      alert("Please fill all fields");
      return;
    }

    try {
      await this.addressService.addAddress({
        ...addr,
        user_id: Number(user.id)
      } as Address);
      this.closeAddAddress();
    } catch (e) {
      alert("Failed to save address");
    }
  }

  async deleteAddress(id: number | undefined) {
    if (!id) return;
    if (confirm("Are you sure you want to delete this address?")) {
      await this.addressService.deleteAddress(id);
    }
  }

  async setAddressDefault(id: number | undefined) {
    if (!id) return;
    await this.addressService.setDefault(id);
  }

  getSavedProducts(): Product[] {
    const savedIds = this.accountService.savedProductIds();
    return this.productService.allProducts().filter(p => savedIds.includes(p.id));
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product);
    this.accountService.toggleSavedItem(product.id); 
  }

  confirmRemove(productId: string) {
    this.itemToRemove.set(productId);
  }

  cancelRemove() {
    this.itemToRemove.set(null);
  }

  executeRemove() {
    const id = this.itemToRemove();
    if (id) {
      this.accountService.toggleSavedItem(id);
      this.itemToRemove.set(null);
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  
  isTrackingModalOpen = signal<boolean>(false);
  isTrackingLoading = signal<boolean>(false);
  trackingData = signal<any>(null);
  trackingError = signal<string | null>(null);

  async openTrackingModal(orderId: number) {
    this.isTrackingModalOpen.set(true);
    this.isTrackingLoading.set(true);
    this.trackingError.set(null);
    this.trackingData.set(null);

    try {
      const data = await this.orderService.trackOrder(orderId);
      this.trackingData.set(data);
    } catch (e: any) {
      this.trackingError.set(e.message || 'Unable to fetch tracking data');
    } finally {
      this.isTrackingLoading.set(false);
    }
  }

  closeTrackingModal() {
    this.isTrackingModalOpen.set(false);
  }

  getStatusText(statusId: number, fallbackStr?: string): string {
    const statuses: {[key: number]: string} = {
      1: 'AWB Assigned',
      2: 'Label Generated',
      3: 'Pickup Scheduled',
      4: 'Picked Up',
      5: 'In Transit',
      6: 'Shipped',
      7: 'Delivered',
      8: 'Cancelled',
      9: 'RTO Initiated',
      10: 'RTO Delivered',
      17: 'Out for Delivery',
      18: 'In Transit'
    };
    if (statuses[statusId]) return statuses[statusId];
    if (fallbackStr && fallbackStr.trim() !== '') return fallbackStr;
    return 'Processing';
  }

  getTrackingStep(): number {
    const data = this.trackingData();
    if (!data || !data.tracking_data) return 1;
    const status = data.tracking_data.shipment_status;
    const activities = data.tracking_data.shipment_track_activities || [];
    
    if (status === 7) return 4;
    
    const outForDelivery = activities.some((a: any) => 
       (a.activity && a.activity.toLowerCase().includes('out for delivery')) || 
       (a.status && typeof a.status === 'string' && a.status.toLowerCase().includes('out for delivery'))
    );
    if (outForDelivery || status === 17) return 3;
    
    if (status >= 5 && status !== 8 && status !== 9 && status !== 10) return 2;
    
    return 1;
  }

  getLatestActivity(): any {
    const data = this.trackingData();
    if (!data || !data.tracking_data || !data.tracking_data.shipment_track_activities || !data.tracking_data.shipment_track_activities.length) {
      return null;
    }
    return data.tracking_data.shipment_track_activities[0];
  }

  getLatestActivityTitle(): string {
    const act = this.getLatestActivity();
    const fallbackStr = this.trackingData()?.tracking_data?.shipment_track?.[0]?.current_status;
    if (act) return act.activity || act.status || this.getStatusText(this.trackingData().tracking_data.shipment_status, fallbackStr);
    return this.getStatusText(this.trackingData()?.tracking_data?.shipment_status, fallbackStr);
  }

  getLatestActivityLocation(): string {
    const act = this.getLatestActivity();
    return act?.location || '';
  }

  getLatestActivityDate(): string | Date {
    const act = this.getLatestActivity();
    if (act?.date) return act.date;
    const track = this.trackingData()?.tracking_data?.shipment_track;
    if (track && track.length > 0 && track[0].updated_time_stamp) {
        return track[0].updated_time_stamp;
    }
    return new Date();
  }
}
