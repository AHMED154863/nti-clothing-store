import { Component, Input, OnInit } from '@angular/core';
import { Product } from '../core/models';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss']
})
export class ProductCardComponent implements OnInit {
  @Input() product!: Product;

  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

  constructor(
    private cart: CartService,
    private auth: AuthService,
    private priceLabels: PriceLabelsService
  ) {}

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  get change(): { direction: 'up' | 'down'; from: number; to: number } | null {
    return priceChangeOf(this.product);
  }

  get changeShortLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.upShort : this.labels.downShort,
      change.from,
      change.to
    );
  }

  get changeFullLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  add(): void {
    this.cart.add(this.product, 1);
  }
}
