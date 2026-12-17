import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-admin-product-form',
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class AdminProductFormComponent implements OnInit {
  model: any = {
    name: '',
    slug: '',
    description: '',
    img: '',
    images: [],
    price: 0,
    stock: 0,
    season: 'all',
    isAvailable: true,
    isNewArrival: false,
    isBestSeller: false,
    subcategorySlug: ''
  };
  subcategories: Subcategory[] = [];
  isEdit = false;
  saving = false;
  uploading = false;
  newImageUrl = '';
  saved = false;
  error = '';
  currentProduct: any = null;
  labels: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };
  private currentSlug = '';

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private priceLabels: PriceLabelsService
  ) {}

  get hasPriceChange(): boolean {
    return !!priceChangeOf(this.currentProduct || { price: 0 });
  }

  get priceChangeLabel(): string {
    const change = priceChangeOf(this.currentProduct || { price: 0 });
    if (!change) return '';
    return this.priceLabels.format(
      change.direction === 'up' ? this.labels.up : this.labels.down,
      change.from,
      change.to
    );
  }

  clearPriceChange(): void {
    this.api.put(`/admin/products/${this.currentSlug}`, { clearPriceChange: true }).subscribe({
      next: () => {
        if (this.currentProduct) {
          this.currentProduct.previousPrice = null;
          this.currentProduct.priceChangedAt = null;
        }
        this.saved = true;
      },
      error: () => (this.error = 'مش قادر أمسح العلامة')
    });
  }

  ngOnInit(): void {
    this.priceLabels.load();
    this.priceLabels.labels$.subscribe((labels) => (this.labels = labels));
    this.api.get<{ subcategories: Subcategory[] }>('/admin/subcategories').subscribe((res) => {
      this.subcategories = res.subcategories;
      const slug = this.route.snapshot.paramMap.get('slug');
      if (slug) {
        this.isEdit = true;
        this.currentSlug = slug;
        this.api.get<{ product: Product }>(`/products/${slug}`).subscribe((r) => {
          const p: any = r.product;
          this.currentProduct = p;
          const images: string[] = p.images && p.images.length ? [...p.images] : p.img ? [p.img] : [];
          this.model = {
            name: p.name,
            slug: p.slug,
            description: p.description,
            img: p.img,
            images,
            price: p.price,
            stock: p.stock,
            season: p.season,
            isAvailable: p.isAvailable,
            isNewArrival: p.isNewArrival,
            isBestSeller: p.isBestSeller,
            subcategorySlug: p.subcategory?.slug || ''
          };
        });
      } else if (this.subcategories.length) {
        this.model.subcategorySlug = this.subcategories[0].slug;
      }
    });
  }

  catName(s: Subcategory): string {
    return typeof s.category === 'object' && s.category ? s.category.name : '';
  }

  // uploads every chosen file one after another and appends it to the gallery
  uploadMany(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    if (!files.length) return;
    this.uploading = true;
    this.error = '';
    const next = (index: number) => {
      if (index >= files.length) {
        this.uploading = false;
        input.value = '';
        return;
      }
      this.shrink(files[index]).then((file) => {
      this.api.upload(file).subscribe({
        next: (res) => {
          this.model.images.push(res.img);
          next(index + 1);
        },
        error: () => {
          this.uploading = false;
          input.value = '';
          this.error = 'مش قادر أرفع الصورة';
        }
      });
      });
    };
    next(0);
  }

  // Photos straight from a phone are several megabytes, and the image is stored
  // inside the product document, so it is resized in the browser first.
  private shrink(file: File): Promise<File> {
    return new Promise((resolve) => {
      if (!/^image\//.test(file.type) || file.size < 300 * 1024) return resolve(file);
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const maxSide = 1100;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(file);
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }

  removeImage(index: number): void {
    if (this.model.images.length <= 1) {
      this.error = 'المنتج لازم يكون فيه صورة واحدة على الأقل';
      return;
    }
    this.model.images.splice(index, 1);
  }

  addImageUrl(): void {
    const url = this.newImageUrl.trim();
    if (!url) return;
    this.model.images.push(url);
    this.newImageUrl = '';
  }

  save(): void {
    this.error = '';
    if (!this.model.images.length) {
      this.error = 'المنتج لازم يكون فيه صورة واحدة على الأقل';
      return;
    }
    this.saving = true;
    const request = this.isEdit
      ? this.api.put(`/admin/products/${this.currentSlug}`, this.model)
      : this.api.post(`/admin/products`, this.model);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.saved = true;
        this.router.navigate(['/admin/products']);
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.error?.message || 'مش قادر أحفظ';
      }
    });
  }
}
