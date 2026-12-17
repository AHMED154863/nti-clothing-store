import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';

@Component({
  standalone: false,
  selector: 'app-login-page',
  template: `
    <div class="container narrow">
      <form class="card box" (ngSubmit)="submit()">
        <h1>تسجيل الدخول</h1>
        <p class="muted small">سجل دخول والسلة اللي في المتصفح هتنتقل لحسابك.</p>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>
        <div class="field">
          <label>الإيميل</label>
          <input class="input" name="email" [(ngModel)]="email" type="email" autocomplete="username" />
        </div>
        <div class="field">
          <label>كلمة السر</label>
          <input class="input" name="password" [(ngModel)]="password" type="password" autocomplete="current-password" />
        </div>
        <button class="btn wide" type="submit" [disabled]="loading">
          {{ loading ? '...' : 'دخول' }}
        </button>
        <p class="muted small center">
          معندكش حساب؟ <a routerLink="/register">اعمل حساب جديد</a>
        </p>
      </form>
    </div>
  `,
  styles: [
    `
      .narrow {
        max-width: 460px;
      }
      .box {
        padding: 24px;
        margin-top: 40px;
      }
      h1 {
        font-size: 22px;
        margin-bottom: 6px;
      }
      .wide {
        width: 100%;
        margin-top: 6px;
      }
      .center {
        text-align: center;
        margin-top: 12px;
      }
      .small {
        font-size: 13px;
      }
      a {
        color: var(--brand);
        font-weight: 700;
      }
    `
  ]
})
export class LoginPageComponent implements OnInit {
  email = '';
  password = '';
  error = '';
  loading = false;

  // where to go back to after login, e.g. the cart when a guest tried to check out
  returnUrl = '';

  constructor(
    private auth: AuthService,
    private cart: CartService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '';
  }

  submit(): void {
    this.error = '';
    this.loading = true;
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        // merge the guest cart into the database cart, then go back where the
        // customer was headed (the cart, for example), so nothing is lost
        const done = () => {
          this.loading = false;
          const target = this.auth.isAdmin ? '/admin' : this.returnUrl || '/';
          this.router.navigateByUrl(target);
        };
        const sync$ = this.cart.syncGuestCartToServer();
        if (sync$) sync$.subscribe({ next: done, error: done });
        else done();
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'مش قادر أسجل دخول';
      }
    });
  }
}
