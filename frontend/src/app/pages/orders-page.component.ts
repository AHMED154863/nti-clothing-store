import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Order, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-orders-page',
  templateUrl: './orders-page.component.html',
  styleUrls: ['./orders-page.component.scss']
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
