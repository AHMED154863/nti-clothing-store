import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Address, User } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-profile-page',
  template: `
    <div class="container" *ngIf="user">
      <h1 class="page-title">بياناتي</h1>

      <div class="grid grid-2">
        <form class="card box" (ngSubmit)="saveProfile()">
          <h3>البيانات الأساسية</h3>
          <div class="alert alert-ok" *ngIf="saved">اتحفظت التعديلات.</div>
          <div class="field">
            <label>الاسم</label>
            <input class="input" name="name" [(ngModel)]="name" />
          </div>
          <div class="field">
            <label>الموبايل</label>
            <input class="input" name="phone" [(ngModel)]="phone" />
          </div>
          <div class="field">
            <label>الإيميل</label>
            <input class="input" [value]="user.email" disabled />
          </div>
          <button class="btn" type="submit">حفظ</button>
        </form>

        <div class="card box">
          <h3>العناوين</h3>
          <div class="address" *ngFor="let a of user.addresses">
            <div>
              <div class="street">{{ a.street }}</div>
              <div class="muted small">{{ a.apartment }}</div>
              <span class="badge badge-green" *ngIf="a.isDefault">افتراضي</span>
            </div>
            <button class="btn btn-sm btn-outline" *ngIf="!a.isDefault" (click)="setDefault(a)">
              خليه افتراضي
            </button>
          </div>
          <p class="muted small" *ngIf="!user.addresses.length">مفيش عناوين محفوظة لسه.</p>

          <form class="new-address" (ngSubmit)="addAddress()">
            <div class="field">
              <label>عنوان جديد</label>
              <input class="input" name="street" [(ngModel)]="newStreet" placeholder="الشارع والمنطقة" />
            </div>
            <div class="field">
              <input class="input" name="apartment" [(ngModel)]="newApartment" placeholder="العمارة / الدور" />
            </div>
            <button class="btn btn-sm" type="submit">أضف عنوان</button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .box {
        padding: 20px;
      }
      h3 {
        font-size: 17px;
        margin-bottom: 14px;
      }
      .address {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 12px;
        margin-bottom: 10px;
      }
      .street {
        font-weight: 700;
        font-size: 14px;
      }
      .new-address {
        border-top: 1px solid var(--line);
        padding-top: 14px;
        margin-top: 8px;
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class ProfilePageComponent implements OnInit {
  user: User | null = null;
  name = '';
  phone = '';
  newStreet = '';
  newApartment = '';
  saved = false;

  constructor(private auth: AuthService, private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<{ user: User }>('/auth/me').subscribe((res) => {
      this.auth.setUser(res.user);
      this.user = res.user;
      this.name = res.user.name;
      this.phone = res.user.phone;
    });
  }

  saveProfile(): void {
    this.api.put<{ user: User }>('/auth/profile', { name: this.name, phone: this.phone }).subscribe((res) => {
      this.auth.setUser(res.user);
      this.user = res.user;
      this.saved = true;
      setTimeout(() => (this.saved = false), 2500);
    });
  }

  addAddress(): void {
    if (!this.newStreet.trim()) return;
    this.api
      .post<{ addresses: Address[] }>('/auth/addresses', {
        street: this.newStreet,
        apartment: this.newApartment
      })
      .subscribe((res) => {
        if (this.user) {
          this.user = { ...this.user, addresses: res.addresses };
          this.auth.setUser(this.user);
        }
        this.newStreet = '';
        this.newApartment = '';
      });
  }

  setDefault(address: Address): void {
    this.api.put<{ addresses: Address[] }>(`/auth/addresses/${address._id}`, { isDefault: true }).subscribe((res) => {
      if (this.user) {
        this.user = { ...this.user, addresses: res.addresses };
        this.auth.setUser(this.user);
      }
    });
  }
}
