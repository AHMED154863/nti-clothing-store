import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { ContactMessage } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-messages',
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.scss']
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
