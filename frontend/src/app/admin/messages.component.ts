import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { ContactMessage } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-messages',
  template: `
    <h1 class="page-title">رسائل العملاء</h1>

    <div class="card table-card" *ngIf="messages.length; else empty">
      <table class="table">
        <thead>
          <tr>
            <th>من</th>
            <th>الرسالة</th>
            <th>التاريخ</th>
            <th>الحالة</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let m of messages" [class.unseen]="m.status === 'unseen'">
            <td data-label="من">
              <div class="name">{{ m.name }}</div>
              <div class="muted tiny">{{ m.email }}</div>
              <div class="muted tiny">{{ m.phone }}</div>
            </td>
            <td class="msg" data-label="الرسالة">{{ m.message }}</td>
            <td class="tiny" data-label="التاريخ">{{ m.createdAt | date: 'd MMM, h:mm a' }}</td>
            <td data-label="الحالة">
              <span class="badge" [ngClass]="m.status === 'unseen' ? 'badge-warn' : 'badge-gray'">
                {{ m.status === 'unseen' ? 'جديدة' : 'مقروءة' }}
              </span>
            </td>
            <td data-label="">
              <button class="btn btn-sm btn-outline" *ngIf="m.status === 'unseen'" (click)="markSeen(m)">
                اتقرأت
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ng-template #empty>
      <div class="card empty">مفيش رسائل.</div>
    </ng-template>
  `,
  styles: [
    `
      .table-card {
        overflow: hidden;
      }
      .name {
        font-weight: 700;
        font-size: 14px;
      }
      .tiny {
        font-size: 12px;
      }
      .msg {
        font-size: 14px;
        max-width: 420px;
      }
      tr.unseen {
        background: #fffdf7;
      }
    `
  ]
})
export class AdminMessagesComponent implements OnInit {
  messages: ContactMessage[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<{ messages: ContactMessage[] }>('/admin/messages').subscribe((res) => (this.messages = res.messages));
  }

  markSeen(message: ContactMessage): void {
    this.api.put(`/admin/messages/${message._id}/status`, { status: 'seen' }).subscribe(() => this.load());
  }
}
