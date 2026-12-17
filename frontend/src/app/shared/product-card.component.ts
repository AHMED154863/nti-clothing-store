import { Component, Input, OnInit } from '@angular/core';
import { Product } from '../core/models';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-product-card',
  template: `
    <article class="product">
      <a [routerLink]="['/product', product.slug]" class="thumb">
        <img [src]="product.img" [alt]="product.name" loading="lazy" />
        <span class="flag" *ngIf="product.isNewArrival">جديد</span>
      </a>
      <div class="body">
        <a [routerLink]="['/product', product.slug]" class="name">{{ product.name }}</a>
        <div class="sub muted" *ngIf="product.subcategory">
          {{ product.subcategory.category?.name }} · {{ product.subcategory?.name }}
        </div>
        <div class="row">
          <span class="price">{{ product.price }} ج.م</span>
          <span class="flags">
            <!-- price change flag: red when the price went up, green when it went
                 down, and the wording itself comes from the database -->
            <span
              class="badge"
              *ngIf="change"
              [class.badge-red]="change.direction === 'up'"
              [class.badge-green]="change.direction === 'down'"
              [title]="changeFullLabel"
            >
              {{ change.direction === 'up' ? '▲' : '▼' }} {{ changeShortLabel }}
            </span>
            <!-- Stock display: above 3 shows nothing, 1 to 3 shows the remaining count,
                 0 shows the red out-of-stock label -->
            <span class="badge badge-warn" *ngIf="product.stock > 0 && product.stock <= 3">
              فاضل {{ product.stock }} بس
            </span>
            <span class="badge badge-red" *ngIf="product.stock === 0">نفدت الكمية</span>
          </span>
        </div>
        <button
          *ngIf="!isAdmin"
          class="btn btn-sm add"
          type="button"
          (click)="add()"
          [disabled]="product.stock === 0"
        >
          {{ product.stock === 0 ? 'غير متاح' : 'أضف للسلة' }}
        </button>
        <span class="admin-note muted" *ngIf="isAdmin">حساب الأدمن مش بيشتري</span>
      </div>
    </article>
  `,
  styles: [
    `
      .product {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: var(--radius);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        transition: box-shadow 0.15s ease, transform 0.15s ease;
      }
      .product:hover {
        box-shadow: var(--shadow);
        transform: translateY(-2px);
      }
      .thumb {
        display: block;
        position: relative;
        aspect-ratio: 4 / 5;
        background: #f2efea;
        overflow: hidden;
      }
      .thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .flag {
        position: absolute;
        top: 10px;
        inset-inline-start: 10px;
        background: var(--brand);
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
      }
      .body {
        padding: 12px 14px 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .name {
        font-weight: 700;
        font-size: 15px;
      }
      .name:hover {
        color: var(--brand);
      }
      .sub {
        font-size: 12px;
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 2px;
        flex-wrap: wrap;
      }
      .flags {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .price {
        font-weight: 800;
        color: var(--ink);
      }
      .add {
        margin-top: 6px;
        width: 100%;
      }
      .admin-note {
        margin-top: 6px;
        font-size: 12px;
      }
    `
  ]
})
export class ProductCardComponent implements OnInit {
  @Input() product!: Product;

  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

  constructor(
    private cart: CartService,
    private auth: AuthService,
    private priceLabels: PriceLabelsService
  ) {}

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  get change(): { direction: 'up' | 'down'; from: number; to: number } | null {
    return priceChangeOf(this.product);
  }

  get changeShortLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.upShort : this.labels.downShort,
      change.from,
      change.to
    );
  }

  get changeFullLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  add(): void {
    this.cart.add(this.product, 1);
  }
}
