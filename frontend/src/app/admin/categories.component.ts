import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Category, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-categories',
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss']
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
