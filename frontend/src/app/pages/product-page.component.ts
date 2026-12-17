import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Product } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-product-page',
  template: `
    <div class="container" *ngIf="product">
      <div class="crumb muted small">
        <a routerLink="/">الرئيسية</a> /
        <a *ngIf="product.subcategory?.category" [routerLink]="['/category', product.subcategory?.category?.slug]">
          {{ product.subcategory?.category?.name }}
        </a>
        /
        <a *ngIf="product.subcategory" [routerLink]="['/shop', product.subcategory?.slug]">
          {{ product.subcategory?.name }}
        </a>
      </div>

      <div class="detail">
        <div class="gallery">
          <div class="photo">
            <img [src]="activeImage" [alt]="product.name" />
          </div>
          <!-- the gallery: the first image is the one the cards show -->
          <div class="thumbs" *ngIf="gallery.length > 1">
            <button
              type="button"
              class="thumb"
              *ngFor="let img of gallery; let i = index"
              [class.active]="img === activeImage"
              (click)="pickImage(img)"
              [attr.aria-label]="'صورة ' + (i + 1)"
            >
              <img [src]="img" [alt]="product.name + ' ' + (i + 1)" />
            </button>
          </div>
        </div>
        <div class="info">
          <h1>{{ product.name }}</h1>
          <div class="price-line">
            <span class="price">{{ product.price }} ج.م</span>
            <span class="price-was muted" *ngIf="change">{{ change.from }} ج.م</span>
          </div>
          <!-- price change flag: red when the price went up, green when it went down -->
          <div
            class="price-change"
            *ngIf="change"
            [class.up]="change.direction === 'up'"
            [class.down]="change.direction === 'down'"
          >
            {{ change.direction === 'up' ? '▲' : '▼' }} {{ changeLabel }}
          </div>

          <!-- Stock display rules: 0 = red out of stock, 1-3 = remaining count,
               more than 3 = nothing shown -->
          <div class="stock">
            <span class="badge badge-red" *ngIf="product.stock === 0">نفدت الكمية</span>
            <span class="badge badge-warn" *ngIf="product.stock > 0 && product.stock <= 3">
              فاضل {{ product.stock }} بس
            </span>
            <span class="badge badge-green" *ngIf="product.stock > 3">متاح</span>
          </div>

          <p class="desc">{{ product.description }}</p>

          <div class="buy" *ngIf="!isAdmin">
            <div class="qty">
              <button class="btn btn-sm btn-outline" type="button" (click)="dec()">−</button>
              <span class="qty-value">{{ quantity }}</span>
              <button class="btn btn-sm btn-outline" type="button" (click)="inc()">+</button>
            </div>
            <button class="btn" type="button" (click)="add()" [disabled]="product.stock === 0">
              أضف للسلة
            </button>
          </div>

          <div class="alert alert-ok" *ngIf="added">اتضاف للسلة. تقدر تكمل التسوق أو تروح للسلة.</div>

          <div class="alert alert-warn" *ngIf="isAdmin">
            انت داخل بحساب أدمن، فالشراء مقفول على حسابك. تقدر تدير المتجر من
            <a routerLink="/admin">لوحة التحكم</a>.
          </div>

          <ul class="facts">
            <li *ngFor="let note of notes">{{ note }}</li>
          </ul>
        </div>
      </div>

      <section class="section" *ngIf="related.length">
        <h2>منتجات مشابهة</h2>
        <div class="grid grid-4">
          <app-product-card *ngFor="let p of related" [product]="p"></app-product-card>
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .crumb {
        margin: 20px 0 18px;
        font-size: 13px;
      }
      .detail {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 32px;
        align-items: start;
      }
      .gallery {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .photo img {
        width: 100%;
        aspect-ratio: 4 / 5;
        object-fit: cover;
        border-radius: var(--radius);
        border: 1px solid var(--line);
      }
      .thumbs {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      .thumb {
        width: 78px;
        height: 96px;
        padding: 0;
        border: 2px solid var(--line);
        border-radius: 10px;
        overflow: hidden;
        background: #fff;
        cursor: pointer;
      }
      .thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .thumb.active {
        border-color: var(--brand);
      }
      h1 {
        font-size: 28px;
        font-weight: 800;
      }
      .price-line {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin-bottom: 6px;
      }
      .price {
        font-size: 24px;
        font-weight: 800;
        color: var(--brand);
      }
      .price-was {
        font-size: 15px;
        text-decoration: line-through;
      }
      .price-change {
        display: inline-block;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 700;
        margin-bottom: 12px;
      }
      .price-change.up {
        background: #fdecea;
        color: var(--danger);
      }
      .price-change.down {
        background: #e7f5ec;
        color: var(--ok);
      }
      .stock {
        margin-bottom: 16px;
      }
      .desc {
        color: #444;
        font-size: 15px;
      }
      .buy {
        display: flex;
        align-items: center;
        gap: 14px;
        margin: 22px 0 14px;
      }
      .qty {
        display: flex;
        align-items: center;
        gap: 10px;
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 4px 8px;
        background: #fff;
      }
      .qty-value {
        min-width: 26px;
        text-align: center;
        font-weight: 700;
      }
      .facts {
        margin: 18px 0 0;
        padding-inline-start: 18px;
        color: var(--muted);
        font-size: 14px;
        display: grid;
        gap: 6px;
      }
      .section {
        margin-top: 44px;
      }
      .section h2 {
        font-size: 20px;
        margin-bottom: 16px;
      }
      .small {
        font-size: 13px;
      }
      @media (max-width: 900px) {
        .detail {
          grid-template-columns: 1fr;
        }
        .thumb {
          width: 64px;
          height: 80px;
        }
      }
    `
  ]
})
export class ProductPageComponent implements OnInit {
  product: Product | null = null;
  related: Product[] = [];
  activeImage = '';
  quantity = 1;
  added = false;
  notes: string[] = [];
  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private cart: CartService,
    private auth: AuthService,
    private priceLabels: PriceLabelsService,
    private router: Router
  ) {}

  get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  get gallery(): string[] {
    const product = this.product as any;
    if (!product) return [];
    const images: string[] = product.images && product.images.length ? product.images : [];
    if (images.length) return images;
    return product.img ? [product.img] : [];
  }

  pickImage(img: string): void {
    this.activeImage = img;
  }

  get change(): { direction: 'up' | 'down'; from: number; to: number } | null {
    return this.product ? priceChangeOf(this.product) : null;
  }

  get changeLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
    // the delivery and exchange notes are content, so they come from PageContent
    this.api.get<{ page: { content: string } }>('/pages/product-notes').subscribe({
      next: (res) => (this.notes = res.page.content.split('\n').filter((line) => line.trim())),
      error: () => (this.notes = [])
    });
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      this.added = false;
      this.quantity = 1;
      this.api.get<{ product: Product; related: Product[] }>(`/products/${slug}`).subscribe({
        next: (res) => {
          this.product = res.product;
          this.related = res.related;
          // the gallery starts on the first image, which is the card image
          this.activeImage = this.gallery[0] || '';
        },
        error: () => this.router.navigate(['/'])
      });
    });
  }

  inc(): void {
    if (this.product && this.quantity < Math.max(this.product.stock, 1)) this.quantity++;
  }

  dec(): void {
    if (this.quantity > 1) this.quantity--;
  }

  add(): void {
    if (!this.product || this.isAdmin) return;
    this.cart.add(this.product, this.quantity);
    this.added = true;
  }
}
