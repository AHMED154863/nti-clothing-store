import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Category, Product } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-search-page',
  template: `
    <div class="container">
      <h1 class="page-title">نتائج البحث</h1>

      <form class="searchbar card" (ngSubmit)="search()">
        <input class="input" name="q" [(ngModel)]="query" placeholder="اكتب اسم المنتج أو وصفه..." />
        <button class="btn" type="submit">ابحث</button>
      </form>

      <div class="filters">
        <button class="chip" [class.active]="!categorySlug" (click)="setCategory('')">كل الأقسام</button>
        <button
          class="chip"
          *ngFor="let c of categories"
          [class.active]="categorySlug === c.slug"
          (click)="setCategory(c.slug)"
        >
          {{ c.name }}
        </button>
        <select class="select sort" [(ngModel)]="sort" (change)="load()">
          <option value="newest">الأحدث</option>
          <option value="price-asc">السعر: من الأقل</option>
          <option value="price-desc">السعر: من الأعلى</option>
          <option value="name">الاسم</option>
        </select>
      </div>

      <p class="muted small">{{ total }} نتيجة {{ query ? 'عن "' + query + '"' : '' }}</p>

      <div class="grid grid-4" *ngIf="products.length; else empty">
        <app-product-card *ngFor="let p of products" [product]="p"></app-product-card>
      </div>
      <ng-template #empty>
        <div class="card empty">مفيش نتايج مطابقة. جرّب كلمة تانية.</div>
      </ng-template>
    </div>
  `,
  styles: [
    `
      .searchbar {
        display: flex;
        gap: 10px;
        padding: 14px;
        margin-bottom: 16px;
      }
      .filters {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }
      .chip {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 6px 16px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .chip.active {
        background: var(--brand);
        border-color: var(--brand);
        color: #fff;
      }
      .searchbar .input {
        min-width: 0;
      }
      .sort {
        max-width: 190px;
        margin-inline-start: auto;
        padding: 8px 12px;
        font-size: 14px;
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class SearchPageComponent implements OnInit {
  query = '';
  products: Product[] = [];
  categories: Category[] = [];
  categorySlug = '';
  sort = 'newest';
  total = 0;

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.api.get<{ categories: Category[] }>('/categories').subscribe((res) => {
      this.categories = res.categories;
    });
    this.route.queryParamMap.subscribe((params) => {
      this.query = params.get('q') || '';
      this.categorySlug = params.get('category') || '';
      this.load();
    });
  }

  load(): void {
    this.api
      .get<{ products: Product[]; total: number }>('/products', {
        search: this.query,
        category: this.categorySlug,
        sort: this.sort,
        limit: 24
      })
      .subscribe((res) => {
        this.products = res.products;
        this.total = res.total;
      });
  }

  search(): void {
    this.router.navigate(['/search'], { queryParams: { q: this.query, category: this.categorySlug || null } });
  }

  setCategory(slug: string): void {
    this.categorySlug = slug;
    this.search();
  }
}
