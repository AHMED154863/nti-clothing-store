import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-subcategory-page',
  templateUrl: './subcategory-page.component.html',
  styleUrls: ['./subcategory-page.component.scss']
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
