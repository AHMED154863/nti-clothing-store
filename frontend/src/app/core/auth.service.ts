import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { User } from './models';

const TOKEN_KEY = 'nti_token';
const USER_KEY = 'nti_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(this.readStoredUser());
  user$ = this.userSubject.asObservable();

  constructor(private api: ApiService) {}

  private readStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get user(): User | null {
    return this.userSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.token;
  }

  get isAdmin(): boolean {
    return this.user?.role === 'admin';
  }

  login(email: string, password: string): Observable<{ token: string; user: User }> {
    return this.api.post<{ token: string; user: User }>('/auth/login', { email, password }).pipe(
      tap((res) => this.setSession(res))
    );
  }

  register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Observable<{ token: string; user: User }> {
    return this.api.post<{ token: string; user: User }>('/auth/register', payload).pipe(
      tap((res) => this.setSession(res))
    );
  }

  setSession(res: { token: string; user: User }) {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.userSubject.next(res.user);
  }

  setUser(user: User) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  loadMe(): void {
    if (!this.token) return;
    this.api.get<{ user: User }>('/auth/me').subscribe({
      next: (res) => this.setUser(res.user),
      error: () => this.logout()
    });
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
  }
}
