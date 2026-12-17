import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { PageContent } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-static-page',
  template: `
    <div class="container narrow">
      <div class="card box" *ngIf="page">
        <h1>{{ page.title }}</h1>
        <p class="content">{{ page.content }}</p>
      </div>

      <form class="card box" *ngIf="key === 'contact'" (ngSubmit)="send()">
        <h3>ابعتلنا رسالة</h3>
        <div class="alert alert-ok" *ngIf="sent">{{ sent }}</div>
        <div class="alert alert-error" *ngIf="error">{{ error }}</div>
        <div class="field">
          <label>الاسم</label>
          <input class="input" name="name" [(ngModel)]="name" />
        </div>
        <div class="field">
          <label>الإيميل</label>
          <input class="input" name="email" [(ngModel)]="email" type="email" />
        </div>
        <div class="field">
          <label>الموبايل (اختياري)</label>
          <input class="input" name="phone" [(ngModel)]="phone" />
        </div>
        <div class="field">
          <label>الرسالة</label>
          <textarea class="textarea" name="message" [(ngModel)]="message"></textarea>
        </div>
        <button class="btn" type="submit">إرسال</button>
      </form>
    </div>
  `,
  styles: [
    `
      .narrow {
        max-width: 720px;
      }
      .box {
        padding: 24px;
        margin-top: 26px;
      }
      h1 {
        font-size: 24px;
      }
      .content {
        white-space: pre-line;
        color: #3b3b3b;
        font-size: 15px;
      }
    `
  ]
})
export class StaticPageComponent implements OnInit {
  page: PageContent | null = null;
  key = '';
  name = '';
  email = '';
  phone = '';
  message = '';
  sent = '';
  error = '';

  constructor(private route: ActivatedRoute, private api: ApiService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.key = params.get('key') || '';
      this.api.get<{ page: PageContent }>(`/pages/${this.key}`).subscribe({
        next: (res) => (this.page = res.page),
        error: () => (this.page = { key: this.key, title: 'صفحة مش موجودة', content: '' })
      });
    });
  }

  send(): void {
    this.error = '';
    this.api.post<{ message: string }>('/contact', {
      name: this.name,
      email: this.email,
      phone: this.phone,
      message: this.message
    }).subscribe({
      next: (res) => {
        this.sent = res.message;
        this.name = '';
        this.email = '';
        this.phone = '';
        this.message = '';
      },
      error: (err) => (this.error = err?.error?.message || 'مش قادر أبعت الرسالة')
    });
  }
}
