import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-category-page',
  templateUrl: './category-page.component.html',
  styleUrls: ['./category-page.component.scss']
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
