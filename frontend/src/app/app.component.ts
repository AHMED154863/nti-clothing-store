import { Component, OnInit } from '@angular/core';
import { AuthService } from './core/auth.service';
import { CartService } from './core/cart.service';
import { PriceLabelsService } from './core/price-labels.service';

@Component({
  standalone: false,
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  constructor(
    private auth: AuthService,
    private cart: CartService,
    private priceLabels: PriceLabelsService
  ) {}

  ngOnInit(): void {
    // the price-change wording is content, loaded once from the API
    this.priceLabels.load();
    if (this.auth.isLoggedIn) {
      this.auth.loadMe();
      this.cart.refresh();
    } else {
      this.cart.refresh();
    }
  }
}
