import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { Category, PageContent } from '../core/models';

interface Suggestion {
  _id: string;
  name: string;
  slug: string;
  img: string;
  price: number;
  stock: number;
}

@Component({
  standalone: false,
  selector: 'app-header',
  template: `
    <header class="topbar">
      <div class="container bar">
        <!-- the menu button only shows on phones and tablets -->
        <button class="icon-btn menu-btn" type="button" (click)="openDrawer()" aria-label="القائمة">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
          </svg>
        </button>

        <a routerLink="/" class="brand">
          <span class="logo">متجر<span class="dot">.</span></span>
          <span class="tag">ملابس</span>
        </a>

        <nav class="nav">
          <a *ngFor="let c of categories" [routerLink]="['/category', c.slug]">{{ c.name }}</a>
        </nav>

        <form class="search" (ngSubmit)="search()">
          <div class="search-wrap">
            <input
              class="input"
              name="q"
              [(ngModel)]="query"
              (input)="onQueryChange()"
              (keydown)="onKeydown($event)"
              (focus)="onFocus()"
              (blur)="onBlur()"
              placeholder="دوّر على منتج..."
              aria-label="بحث"
              autocomplete="off"
            />
            <button class="search-btn" type="submit" aria-label="بحث">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.6-3.6" stroke-linecap="round" />
              </svg>
            </button>
            <!-- suggestions while typing: products by name or description, then
                 an entry for the full results page -->
            <div class="suggest" *ngIf="open && (suggestions.length || emptyLabel)">
              <a
                class="suggest-item"
                *ngFor="let s of suggestions; let i = index"
                [routerLink]="['/product', s.slug]"
                [class.active]="i === activeIndex"
                (mousedown)="$event.preventDefault()"
                (click)="close()"
              >
                <img [src]="s.img" [alt]="s.name" />
                <span class="suggest-name">{{ s.name }}</span>
                <span class="suggest-price">{{ s.price }} ج.م</span>
              </a>
              <div class="suggest-empty" *ngIf="!suggestions.length">{{ emptyLabel }}</div>
              <a
                class="suggest-all"
                routerLink="/search"
                [queryParams]="{ q: suggestQuery }"
                (mousedown)="$event.preventDefault()"
                (click)="close()"
              >
                {{ allLabel }}
              </a>
            </div>
          </div>
        </form>

        <div class="icons">
          <a *ngIf="isAdmin" routerLink="/admin" class="btn btn-sm btn-outline admin-link">لوحة التحكم</a>
          <a *ngIf="user" routerLink="/profile" class="icon-btn" aria-label="حسابي">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="8" r="3.6" />
              <path d="M4.5 20c1.2-3.4 4-5.2 7.5-5.2s6.3 1.8 7.5 5.2" stroke-linecap="round" />
            </svg>
          </a>
          <a *ngIf="!user" routerLink="/login" class="icon-btn" aria-label="دخول">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="8" r="3.6" />
              <path d="M4.5 20c1.2-3.4 4-5.2 7.5-5.2s6.3 1.8 7.5 5.2" stroke-linecap="round" />
            </svg>
          </a>
          <a *ngIf="!isAdmin" routerLink="/cart" class="icon-btn cart" aria-label="السلة">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 8h12l-1 12H7L6 8z" stroke-linejoin="round" />
              <path d="M9 8V6a3 3 0 016 0v2" stroke-linecap="round" />
            </svg>
            <span class="count" *ngIf="cartCount > 0">{{ cartCount }}</span>
          </a>
        </div>
      </div>
    </header>

    <!-- side menu -->
    <div class="drawer-backdrop" *ngIf="drawerOpen" (click)="closeDrawer()"></div>
    <aside class="drawer" [class.open]="drawerOpen" [attr.aria-hidden]="!drawerOpen">
      <div class="drawer-top">
        <a routerLink="/" class="brand" (click)="closeDrawer()">
          <span class="logo">متجر<span class="dot">.</span></span>
          <span class="tag">ملابس</span>
        </a>
        <button class="icon-btn" type="button" (click)="closeDrawer()" aria-label="اقفل القائمة">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <a class="drawer-user" *ngIf="user" routerLink="/profile" (click)="closeDrawer()">
        <span class="avatar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="8" r="3.6" />
            <path d="M4.5 20c1.2-3.4 4-5.2 7.5-5.2s6.3 1.8 7.5 5.2" stroke-linecap="round" />
          </svg>
        </span>
        <span class="drawer-user-name">{{ user.name }}</span>
      </a>

      <nav class="drawer-nav">
        <a *ngFor="let c of categories" [routerLink]="['/category', c.slug]" (click)="closeDrawer()">
          <span class="row-icon">
            <ng-container [ngSwitch]="iconKey(c)">
              <svg *ngSwitchCase="'dress'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M9 4h6l-1.5 4L19 20H5l5.5-12L9 4z" stroke-linejoin="round" />
              </svg>
              <svg *ngSwitchCase="'men'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M8 4l4 2 4-2 3 4-3 2v10H8V10L5 8l3-4z" stroke-linejoin="round" />
              </svg>
              <svg *ngSwitchCase="'kids'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
                <circle cx="12" cy="7" r="3" />
                <path d="M6 20v-3a6 6 0 0112 0v3" stroke-linecap="round" />
              </svg>
              <svg *ngSwitchDefault viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M9 4h6l4 3-2 3-1-1v11H8V9L7 10 5 7l4-3z" stroke-linejoin="round" />
              </svg>
            </ng-container>
          </span>
          <span class="row-label">{{ c.name }}</span>
          <span class="chevron">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </a>
      </nav>

      <div class="drawer-foot">
        <button *ngIf="user" class="drawer-row" type="button" (click)="logout()">
          <span class="row-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M14 5H6v14h8" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M12 12h9M18 9l3 3-3 3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="row-label">تسجيل الخروج</span>
        </button>
        <a *ngIf="!user" class="drawer-row" routerLink="/login" (click)="closeDrawer()">
          <span class="row-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M10 5h8v14h-8" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M12 12H3M6 9l-3 3 3 3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="row-label">تسجيل الدخول</span>
        </a>
      </div>
    </aside>
  `,
  styles: [
    `
      .topbar {
        background: #fff;
        border-bottom: 1px solid var(--line);
        position: sticky;
        top: 0;
        z-index: 30;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 18px;
        padding-top: 12px;
        padding-bottom: 12px;
        flex-wrap: nowrap;
      }
      .brand {
        display: flex;
        align-items: baseline;
        gap: 6px;
        font-weight: 800;
        font-size: 23px;
        flex: none;
      }
      .brand .dot {
        color: var(--accent);
      }
      .brand .tag {
        font-size: 12px;
        font-weight: 600;
        color: var(--muted);
      }
      .nav {
        display: flex;
        gap: 18px;
        font-size: 15px;
        font-weight: 600;
        flex: none;
      }
      .nav a:hover {
        color: var(--brand);
      }
      .search {
        flex: 1 1 auto;
        min-width: 0;
        /* keeps the field near the middle instead of stretching edge to edge */
        max-width: 560px;
        margin-inline: auto;
      }
      .search-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .search .input {
        width: 100%;
        /* room for the round search button at the right end of the field */
        padding: 9px 44px 9px 14px;
        font-size: 14px;
        border-radius: 999px;
      }
      .search-btn {
        position: absolute;
        inset-inline-start: 4px;
        top: 50%;
        transform: translateY(-50%);
        width: 34px;
        height: 34px;
        border: none;
        border-radius: 50%;
        background: var(--brand);
        color: #fff;
        display: grid;
        place-items: center;
        cursor: pointer;
      }
      .search-btn:hover {
        background: var(--brand-dark);
      }
      .icons {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: none;
        margin-inline-start: auto;
      }
      .icon-btn {
        width: 40px;
        height: 40px;
        border: none;
        background: transparent;
        color: var(--ink);
        border-radius: 50%;
        display: grid;
        place-items: center;
        cursor: pointer;
        position: relative;
      }
      .icon-btn:hover {
        background: #f4f1ec;
      }
      .count {
        position: absolute;
        top: 2px;
        inset-inline-end: 0;
        min-width: 17px;
        height: 17px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--accent);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        display: grid;
        place-items: center;
        line-height: 1;
      }
      .menu-btn {
        display: none;
      }
      .suggest {
        position: absolute;
        top: calc(100% + 8px);
        inset-inline-start: 0;
        inset-inline-end: 0;
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 12px;
        box-shadow: var(--shadow);
        z-index: 40;
        overflow-y: auto;
        max-height: 60vh;
      }
      .suggest-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        color: var(--ink);
      }
      .suggest-item:hover,
      .suggest-item.active {
        background: #f6f3ef;
      }
      .suggest-item img {
        width: 34px;
        height: 42px;
        object-fit: cover;
        border-radius: 6px;
        border: 1px solid var(--line);
        flex: none;
      }
      .suggest-name {
        flex: 1;
        font-size: 14px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .suggest-price {
        font-size: 13px;
        color: var(--muted);
        white-space: nowrap;
      }
      .suggest-empty {
        padding: 10px 12px;
        font-size: 13px;
        color: var(--muted);
      }
      .suggest-all {
        display: block;
        padding: 10px 12px;
        font-size: 13px;
        font-weight: 700;
        color: var(--brand);
        border-top: 1px solid var(--line);
      }

      /* ---------- side menu ---------- */
      .drawer-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(25, 27, 33, 0.35);
        z-index: 50;
      }
      .drawer {
        position: fixed;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        width: 320px;
        max-width: 86vw;
        background: #fff;
        z-index: 60;
        transform: translateX(105%);
        transition: transform 0.22s ease;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        box-shadow: 0 0 40px rgba(25, 27, 33, 0.18);
      }
      .drawer.open {
        transform: translateX(0);
      }
      .drawer-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px;
        border-bottom: 1px solid var(--line);
      }
      .drawer-user {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 16px;
        border-bottom: 1px solid var(--line);
        color: var(--ink);
      }
      .avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid var(--line);
        display: grid;
        place-items: center;
        color: var(--muted);
        flex: none;
      }
      .drawer-user-name {
        font-weight: 700;
        font-size: 15px;
      }
      .drawer-nav {
        display: grid;
      }
      .drawer-nav a,
      .drawer-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        border-bottom: 1px solid var(--line);
        font-size: 15px;
        font-weight: 600;
        color: var(--ink);
        background: transparent;
        border-inline: none;
        border-top: none;
        width: 100%;
        text-align: start;
        font-family: inherit;
        cursor: pointer;
      }
      .drawer-nav a:hover,
      .drawer-row:hover {
        background: #faf8f5;
      }
      .row-icon {
        color: var(--muted);
        display: grid;
        place-items: center;
        flex: none;
      }
      .row-label {
        flex: 1;
      }
      .chevron {
        color: var(--muted);
        display: grid;
        place-items: center;
      }
      .drawer-foot {
        margin-top: auto;
        border-top: 1px solid var(--line);
      }
      .drawer-foot .drawer-row {
        border-bottom: none;
      }

      /* ---------- phones ---------- */
      @media (max-width: 767px) {
        .bar {
          flex-wrap: wrap;
          gap: 8px 10px;
          padding-top: 10px;
          padding-bottom: 10px;
        }
        .menu-btn {
          display: grid;
          order: 1;
        }
        .brand {
          order: 2;
          font-size: 21px;
        }
        .icons {
          order: 3;
        }
        .nav {
          display: none;
        }
        .search {
          order: 4;
          flex: 1 1 100%;
          width: 100%;
        }
        .search .input {
          font-size: 13px;
        }
        .admin-link {
          padding: 6px 10px;
        }
        .suggest {
          max-height: 55vh;
        }
        .suggest-name {
          font-size: 13px;
        }
      }
      @media (max-width: 380px) {
        .brand {
          font-size: 19px;
        }
        .icon-btn {
          width: 36px;
          height: 36px;
        }
      }
    `
  ]
})
export class HeaderComponent implements OnInit {
  categories: Category[] = [];
  query = '';
  suggestions: Suggestion[] = [];
  suggestQuery = '';
  open = false;
  activeIndex = -1;
  drawerOpen = false;
  allTemplate = '';
  emptyTemplate = '';
  private timer: any = null;
  private requestSeq = 0;

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private cart: CartService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.api.get<{ categories: Category[] }>('/categories').subscribe((res) => {
      this.categories = res.categories;
    });
    // the two suggestion labels are content, so they come from the database
    this.api.get<{ page: PageContent }>('/pages/search-suggest').subscribe({
      next: (res) => {
        const lines = String(res.page?.content || '')
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line);
        this.allTemplate = lines[0] || '';
        this.emptyTemplate = lines[1] || '';
      },
      error: () => {
        this.allTemplate = '';
        this.emptyTemplate = '';
      }
    });
  }

  get user() {
    return this.auth.user;
  }

  get isAdmin() {
    return this.auth.isAdmin;
  }

  get cartCount() {
    return this.cart.count;
  }

  get allLabel(): string {
    return this.fill(this.allTemplate);
  }

  get emptyLabel(): string {
    if (!this.suggestQuery) return '';
    return this.fill(this.emptyTemplate);
  }

  private fill(template: string): string {
    return String(template || '').replace('{q}', this.suggestQuery);
  }

  // which icon the side menu shows for a category row
  iconKey(category: Category): string {
    const slug = (category.slug || '').toLowerCase();
    if (slug.includes('women')) return 'dress';
    if (slug.includes('men')) return 'men';
    if (slug.includes('kid')) return 'kids';
    return 'shirt';
  }

  openDrawer(): void {
    this.drawerOpen = true;
  }

  closeDrawer(): void {
    this.drawerOpen = false;
  }

  // waits a moment after the last keystroke, then asks for suggestions
  onQueryChange(): void {
    const q = this.query.trim();
    this.activeIndex = -1;
    if (this.timer) clearTimeout(this.timer);
    if (q.length < 2) {
      this.suggestions = [];
      this.suggestQuery = '';
      this.open = false;
      return;
    }
    this.timer = setTimeout(() => this.loadSuggestions(q), 180);
  }

  private loadSuggestions(q: string): void {
    const seq = ++this.requestSeq;
    this.api.get<{ products: Suggestion[] }>('/products/suggest', { q }).subscribe({
      next: (res) => {
        if (seq !== this.requestSeq) return;
        this.suggestions = res.products;
        this.suggestQuery = q;
        this.open = true;
      },
      error: () => {
        if (seq !== this.requestSeq) return;
        this.suggestions = [];
        this.suggestQuery = q;
        this.open = true;
      }
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close();
      return;
    }
    if (!this.open || !this.suggestions.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex = (this.activeIndex + 1) % this.suggestions.length;
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex =
        (this.activeIndex - 1 + this.suggestions.length) % this.suggestions.length;
      return;
    }
    if (event.key === 'Enter' && this.activeIndex >= 0) {
      event.preventDefault();
      const picked = this.suggestions[this.activeIndex];
      this.close();
      this.router.navigate(['/product', picked.slug]);
    }
  }

  onFocus(): void {
    if (this.suggestQuery && (this.suggestions.length || this.emptyLabel)) this.open = true;
  }

  onBlur(): void {
    setTimeout(() => (this.open = false), 180);
  }

  close(): void {
    this.open = false;
    this.activeIndex = -1;
  }

  search(): void {
    const q = this.query.trim();
    this.close();
    this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }

  logout(): void {
    this.closeDrawer();
    this.auth.logout();
    this.cart.refresh();
    this.router.navigate(['/']);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeDrawer();
  }
}
