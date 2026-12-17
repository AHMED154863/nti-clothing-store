import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-footer',
  template: `
    <footer class="footer">
      <div class="container inner">
        <div>
          <div class="brand">متجر<span class="dot">.</span></div>
          <p class="muted small">
            ملابس رجالي ونسائي وأطفال بقماش مريح وأسعار في المتناول.
          </p>
        </div>
        <div>
          <h4>روابط</h4>
          <ul>
            <li><a routerLink="/page/about">عن المتجر</a></li>
            <li><a routerLink="/page/terms">الشروط والأحكام</a></li>
            <li><a routerLink="/page/contact">تواصل معنا</a></li>
            <li><a routerLink="/orders">طلباتي</a></li>
          </ul>
        </div>
        <div>
          <h4>تابعنا</h4>
          <ul>
            <li *ngFor="let s of socialLinks">
              <a [href]="s.url" target="_blank" rel="noopener">{{ s.platform }}</a>
            </li>
          </ul>
        </div>
      </div>
      <div class="bottom">
        <div class="container muted small">
          كل الحقوق محفوظة © 2026 متجر NTI — مشروع تخرج دبلومة MEAN Stack
        </div>
      </div>
    </footer>
  `,
  styles: [
    `
      .footer {
        background: #fff;
        border-top: 1px solid var(--line);
        margin-top: 48px;
      }
      .inner {
        display: grid;
        grid-template-columns: 2fr 1fr 1fr;
        gap: 24px;
        padding: 36px 20px 24px;
      }
      .brand {
        font-weight: 800;
        font-size: 20px;
        margin-bottom: 6px;
      }
      .brand .dot {
        color: var(--accent);
      }
      h4 {
        font-size: 14px;
        margin-bottom: 10px;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
        font-size: 14px;
        color: var(--muted);
      }
      a:hover {
        color: var(--brand);
      }
      .small {
        font-size: 13px;
      }
      .bottom {
        border-top: 1px solid var(--line);
        padding: 14px 0;
        text-align: center;
      }
      @media (max-width: 800px) {
        .inner {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class FooterComponent implements OnInit {
  socialLinks: SocialLink[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<{ socialLinks: SocialLink[] }>('/social-links').subscribe((res) => {
      this.socialLinks = res.socialLinks;
    });
  }
}
