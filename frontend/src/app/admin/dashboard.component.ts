import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Order, STATUS_LABELS } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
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
