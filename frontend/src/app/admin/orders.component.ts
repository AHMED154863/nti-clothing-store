import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Order, ORDER_STATUSES, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-orders',
  template: `
    <h1 class="page-title">الطلبات</h1>

    <div class="card toolbar">
      <label class="muted small">فلتر بالحالة</label>
      <select class="select" [(ngModel)]="status" (change)="load()">
        <option value="">كل الحالات</option>
        <option *ngFor="let s of statuses" [value]="s">{{ label(s) }}</option>
      </select>
    </div>

    <div class="card table-card">
      <table class="table">
        <thead>
          <tr>
            <th>الطلب</th>
            <th>العميل</th>
            <th>العنوان</th>
            <th>الموبايل</th>
            <th>الإجمالي</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let o of orders">
            <td data-label="الطلب">
              <div class="code">#{{ o._id.slice(-6) }}</div>
              <div class="muted tiny">{{ o.createdAt | date: 'd MMM, h:mm a' }}</div>
              <div class="muted tiny" *ngFor="let i of o.items">{{ i.name }} × {{ i.quantity }}</div>
            </td>
            <td data-label="العميل">{{ customerName(o) }}</td>
            <td class="tiny" data-label="العنوان">{{ o.address }}</td>
            <td class="tiny" data-label="الموبايل">{{ o.phone }}</td>
            <td data-label="الإجمالي">{{ o.total }} ج.م</td>
            <td data-label="الحالة">
              <select class="select status-select" [ngModel]="o.status" (ngModelChange)="changeStatus(o, $event)">
                <option *ngFor="let s of statuses" [value]="s">{{ label(s) }}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="empty" *ngIf="!orders.length">مفيش طلبات بالحالة دي.</div>
    </div>
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        margin-bottom: 14px;
      }
      .toolbar .select {
        max-width: 220px;
        padding: 8px 12px;
        font-size: 14px;
      }
      .table-card {
        overflow: hidden;
      }
      .code {
        font-weight: 700;
      }
      .tiny {
        font-size: 12px;
      }
      .status-select {
        padding: 6px 10px;
        font-size: 13px;
        max-width: 170px;
      }
    `
  ]
})
export class AdminOrdersComponent implements OnInit {
  orders: Order[] = [];
  status = '';
  statuses = ORDER_STATUSES;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .get<{ orders: Order[] }>('/admin/orders', { status: this.status })
      .subscribe((res) => (this.orders = res.orders));
  }

  label(status: string): string {
    return STATUS_LABELS[status] || status;
  }

  customerName(order: Order): string {
    const user = order.userId as any;
    return user && user.name ? user.name : 'زائر';
  }

  changeStatus(order: Order, status: string): void {
    this.api.put(`/admin/orders/${order._id}/status`, { status }).subscribe(() => this.load());
  }
}
