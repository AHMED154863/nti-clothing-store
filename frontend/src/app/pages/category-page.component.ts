import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-category-page',
  template: `
    <div class="container">
      <div class="crumb muted small">
        <a routerLink="/">الرئيسية</a> / {{ category?.name }}
      </div>
      <h1 class="page-title">{{ category?.name }}</h1>

      <div class="subs" *ngIf="subcategories.length">
        <a class="chip" *ngFor="let s of subcategories" [routerLink]="['/shop', s.slug]">{{ s.name }}</a>
      </div>

      <div class="grid grid-4" *ngIf="products.length; else empty">
        <app-product-card *ngFor="let p of products" [product]="p"></app-product-card>
      </div>
      <ng-template #empty>
        <div class="card empty">مفيش منتجات في القسم ده لسه.</div>
      </ng-template>
    </div>
  `,
  styles: [
    `
      .crumb {
        margin-top: 20px;
        font-size: 13px;
      }
      .subs {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 20px;
      }
      .chip {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 6px 16px;
        font-size: 14px;
        font-weight: 600;
      }
      .chip:hover {
        border-color: var(--brand);
        color: var(--brand);
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class CategoryPageComponent implements OnInit {
  category: { name: string; slug: string } | null = null;
  subcategories: Subcategory[] = [];
  products: Product[] = [];

  constructor(private route: ActivatedRoute, private api: ApiService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      this.api
        .get<{ category: any; subcategories: Subcategory[] }>(`/categories/${slug}`)
        .subscribe((res) => {
          this.category = res.category;
          this.subcategories = res.subcategories;
        });
      this.api.get<{ products: Product[] }>('/products', { category: slug, limit: 24 }).subscribe((res) => {
        this.products = res.products;
      });
    });
  }
}
