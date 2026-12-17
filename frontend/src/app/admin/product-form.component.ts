import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Product, Subcategory } from '../core/models';
import { PriceLabels, PriceLabelsService, priceChangeOf } from '../core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-admin-product-form',
  template: `
    <h1 class="page-title">{{ isEdit ? 'تعديل منتج' : 'منتج جديد' }}</h1>

    <form class="card form" (ngSubmit)="save()">
      <div class="alert alert-error" *ngIf="error">{{ error }}</div>
      <div class="alert alert-ok" *ngIf="saved">اتحفظ.</div>

      <div class="grid grid-2">
        <div>
          <div class="field">
            <label>اسم المنتج</label>
            <input class="input" name="name" [(ngModel)]="model.name" />
          </div>
          <div class="field">
            <label>الرابط (slug)</label>
            <input class="input" name="slug" [(ngModel)]="model.slug" placeholder="بيتولد من الاسم لو سيبته فاضي" />
          </div>
          <div class="field">
            <label>الوصف</label>
            <textarea class="textarea" name="description" [(ngModel)]="model.description"></textarea>
          </div>
          <div class="field">
            <label>القسم الفرعي</label>
            <select class="select" name="subcategorySlug" [(ngModel)]="model.subcategorySlug">
              <option *ngFor="let s of subcategories" [value]="s.slug">
                {{ catName(s) }} · {{ s.name }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <div class="grid grid-2">
            <div class="field">
              <label>السعر</label>
              <input class="input" type="number" name="price" [(ngModel)]="model.price" />
            </div>
            <div class="field">
              <label>المخزون</label>
              <input class="input" type="number" name="stock" [(ngModel)]="model.stock" />
            </div>
          </div>
          <div class="price-state" *ngIf="isEdit">
            <span class="tiny" [class.muted]="!hasPriceChange">{{ priceChangeLabel || 'مفيش تغيير سعر مسجل' }}</span>
            <button
              class="btn btn-sm btn-outline"
              type="button"
              *ngIf="hasPriceChange"
              (click)="clearPriceChange()"
            >
              امسح علامة تغيير السعر
            </button>
          </div>
          <div class="field">
            <label>الموسم</label>
            <select class="select" name="season" [(ngModel)]="model.season">
              <option value="all">كل المواسم</option>
              <option value="winter">شتاء</option>
              <option value="summer">صيف</option>
            </select>
          </div>
          <div class="field">
            <label>صور المنتج</label>
            <p class="tiny muted">أول صورة هي الرئيسية، وهي اللي بتظهر في الكروت والقوائم.</p>
            <div class="gallery-edit" *ngIf="model.images.length">
              <div class="g-item" *ngFor="let img of model.images; let i = index">
                <img [src]="img" alt="صورة المنتج" />
                <span class="g-main" *ngIf="i === 0">الرئيسية</span>
                <button class="btn btn-sm btn-danger" type="button" (click)="removeImage(i)">حذف</button>
              </div>
            </div>
            <div class="alert alert-error" *ngIf="!model.images.length">لازم صورة واحدة على الأقل.</div>
            <div class="upload">
              <input type="file" (change)="uploadMany($event)" accept="image/*" multiple />
              <span class="muted tiny" *ngIf="uploading">بيتم الرفع...</span>
            </div>
            <div class="add-url">
              <input class="input" name="newImage" [(ngModel)]="newImageUrl" placeholder="أو الصق رابط صورة" />
              <button class="btn btn-sm btn-outline" type="button" (click)="addImageUrl()">أضف</button>
            </div>
          </div>
          <label class="check"><input type="checkbox" name="isAvailable" [(ngModel)]="model.isAvailable" /> متاح للبيع</label>
          <label class="check"><input type="checkbox" name="isNewArrival" [(ngModel)]="model.isNewArrival" /> وصل حديثاً</label>
          <label class="check"><input type="checkbox" name="isBestSeller" [(ngModel)]="model.isBestSeller" /> الأكثر مبيعاً</label>
        </div>
      </div>

      <div class="actions">
        <button class="btn" type="submit" [disabled]="saving">{{ saving ? '...' : 'حفظ' }}</button>
        <a routerLink="/admin/products" class="btn btn-outline">رجوع</a>
      </div>
    </form>
  `,
  styles: [
    `
      .form {
        padding: 20px;
      }
      .upload {
        margin-top: 8px;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .gallery-edit {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .g-item {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
        align-items: center;
      }
      .g-item img {
        width: 84px;
        height: 104px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid var(--line);
      }
      .g-main {
        position: absolute;
        top: 4px;
        inset-inline-start: 4px;
        background: var(--brand);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .add-url {
        display: flex;
        gap: 8px;
        margin-top: 8px;
      }
      .price-state {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 4px 0 10px;
        flex-wrap: wrap;
      }
      .check {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        margin-bottom: 8px;
      }
      .actions {
        display: flex;
        gap: 10px;
        margin-top: 16px;
      }
      .tiny {
        font-size: 12px;
      }
    `
  ]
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
