import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Category, Product } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-search-page',
  templateUrl: './search-page.component.html',
  styleUrls: ['./search-page.component.scss']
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
