import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';

@Component({
  standalone: false,
  selector: 'app-register-page',
  template: `
    <div class="container narrow">
      <form class="card box" (ngSubmit)="submit()">
        <h1>حساب جديد</h1>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>
        <div class="field">
          <label>الاسم</label>
          <input class="input" name="name" [(ngModel)]="name" />
        </div>
        <div class="field">
          <label>الإيميل</label>
          <input class="input" name="email" [(ngModel)]="email" type="email" />
        </div>
        <div class="field">
          <label>الموبايل</label>
          <input class="input" name="phone" [(ngModel)]="phone" placeholder="01xxxxxxxxx" />
        </div>
        <div class="field">
          <label>كلمة السر</label>
          <input class="input" name="password" [(ngModel)]="password" type="password" />
        </div>
        <button class="btn wide" type="submit" [disabled]="loading">
          {{ loading ? '...' : 'إنشاء الحساب' }}
        </button>
        <p class="muted small center">
          عندك حساب؟ <a routerLink="/login">سجل دخول</a>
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
        margin-bottom: 16px;
      }
      .wide {
        width: 100%;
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
export class RegisterPageComponent {
  name = '';
  email = '';
  phone = '';
  password = '';
  error = '';
  loading = false;

  constructor(private auth: AuthService, private cart: CartService, private router: Router) {}

  submit(): void {
    this.error = '';
    this.loading = true;
    this.auth.register({ name: this.name, email: this.email, phone: this.phone, password: this.password }).subscribe({
      next: () => {
        const sync$ = this.cart.syncGuestCartToServer();
        if (sync$) sync$.subscribe();
        this.loading = false;
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'مش قادر أعمل الحساب';
      }
    });
  }
}
