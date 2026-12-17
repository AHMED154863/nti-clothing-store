import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Product } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-admin-products',
  template: `
    <div class="head">
      <h1 class="page-title">المنتجات</h1>
      <a routerLink="/admin/products/new" class="btn">منتج جديد</a>
    </div>

    <div class="card toolbar">
      <input class="input" [(ngModel)]="search" (keyup.enter)="load()" placeholder="ابحث باسم المنتج" />
      <button class="btn btn-outline" (click)="load()">بحث</button>
    </div>

    <div class="card table-card">
      <table class="table">
        <thead>
          <tr>
            <th></th>
            <th>المنتج</th>
            <th>القسم</th>
            <th>السعر</th>
            <th>المخزون</th>
            <th>مميز</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let p of products">
            <td><img [src]="p.img" class="thumb" [alt]="p.name" /></td>
            <td data-label="المنتج">
              <div class="name">{{ p.name }}</div>
              <div class="muted tiny">/{{ p.slug }}</div>
            </td>
            <td class="tiny" data-label="القسم">
              {{ p.subcategory?.category?.name }} · {{ p.subcategory?.name }}
            </td>
            <td data-label="السعر">
              <div class="price-cell">
                <span class="price">{{ p.price }} ج.م</span>
                <span class="was" *ngIf="changeOf(p)">{{ changeOf(p)?.from }} ج.م</span>
              </div>
              <!-- the same price-change flag the customer sees: red when the price
                   went up, green when it went down, wording from the database -->
              <span
                class="badge change"
                *ngIf="changeOf(p) as change"
                [class.badge-red]="change.direction === 'up'"
                [class.badge-green]="change.direction === 'down'"
                [title]="changeLabel(p)"
              >
                {{ change.direction === 'up' ? '▲' : '▼' }} {{ changeShortLabel(p) }}
              </span>
            </td>
            <td data-label="المخزون">
              <span class="badge badge-red" *ngIf="p.stock === 0">نفدت</span>
              <span class="badge badge-warn" *ngIf="p.stock > 0 && p.stock <= 3">{{ p.stock }}</span>
              <span *ngIf="p.stock > 3">{{ p.stock }}</span>
            </td>
            <td class="tiny" data-label="مميز">
              <span class="badge badge-gray" *ngIf="p.isNewArrival">جديد</span>
              <span class="badge badge-gray" *ngIf="p.isBestSeller">الأكثر مبيعاً</span>
            </td>
            <td class="actions" data-label="">
              <a class="btn btn-sm btn-outline" [routerLink]="['/admin/products', p.slug, 'edit']">تعديل</a>
              <button class="btn btn-sm btn-danger" (click)="remove(p)">حذف</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="empty" *ngIf="!products.length">مفيش منتجات.</div>
    </div>
  `,
  styles: [
    `
      .head {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .toolbar {
        display: flex;
        gap: 10px;
        padding: 12px;
        margin-bottom: 14px;
      }
      .table-card {
        overflow: hidden;
      }
      .thumb {
        width: 46px;
        height: 56px;
        object-fit: cover;
        border-radius: 6px;
      }
      .name {
        font-weight: 700;
        font-size: 14px;
      }
      .tiny {
        font-size: 12px;
      }
      .actions {
        display: flex;
        gap: 6px;
        justify-content: flex-end;
      }
      .price-cell {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .price {
        font-weight: 700;
      }
      .was {
        font-size: 12px;
        color: var(--muted);
        text-decoration: line-through;
      }
      .change {
        margin-top: 6px;
      }
    `
  ]
})
export class AdminProductsComponent implements OnInit {
  products: Product[] = [];
  search = '';
  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

  constructor(private api: ApiService, private priceLabels: PriceLabelsService) {}

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
    this.load();
  }

  changeOf(product: Product): { direction: 'up' | 'down'; from: number; to: number } | null {
    return priceChangeOf(product);
  }

  // the short label keeps the row narrow; the full sentence is the tooltip
  changeShortLabel(product: Product): string {
    const change = priceChangeOf(product);
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.upShort : this.labels.downShort,
      change.from,
      change.to
    );
  }

  changeLabel(product: Product): string {
    const change = priceChangeOf(product);
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  load(): void {
    this.api
      .get<{ products: Product[] }>('/admin/products', { search: this.search })
      .subscribe((res) => (this.products = res.products));
  }

  remove(product: Product): void {
    if (!confirm(`تحذف «${product.name}»؟ الحذف بيتم بشكل ناعم (isDeleted) والبيانات بتفضل في الداتابيز.`)) return;
    this.api.delete(`/admin/products/${product.slug}`).subscribe(() => this.load());
  }
}
