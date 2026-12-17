import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Category, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-categories',
  template: `
    <h1 class="page-title">الأقسام</h1>

    <div class="grid grid-2">
      <div class="card box">
        <h3>الأقسام الرئيسية</h3>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>
        <div class="row" *ngFor="let c of categories">
          <div>
            <div class="name">{{ c.name }}</div>
            <div class="muted tiny">/{{ c.slug }}</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-sm btn-outline" (click)="toggle(c)">
              {{ c.isVisible ? 'مخفي' : 'إظهار' }}
            </button>
            <button class="btn btn-sm btn-danger" (click)="removeCategory(c)">حذف</button>
          </div>
        </div>
        <form class="add" (ngSubmit)="addCategory()">
          <input class="input" name="newCategory" [(ngModel)]="newCategory" placeholder="اسم قسم جديد" />
          <button class="btn btn-sm" type="submit">إضافة</button>
        </form>
      </div>

      <div class="card box">
        <h3>الأقسام الفرعية</h3>
        <div class="row" *ngFor="let s of subcategories">
          <div>
            <div class="name">{{ s.name }}</div>
            <div class="muted tiny">{{ catName(s) }} · /{{ s.slug }}</div>
          </div>
          <button class="btn btn-sm btn-danger" (click)="removeSub(s)">حذف</button>
        </div>
        <form class="add column" (ngSubmit)="addSub()">
          <input class="input" name="newSub" [(ngModel)]="newSub" placeholder="اسم قسم فرعي" />
          <select class="select" name="parentSlug" [(ngModel)]="parentSlug">
            <option *ngFor="let c of categories" [value]="c.slug">{{ c.name }}</option>
          </select>
          <button class="btn btn-sm" type="submit">إضافة</button>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .box {
        padding: 18px;
      }
      h3 {
        font-size: 16px;
        margin-bottom: 12px;
      }
      .row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid var(--line);
        padding: 10px 0;
      }
      .row-actions {
        display: flex;
        gap: 6px;
      }
      .name {
        font-weight: 700;
        font-size: 14px;
      }
      .tiny {
        font-size: 12px;
      }
      .add {
        display: flex;
        gap: 8px;
        margin-top: 14px;
      }
      .add.column {
        flex-direction: column;
      }
    `
  ]
})
export class AdminCategoriesComponent implements OnInit {
  categories: Category[] = [];
  subcategories: Subcategory[] = [];
  newCategory = '';
  newSub = '';
  parentSlug = '';
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<{ categories: Category[] }>('/admin/categories').subscribe((res) => {
      this.categories = res.categories;
      if (!this.parentSlug && this.categories.length) this.parentSlug = this.categories[0].slug;
    });
    this.api
      .get<{ subcategories: Subcategory[] }>('/admin/subcategories')
      .subscribe((res) => (this.subcategories = res.subcategories));
  }

  catName(s: Subcategory): string {
    return typeof s.category === 'object' && s.category ? s.category.name : '';
  }

  addCategory(): void {
    this.error = '';
    if (!this.newCategory.trim()) return;
    this.api.post('/admin/categories', { name: this.newCategory }).subscribe({
      next: () => {
        this.newCategory = '';
        this.load();
      },
      error: (err) => (this.error = err?.error?.message || 'مش قادر أضيف')
    });
  }

  toggle(category: Category): void {
    this.api
      .put(`/admin/categories/${category.slug}`, { isVisible: !category.isVisible })
      .subscribe(() => this.load());
  }

  removeCategory(category: Category): void {
    if (!confirm(`تحذف قسم «${category.name}»؟ القسم الفرعي والمنتجات بتاعته هيتحذفوا حذف ناعم.`)) return;
    this.api.delete(`/admin/categories/${category.slug}`).subscribe(() => this.load());
  }

  addSub(): void {
    this.error = '';
    if (!this.newSub.trim()) return;
    this.api
      .post('/admin/subcategories', { name: this.newSub, categorySlug: this.parentSlug })
      .subscribe({
        next: () => {
          this.newSub = '';
          this.load();
        },
        error: (err) => (this.error = err?.error?.message || 'مش قادر أضيف')
      });
  }

  removeSub(sub: Subcategory): void {
    if (!confirm(`تحذف «${sub.name}»؟ المنتجات بتاعته هتتحذف حذف ناعم.`)) return;
    this.api.delete(`/admin/subcategories/${sub.slug}`).subscribe(() => this.load());
  }
}
