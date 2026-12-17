import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';

@Component({
  standalone: false,
  selector: 'app-cart-page',
  template: `
    <div class="container">
      <h1 class="page-title">سلة المشتريات</h1>

      <div class="alert alert-warn" *ngIf="isAdmin">
        انت داخل بحساب أدمن، فالشراء مقفول على حسابك. تقدر تدير المتجر من
        <a routerLink="/admin">لوحة التحكم</a>.
      </div>

      <div class="alert alert-ok" *ngIf="!loggedIn">
        انت مش مسجل دخول، فالسلة محفوظة على المتصفح. لو سجلت دخول هننقلها لحسابك تلقائي،
        وإتمام الطلب محتاج تسجيل دخول.
      </div>

      <ng-container *ngIf="isAdmin">
        <div class="card empty">حساب الأدمن ملهوش سلة، الشراء للعملاء بس.</div>
      </ng-container>

      <ng-container *ngIf="!isAdmin && items.length; else empty">
        <div class="layout">
          <div class="card list">
            <div class="row head">
              <span>المنتج</span>
              <span>السعر</span>
              <span>الكمية</span>
              <span>الإجمالي</span>
              <span></span>
            </div>
            <div class="row item" *ngFor="let item of items">
              <div class="product">
                <img [src]="item.img" [alt]="item.name" />
                <div>
                  <a [routerLink]="['/product', item.slug]" class="name">{{ item.name }}</a>
                  <!-- price change flag: red when the price went up, green when it went down -->
                  <div class="flags">
                    <span class="badge badge-red" *ngIf="item.isPriceChanged && item.isMoreExpensive">
                      السعر زاد من {{ item.savedPrice }} لـ {{ item.currentPrice }} ج.م
                    </span>
                    <span class="badge badge-green" *ngIf="item.isPriceChanged && !item.isMoreExpensive">
                      السعر قل من {{ item.savedPrice }} لـ {{ item.currentPrice }} ج.م
                    </span>
                    <span class="badge badge-warn" *ngIf="item.stock > 0 && item.stock <= 3">
                      فاضل {{ item.stock }} بس
                    </span>
                    <span class="badge badge-red" *ngIf="item.stock === 0">نفدت الكمية</span>
                  </div>
                </div>
              </div>
              <div class="prices">
                <span class="current">{{ item.currentPrice }} ج.م</span>
                <span class="saved muted" *ngIf="item.isPriceChanged">اتضاف بـ {{ item.savedPrice }} ج.م</span>
              </div>
              <div class="qty">
                <button class="btn btn-sm btn-outline" (click)="change(item, item.quantity - 1)">−</button>
                <span>{{ item.quantity }}</span>
                <button class="btn btn-sm btn-outline" (click)="change(item, item.quantity + 1)">+</button>
              </div>
              <div class="line">{{ item.currentPrice * item.quantity }} ج.م</div>
              <button class="btn btn-sm btn-outline" (click)="remove(item)">احذف</button>
            </div>
          </div>

          <aside class="card summary">
            <h3>ملخص الطلب</h3>
            <div class="line-row">
              <span class="muted">عدد القطع</span>
              <span>{{ count }}</span>
            </div>
            <div class="line-row">
              <span class="muted">الإجمالي</span>
              <strong>{{ total }} ج.م</strong>
            </div>
            <p class="muted small">
              السعر اللي بتحاسبه هو السعر الحالي وقت الطلب.
            </p>
            <button class="btn wide" (click)="checkout()">إتمام الطلب</button>
            <a routerLink="/search" class="btn btn-outline wide">كمل تسوق</a>
          </aside>
        </div>
      </ng-container>

      <ng-template #empty>
        <div class="card empty" *ngIf="!isAdmin">
          السلة فاضية.
          <div style="margin-top:14px"><a routerLink="/search" class="btn">اتفرج على المنتجات</a></div>
        </div>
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
      .list {
        overflow: hidden;
      }
      .row {
        display: grid;
        grid-template-columns: 2.2fr 1fr 1fr 0.9fr auto;
        gap: 10px;
        align-items: center;
        padding: 14px 16px;
        border-bottom: 1px solid var(--line);
      }
      .row:last-child {
        border-bottom: none;
      }
      .head {
        background: #f6f3ef;
        font-size: 13px;
        font-weight: 700;
        color: var(--muted);
      }
      .product {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .product img {
        width: 64px;
        height: 78px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid var(--line);
      }
      .name {
        font-weight: 700;
        font-size: 15px;
      }
      .flags {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 6px;
      }
      .prices {
        display: flex;
        flex-direction: column;
      }
      .current {
        font-weight: 700;
      }
      .saved {
        font-size: 12px;
        text-decoration: line-through;
      }
      .qty {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .line {
        font-weight: 700;
      }
      .summary {
        padding: 18px;
        display: grid;
        gap: 10px;
      }
      .summary h3 {
        font-size: 17px;
      }
      .line-row {
        display: flex;
        justify-content: space-between;
        font-size: 15px;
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
        .row {
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .head {
          display: none;
        }
      }
      @media (max-width: 560px) {
        .row {
          padding: 12px;
        }
        .product {
          grid-column: 1 / -1;
        }
        .product img {
          width: 56px;
          height: 68px;
        }
        .line {
          text-align: end;
        }
        .row > button {
          justify-self: end;
        }
      }
    `
  ]
})
export class CartPageComponent implements OnInit {
  constructor(private cart: CartService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.cart.refresh();
  }

  get items() {
    return this.cart.items;
  }

  get total() {
    return this.cart.total;
  }

  get count() {
    return this.cart.count;
  }

  get loggedIn() {
    return this.auth.isLoggedIn;
  }

  get isAdmin() {
    return this.auth.isAdmin;
  }

  change(item: any, quantity: number): void {
    this.cart.updateQuantity(item, quantity);
  }

  remove(item: any): void {
    this.cart.remove(item);
  }

  checkout(): void {
    // a guest can fill a cart, but the order needs an account: go to the login
    // page and come back to the cart, where the guest cart is already merged
    if (!this.auth.isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }
    this.router.navigate(['/checkout']);
  }
}
