import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Order, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-dashboard',
  template: `
    <h1 class="page-title">نظرة عامة</h1>

    <div class="grid grid-2" *ngIf="stats">
      <a routerLink="/admin/orders" class="card stat">
        <span class="label">طلبات جديدة</span>
        <span class="value">{{ stats.newOrders }}</span>
        <span class="muted small">بانتظار التحضير</span>
      </a>
      <a routerLink="/admin/messages" class="card stat">
        <span class="label">رسائل غير مقروءة</span>
        <span class="value">{{ stats.unseenMessages }}</span>
        <span class="muted small">من صفحة تواصل معنا</span>
      </a>
    </div>

    <div class="grid grid-3 small-stats" *ngIf="stats">
      <div class="card stat">
        <span class="label">إجمالي الطلبات</span>
        <span class="value">{{ stats.ordersCount }}</span>
      </div>
      <div class="card stat">
        <span class="label">المنتجات</span>
        <span class="value">{{ stats.productsCount }}</span>
      </div>
      <div class="card stat">
        <span class="label">العملاء المسجلين</span>
        <span class="value">{{ stats.usersCount }}</span>
      </div>
    </div>

    <div class="card table-card" *ngIf="stats?.latestOrders?.length">
      <div class="head">
        <h3>آخر الطلبات</h3>
        <a routerLink="/admin/orders" class="muted small">كل الطلبات</a>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>الطلب</th>
            <th>العميل</th>
            <th>الإجمالي</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let o of stats.latestOrders">
            <td data-label="الطلب">#{{ o._id.slice(-6) }}</td>
            <td data-label="العميل">{{ customerName(o) }}</td>
            <td data-label="الإجمالي">{{ o.total }} ج.م</td>
            <td data-label="الحالة">{{ label(o.status) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [
    `
      .stat {
        padding: 18px;
        display: grid;
        gap: 2px;
      }
      .stat .label {
        font-size: 13px;
        color: var(--muted);
        font-weight: 600;
      }
      .stat .value {
        font-size: 30px;
        font-weight: 800;
        color: var(--brand);
      }
      .small-stats {
        margin-top: 18px;
      }
      .small-stats .value {
        font-size: 22px;
        color: var(--ink);
      }
      .table-card {
        margin-top: 20px;
        overflow: hidden;
      }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        padding: 16px 18px 0;
      }
      .head h3 {
        font-size: 16px;
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class AdminDashboardComponent implements OnInit {
  stats: any = null;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<any>('/admin/stats').subscribe((res) => (this.stats = res));
  }

  customerName(order: Order): string {
    const user = order.userId as any;
    return user && user.name ? user.name : 'زائر';
  }

  label(status: string): string {
    return STATUS_LABELS[status] || status;
  }
}
