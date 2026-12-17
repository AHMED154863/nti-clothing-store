import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { CartItem, Product } from './models';

const GUEST_CART_KEY = 'nti_guest_cart';

interface GuestItem {
  productId: string;
  quantity: number;
  price: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private itemsSubject = new BehaviorSubject<CartItem[]>([]);
  items$ = this.itemsSubject.asObservable();

  constructor(private api: ApiService, private auth: AuthService) {}

  get items(): CartItem[] {
    return this.itemsSubject.value;
  }

  get count(): number {
    return this.items.reduce((sum, i) => sum + i.quantity, 0);
  }

  get total(): number {
    return this.items.reduce((sum, i) => sum + i.currentPrice * i.quantity, 0);
  }

  get hasPriceChange(): boolean {
    return this.items.some((i) => i.isPriceChanged);
  }

  private guestCart(): GuestItem[] {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      return raw ? (JSON.parse(raw) as GuestItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveGuestCart(items: GuestItem[]) {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  }

  refresh(): void {
    // an admin account never has a cart (the API refuses cart calls for it)
    if (this.auth.isAdmin) {
      this.itemsSubject.next([]);
      return;
    }
    if (this.auth.isLoggedIn) {
      this.api.get<{ items: CartItem[] }>('/cart').subscribe({
        next: (res) => this.itemsSubject.next(res.items),
        error: () => this.itemsSubject.next([])
      });
      return;
    }
    const guest = this.guestCart();
    if (guest.length === 0) {
      this.itemsSubject.next([]);
      return;
    }
    // The guest cart keeps the price from the moment the item was added, and the
    // product endpoint gives the current price so the difference can be flagged.
    const ids = guest.map((g) => g.productId).join(',');
    this.api.get<{ products: Product[] }>('/products', { ids, limit: 48 }).subscribe({
      next: (res) => {
        const byId: { [key: string]: Product } = {};
        res.products.forEach((p) => (byId[p._id] = p));
        const items: CartItem[] = guest
          .filter((g) => byId[g.productId])
          .map((g) => {
            const p = byId[g.productId];
            return {
              productId: p._id,
              name: p.name,
              slug: p.slug,
              img: p.img,
              quantity: g.quantity,
              savedPrice: g.price,
              currentPrice: p.price,
              isPriceChanged: p.price !== g.price,
              isMoreExpensive: p.price > g.price,
              stock: p.stock,
              isAvailable: p.isAvailable,
              lineTotal: p.price * g.quantity
            };
          });
        this.itemsSubject.next(items);
      },
      error: () => this.itemsSubject.next([])
    });
  }

  add(product: Product, quantity = 1): void {
    // the admin runs the store and cannot buy; the API refuses this too
    if (this.auth.isAdmin) return;
    if (this.auth.isLoggedIn) {
      this.api
        .post<{ items: CartItem[] }>('/cart/add', { productId: product._id, quantity })
        .subscribe((res) => this.itemsSubject.next(res.items));
      return;
    }
    const guest = this.guestCart();
    const existing = guest.find((g) => g.productId === product._id);
    if (existing) existing.quantity += quantity;
    else guest.push({ productId: product._id, quantity, price: product.price });
    this.saveGuestCart(guest);
    this.refresh();
  }

  updateQuantity(item: CartItem, quantity: number): void {
    if (this.auth.isLoggedIn) {
      this.api
        .post<{ items: CartItem[] }>('/cart/update', { productId: item.productId, quantity })
        .subscribe((res) => this.itemsSubject.next(res.items));
      return;
    }
    let guest = this.guestCart();
    if (quantity < 1) guest = guest.filter((g) => g.productId !== item.productId);
    else {
      const found = guest.find((g) => g.productId === item.productId);
      if (found) found.quantity = quantity;
    }
    this.saveGuestCart(guest);
    this.refresh();
  }

  remove(item: CartItem): void {
    this.updateQuantity(item, 0);
  }

  clear(): void {
    if (this.auth.isLoggedIn) {
      this.api.post('/cart/clear').subscribe(() => this.itemsSubject.next([]));
      return;
    }
    localStorage.removeItem(GUEST_CART_KEY);
    this.itemsSubject.next([]);
  }

  // Called right after login: the localStorage cart is merged into the database
  // cart and then dropped from the browser.
  // returns the merge request so the caller can wait for it (for example before
  // navigating back to the cart), or null when there was nothing to merge
  syncGuestCartToServer(): Observable<{ items: CartItem[] }> | null {
    if (this.auth.isAdmin) {
      localStorage.removeItem(GUEST_CART_KEY);
      this.itemsSubject.next([]);
      return null;
    }
    const guest = this.guestCart();
    if (guest.length === 0) {
      this.refresh();
      return null;
    }
    return this.api.post<{ items: CartItem[] }>('/cart/sync', { items: guest }).pipe(
      tap({
        next: (res) => {
          localStorage.removeItem(GUEST_CART_KEY);
          this.itemsSubject.next(res.items);
        },
        error: () => this.refresh()
      })
    );
  }
}
