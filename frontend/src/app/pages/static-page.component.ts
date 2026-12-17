import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/api.service';
import { PageContent } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-static-page',
  templateUrl: './static-page.component.html',
  styleUrls: ['./static-page.component.scss']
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
