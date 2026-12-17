import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Order, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-orders-page',
  template: `
    <div class="container">
      <h1 class="page-title">طلباتي</h1>

      <div class="alert alert-ok" *ngIf="placed">
        تم تسجيل الطلب. هيتحول للتحضير خلال 24 ساعة، وهنكلمك على الرقم اللي كتبته.
      </div>

      <div class="orders" *ngIf="orders.length; else empty">
        <div class="card order" *ngFor="let o of orders">
          <div class="head">
            <div>
              <div class="code">طلب #{{ o._id.slice(-6) }}</div>
              <div class="muted small">{{ o.createdAt | date: 'd MMMM y, h:mm a' }}</div>
            </div>
            <span class="badge" [ngClass]="statusClass(o.status)">{{ statusLabel(o.status) }}</span>
          </div>
          <div class="items">
            <div class="item" *ngFor="let i of o.items">
              <span>{{ i.name || 'منتج' }} × {{ i.quantity }}</span>
              <span class="muted">{{ i.price * i.quantity }} ج.م</span>
            </div>
          </div>
          <div class="foot">
            <div class="muted small">
              العنوان: {{ o.address }} — موبايل: {{ o.phone }}
            </div>
            <div class="actions">
              <strong>{{ o.total }} ج.م</strong>
              <button
                class="btn btn-sm btn-outline"
                *ngIf="o.status === 'Pending'"
                (click)="cancel(o)"
              >
                إلغاء الطلب
              </button>
            </div>
          </div>
        </div>
      </div>

      <ng-template #empty>
        <div class="card empty">
          مفيش طلبات لسه.
          <div style="margin-top:14px"><a routerLink="/search" class="btn">ابدأ التسوق</a></div>
        </div>
      </ng-template>
    </div>
  `,
  styles: [
    `
      .orders {
        display: grid;
        gap: 16px;
      }
      .order {
        padding: 16px 18px;
      }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: 1px solid var(--line);
        padding-bottom: 10px;
        margin-bottom: 10px;
      }
      .code {
        font-weight: 800;
      }
      .items {
        display: grid;
        gap: 6px;
        font-size: 14px;
      }
      .item {
        display: flex;
        justify-content: space-between;
      }
      .foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid var(--line);
        margin-top: 12px;
        padding-top: 10px;
        gap: 12px;
        flex-wrap: wrap;
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class OrdersPageComponent implements OnInit {
  orders: Order[] = [];
  placed = false;

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.placed = this.route.snapshot.queryParamMap.get('placed') === '1';
    this.load();
  }

  load(): void {
    this.api.get<{ orders: Order[] }>('/orders/mine').subscribe((res) => (this.orders = res.orders));
  }

  statusLabel(status: string): string {
    return STATUS_LABELS[status] || status;
  }

  statusClass(status: string): string {
    if (status === 'Delivered') return 'badge-green';
    if (status === 'Pending' || status === 'Preparing') return 'badge-warn';
    if (status.startsWith('Cancelled') || status === 'Rejected') return 'badge-red';
    return 'badge-gray';
  }

  cancel(order: Order): void {
    this.api.post(`/orders/${order._id}/cancel`).subscribe(() => this.load());
  }
}
