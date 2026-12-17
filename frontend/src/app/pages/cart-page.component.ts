import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';

@Component({
  standalone: false,
  selector: 'app-cart-page',
  templateUrl: './cart-page.component.html',
  styleUrls: ['./cart-page.component.scss']
})
export class CartPageComponent implements OnInit {
  constructor(private cart: CartService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.cart.refresh();
  }

  get items() {
    return this.cart.items;
  }

  get total() {
    return this.cart.total;
  }

  get count() {
    return this.cart.count;
  }

  get loggedIn() {
    return this.auth.isLoggedIn;
  }

  get isAdmin() {
    return this.auth.isAdmin;
  }

  change(item: any, quantity: number): void {
    this.cart.updateQuantity(item, quantity);
  }

  remove(item: any): void {
    this.cart.remove(item);
  }

  checkout(): void {
    // a guest can fill a cart, but the order needs an account: go to the login
    // page and come back to the cart, where the guest cart is already merged
    if (!this.auth.isLoggedIn) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }
    this.router.navigate(['/checkout']);
  }
}
