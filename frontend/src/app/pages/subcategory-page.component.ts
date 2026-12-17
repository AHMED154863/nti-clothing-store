import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-subcategory-page',
  template: `
    <div class="container">
      <div class="crumb muted small">
        <a routerLink="/">الرئيسية</a> /
        <a *ngIf="category" [routerLink]="['/category', category.slug]">{{ category.name }}</a>
        / {{ subcategory?.name }}
      </div>
      <h1 class="page-title">{{ subcategory?.name }}</h1>
      <p class="muted">{{ total }} منتج</p>

      <div class="toolbar card">
        <label class="muted small">ترتيب حسب</label>
        <select class="select" [(ngModel)]="sort" (change)="load()">
          <option value="newest">الأحدث</option>
          <option value="price-asc">السعر: من الأقل</option>
          <option value="price-desc">السعر: من الأعلى</option>
          <option value="name">الاسم</option>
        </select>
      </div>

      <div class="grid grid-4" *ngIf="products.length; else empty">
        <app-product-card *ngFor="let p of products" [product]="p"></app-product-card>
      </div>
      <ng-template #empty>
        <div class="card empty">مفيش منتجات هنا حالياً.</div>
      </ng-template>

      <div class="pager" *ngIf="pages > 1">
        <button class="btn btn-sm btn-outline" [disabled]="page === 1" (click)="go(page - 1)">السابق</button>
        <span class="muted small">صفحة {{ page }} من {{ pages }}</span>
        <button class="btn btn-sm btn-outline" [disabled]="page === pages" (click)="go(page + 1)">التالي</button>
      </div>
    </div>
  `,
  styles: [
    `
      .crumb {
        margin-top: 20px;
        font-size: 13px;
      }
      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        margin-bottom: 18px;
      }
      .toolbar .select {
        max-width: 200px;
        padding: 8px 12px;
        font-size: 14px;
      }
      .small {
        font-size: 13px;
      }
      .pager {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        margin: 26px 0;
      }
    `
  ]
})
export class SubcategoryPageComponent implements OnInit {
  subcategory: Subcategory | null = null;
  category: { name: string; slug: string } | null = null;
  products: Product[] = [];
  sort = 'newest';
  page = 1;
  pages = 0;
  total = 0;
  private slug = '';

  constructor(private route: ActivatedRoute, private api: ApiService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.slug = params.get('slug') || '';
      this.page = 1;
      this.api.get<{ subcategory: any }>(`/subcategories/${this.slug}`).subscribe((res) => {
        this.subcategory = res.subcategory;
        this.category = res.subcategory.category;
      });
      this.load();
    });
  }

  load(): void {
    this.api
      .get<{ products: Product[]; total: number; pages: number; page: number }>('/products', {
        subcategory: this.slug,
        sort: this.sort,
        page: this.page,
        limit: 8
      })
      .subscribe((res) => {
        this.products = res.products;
        this.total = res.total;
        this.pages = res.pages;
        this.page = res.page;
      });
  }

  go(page: number): void {
    this.page = page;
    this.load();
  }
}
