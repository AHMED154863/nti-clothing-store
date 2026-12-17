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
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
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
