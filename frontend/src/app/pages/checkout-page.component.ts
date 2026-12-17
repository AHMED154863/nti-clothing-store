import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Address } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-checkout-page',
  templateUrl: './checkout-page.component.html',
  styleUrls: ['./checkout-page.component.scss']
})
export class CheckoutPageComponent implements OnInit {
  address = '';
  phone = '';
  addresses: Address[] = [];
  selectedAddressId = '';
  error = '';
  saving = false;

  constructor(
    private cart: CartService,
    private auth: AuthService,
    private api: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // checkout is for signed-in customers only; a guest is sent to login and
    // brought back to the cart so the cart survives the trip
    if (!this.auth.isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }
    this.cart.refresh();
    if (this.auth.isLoggedIn) {
      this.addresses = this.auth.user?.addresses || [];
      this.phone = this.auth.user?.phone || '';
      const preferred = this.addresses.find((a) => a.isDefault) || this.addresses[0];
      if (preferred) {
        this.selectedAddressId = preferred._id || '';
        this.address = preferred.street + (preferred.apartment ? ' — ' + preferred.apartment : '');
      }
    }
  }

  get items() {
    return this.cart.items;
  }

  get total() {
    return this.cart.total;
  }

  get loggedIn() {
    return this.auth.isLoggedIn;
  }

  get isAdmin() {
    return this.auth.isAdmin;
  }

  pickAddress(): void {
    const found = this.addresses.find((a) => a._id === this.selectedAddressId);
    if (found) this.address = found.street + (found.apartment ? ' — ' + found.apartment : '');
  }

  placeOrder(): void {
    this.error = '';
    // the API refuses a guest and an admin order; stop before calling it
    if (!this.auth.isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }
    if (this.auth.isAdmin) {
      this.error = 'حساب الأدمن مش بيشتري من المتجر';
      return;
    }
    if (!this.address.trim()) {
      this.error = 'اكتب العنوان الأول';
      return;
    }
    if (!this.phone.trim()) {
      this.error = 'اكتب رقم الموبايل';
      return;
    }
    this.saving = true;
    const payload = {
      items: this.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      address: this.address,
      phone: this.phone
    };
    this.api.post<{ order: any }>('/orders', payload).subscribe({
      next: () => {
        this.saving = false;
        this.cart.refresh();
        this.router.navigate(['/orders'], { queryParams: { placed: '1' } });
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.error?.message || 'مش قادر أكمل الطلب';
      }
    });
  }
}
