import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Category, Faq, Product, SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-home',
  template: `
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-text">
          <span class="eyebrow">تشكيلة {{ seasonLabel }}</span>
          <h1>{{ page?.title }}</h1>
          <p class="lead">{{ page?.content }}</p>
          <div class="hero-actions">
            <a routerLink="/search" class="btn">اتفرج على المنتجات</a>
            <a routerLink="/category/women" class="btn btn-outline">قسم نسائي</a>
          </div>
        </div>
        <div class="hero-art">
          <img src="/uploads/dress.jpg" alt="تشكيلة ملابس" />
        </div>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <h2>الأقسام</h2>
      </div>
      <div class="grid grid-3">
        <a class="cat-card" *ngFor="let c of categories" [routerLink]="['/category', c.slug]">
          <span class="cat-name">{{ c.name }}</span>
          <span class="muted small">{{ c.subcategoriesCount }} قسم فرعي</span>
        </a>
      </div>
    </section>

    <section class="container section" *ngIf="newArrivals.length">
      <div class="section-head">
        <h2>وصل حديثاً</h2>
        <a routerLink="/search" class="muted small">شوف الكل</a>
      </div>
      <div class="grid grid-4">
        <app-product-card *ngFor="let p of newArrivals" [product]="p"></app-product-card>
      </div>
    </section>

    <section class="container section" *ngIf="bestSellers.length">
      <div class="section-head">
        <h2>الأكثر مبيعاً</h2>
        <a routerLink="/search" class="muted small">شوف الكل</a>
      </div>
      <div class="grid grid-4">
        <app-product-card *ngFor="let p of bestSellers" [product]="p"></app-product-card>
      </div>
    </section>

    <section class="container section" *ngIf="faqs.length">
      <div class="section-head">
        <h2>أسئلة متكررة</h2>
      </div>
      <div class="faq">
        <details *ngFor="let f of faqs">
          <summary>{{ f.question }}</summary>
          <p class="muted">{{ f.answer }}</p>
        </details>
      </div>
    </section>
  `,
  styles: [
    `
      .hero {
        background: linear-gradient(180deg, #f1ede6 0%, var(--bg) 100%);
        border-bottom: 1px solid var(--line);
      }
      .hero-inner {
        display: grid;
        grid-template-columns: 1.1fr 0.9fr;
        gap: 32px;
        align-items: center;
        padding: 44px 20px;
      }
      .eyebrow {
        display: inline-block;
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 4px 12px;
        font-size: 12px;
        font-weight: 700;
        color: var(--brand);
        margin-bottom: 14px;
      }
      h1 {
        font-size: 40px;
        font-weight: 800;
        margin-bottom: 12px;
      }
      .lead {
        font-size: 17px;
        color: #444;
        max-width: 520px;
      }
      .hero-actions {
        display: flex;
        gap: 12px;
        margin-top: 22px;
      }
      .hero-art img {
        width: 100%;
        aspect-ratio: 4 / 3;
        object-fit: cover;
        border-radius: 18px;
        box-shadow: var(--shadow);
      }
      .section {
        padding: 34px 20px 0;
      }
      .section-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-bottom: 16px;
      }
      h2 {
        font-size: 22px;
        font-weight: 800;
      }
      .cat-card {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: var(--radius);
        padding: 22px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        transition: border-color 0.15s ease;
      }
      .cat-card:hover {
        border-color: var(--brand);
      }
      .cat-name {
        font-size: 18px;
        font-weight: 700;
      }
      .small {
        font-size: 13px;
      }
      .faq details {
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 14px 16px;
        margin-bottom: 10px;
      }
      .faq summary {
        cursor: pointer;
        font-weight: 700;
        font-size: 15px;
      }
      .faq p {
        margin: 10px 0 0;
        font-size: 14px;
      }
      @media (max-width: 767px) {
        .hero-inner {
          grid-template-columns: 1fr;
        }
        h1 {
          font-size: 30px;
        }
      }
    `
  ]
})
export class HomeComponent implements OnInit {
  page: { title: string; content: string } | null = null;
  categories: Category[] = [];
  newArrivals: Product[] = [];
  bestSellers: Product[] = [];
  socialLinks: SocialLink[] = [];
  faqs: Faq[] = [];
  currentSeason = 'all';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api
      .get<any>('/home')
      .subscribe((res) => {
        this.page = res.page;
        this.newArrivals = res.newArrivals;
        this.bestSellers = res.bestSellers;
        this.socialLinks = res.socialLinks;
        this.faqs = res.faqs;
        this.currentSeason = res.currentSeason;
      });
    this.api.get<{ categories: Category[] }>('/categories').subscribe((res) => {
      this.categories = res.categories;
    });
  }

  get seasonLabel(): string {
    if (this.currentSeason === 'winter') return 'الشتاء';
    if (this.currentSeason === 'summer') return 'الصيف';
    return 'كل المواسم';
  }
}
