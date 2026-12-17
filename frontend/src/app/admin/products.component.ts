import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Product } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-admin-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.scss']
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
