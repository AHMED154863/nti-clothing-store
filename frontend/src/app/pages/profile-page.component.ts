import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Address, User } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.component.scss']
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
