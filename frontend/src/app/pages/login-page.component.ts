import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
@Component({
  standalone: false,
  selector: 'app-login-page',
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.scss']
})
export class LoginPageComponent implements OnInit {
  email = '';
  password = '';
  error = '';
  loading = false;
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
