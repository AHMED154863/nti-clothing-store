import { Component } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-admin-layout',
  template: `
    <div class="container admin">
      <aside class="side card">
        <h3>لوحة التحكم</h3>
        <nav>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">الرئيسية</a>
          <a routerLink="/admin/orders" routerLinkActive="active">الطلبات</a>
          <a routerLink="/admin/products" routerLinkActive="active">المنتجات</a>
          <a routerLink="/admin/categories" routerLinkActive="active">الأقسام</a>
          <a routerLink="/admin/messages" routerLinkActive="active">الرسائل</a>
          <a routerLink="/admin/content" routerLinkActive="active">محتوى الموقع</a>
          <a routerLink="/">المتجر</a>
        </nav>
      </aside>
      <section class="content">
        <router-outlet></router-outlet>
      </section>
    </div>
  `,
  styles: [
    `
      .admin {
        display: grid;
        grid-template-columns: 220px 1fr;
        gap: 20px;
        align-items: start;
        padding: 24px 20px;
      }
      .side {
        padding: 16px;
        position: sticky;
        top: 88px;
      }
      .side h3 {
        font-size: 16px;
        margin-bottom: 12px;
      }
      nav {
        display: grid;
        gap: 2px;
      }
      nav a {
        padding: 9px 12px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        color: #3f4550;
      }
      nav a:hover {
        background: #f4f1ec;
      }
      nav a.active {
        background: var(--brand);
        color: #fff;
      }
      @media (max-width: 900px) {
        .admin {
          grid-template-columns: 1fr;
          padding: 16px 14px;
        }
        .side {
          position: static;
        }
        nav {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 900px) {
        nav a {
          padding: 8px 10px;
          font-size: 13px;
        }
      }
      @media (max-width: 359px) {
        nav {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class AdminLayoutComponent {}
