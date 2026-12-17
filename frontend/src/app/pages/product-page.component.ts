import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Product } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-product-page',
  templateUrl: './product-page.component.html',
  styleUrls: ['./product-page.component.scss']
})
export class ProductPageComponent implements OnInit {
  product: Product | null = null;
  related: Product[] = [];
  activeImage = '';
  quantity = 1;
  added = false;
  notes: string[] = [];
  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private cart: CartService,
    private auth: AuthService,
    private priceLabels: PriceLabelsService,
    private router: Router
  ) {}

  get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  get gallery(): string[] {
    const product = this.product as any;
    if (!product) return [];
    const images: string[] = product.images && product.images.length ? product.images : [];
    if (images.length) return images;
    return product.img ? [product.img] : [];
  }

  pickImage(img: string): void {
    this.activeImage = img;
  }

  get change(): { direction: 'up' | 'down'; from: number; to: number } | null {
    return this.product ? priceChangeOf(this.product) : null;
  }

  get changeLabel(): string {
    const change = this.change;
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
    // the delivery and exchange notes are content, so they come from PageContent
    this.api.get<{ page: { content: string } }>('/pages/product-notes').subscribe({
      next: (res) => (this.notes = res.page.content.split('\n').filter((line) => line.trim())),
      error: () => (this.notes = [])
    });
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      this.added = false;
      this.quantity = 1;
      this.api.get<{ product: Product; related: Product[] }>(`/products/${slug}`).subscribe({
        next: (res) => {
          this.product = res.product;
          this.related = res.related;
          // the gallery starts on the first image, which is the card image
          this.activeImage = this.gallery[0] || '';
        },
        error: () => this.router.navigate(['/'])
      });
    });
  }

  inc(): void {
    if (this.product && this.quantity < Math.max(this.product.stock, 1)) this.quantity++;
  }

  dec(): void {
    if (this.quantity > 1) this.quantity--;
  }

  add(): void {
    if (!this.product || this.isAdmin) return;
    this.cart.add(this.product, this.quantity);
    this.added = true;
  }
}
