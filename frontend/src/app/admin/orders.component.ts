import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Order, ORDER_STATUSES, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-orders',
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.scss']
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
