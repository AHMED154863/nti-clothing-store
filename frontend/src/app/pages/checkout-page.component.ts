import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Address } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-checkout-page',
  template: `
    <div class="container">
      <h1 class="page-title">إتمام الطلب</h1>

      <div class="alert alert-error" *ngIf="error">{{ error }}</div>

      <div class="alert alert-warn" *ngIf="isAdmin">
        حساب الأدمن مش بيشتري من المتجر، والـ API بيرفض أي طلب من حساب أدمن كمان.
        <a routerLink="/admin">روح للوحة التحكم</a>.
      </div>

      <div class="layout" *ngIf="!isAdmin && items.length; else empty">
        <form class="card form" (ngSubmit)="placeOrder()">
          <h3>بيانات التوصيل</h3>

          <div class="field" *ngIf="addresses.length">
            <label>اختار عنوان محفوظ</label>
            <select class="select" [(ngModel)]="selectedAddressId" name="address" (change)="pickAddress()">
              <option value="">عنوان جديد</option>
              <option *ngFor="let a of addresses" [value]="a._id">
                {{ a.street }} — {{ a.apartment }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>العنوان بالتفصيل</label>
            <textarea
              class="textarea"
              name="addressText"
              [(ngModel)]="address"
              placeholder="الشارع، رقم العمارة، الدور، علامة مميزة"
            ></textarea>
          </div>

          <div class="field">
            <label>رقم الموبايل</label>
            <input class="input" name="phone" [(ngModel)]="phone" placeholder="01xxxxxxxxx" />
          </div>

          <p class="muted small">
            الدفع كاش عند الاستلام. العنوان والموبايل بيتخزنوا مع الطلب زي ما هما، فأي تعديل بعد كده
            في البروفايل مش بيغيّر الطلبات القديمة.
          </p>

          <button class="btn wide" type="submit" [disabled]="saving">
            {{ saving ? 'بيتم تأكيد الطلب...' : 'تأكيد الطلب' }}
          </button>
        </form>

        <aside class="card summary">
          <h3>الطلب</h3>
          <div class="item" *ngFor="let i of items">
            <span>{{ i.name }} × {{ i.quantity }}</span>
            <span>{{ i.currentPrice * i.quantity }} ج.م</span>
          </div>
          <div class="total">
            <span>الإجمالي</span>
            <strong>{{ total }} ج.م</strong>
          </div>
          <p class="muted small" *ngIf="!loggedIn">انت بتشتري كزائر. تقدر تسجل دخول بعد كده.</p>
        </aside>
      </div>

      <ng-template #empty>
        <div class="card empty" *ngIf="!isAdmin">مفيش حاجة في السلة تتحاسب عليها.</div>
      </ng-template>
    </div>
  `,
  styles: [
    `
      .layout {
        display: grid;
        grid-template-columns: 1fr 320px;
        gap: 20px;
        align-items: start;
      }
      .form {
        padding: 20px;
      }
      .summary {
        padding: 18px;
        display: grid;
        gap: 10px;
      }
      .item {
        display: flex;
        justify-content: space-between;
        font-size: 14px;
      }
      .total {
        display: flex;
        justify-content: space-between;
        border-top: 1px solid var(--line);
        padding-top: 10px;
        font-size: 16px;
      }
      .wide {
        width: 100%;
      }
      .small {
        font-size: 13px;
      }
      @media (max-width: 900px) {
        .layout {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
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
