import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Faq, PageContent, SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-content',
  template: `
    <h1 class="page-title">محتوى الموقع</h1>

    <div class="card box">
      <h3>نصوص الصفحات</h3>
      <p class="muted small">كل النصوص دي بتيجي من الداتابيز، مفيش نص ثابت في الواجهة.</p>
      <div class="page" *ngFor="let p of pages">
        <h4 class="page-name">{{ pageLabel(p.key) }}</h4>
        <div class="field">
          <label>العنوان الظاهر</label>
          <input class="input" [ngModel]="p.title" (ngModelChange)="p.title = $event" [name]="'title-' + p.key" />
        </div>
        <div class="field">
          <label>النص</label>
          <textarea
            class="textarea"
            [ngModel]="p.content"
            (ngModelChange)="p.content = $event"
            [name]="'content-' + p.key"
          ></textarea>
        </div>
        <button class="btn btn-sm" (click)="savePage(p)">حفظ</button>
      </div>
    </div>

    <div class="card box">
      <h3>الموسم الحالي</h3>
      <p class="muted small">
        الموسم بيتحدد من هنا مؤقتاً (TODO في الكود: لسه محتاج قرار من المدرب إزاي يتحدد أوتوماتيك).
      </p>
      <div class="inline">
        <select class="select" [(ngModel)]="season" name="season">
          <option value="all">كل المواسم</option>
          <option value="winter">شتاء</option>
          <option value="summer">صيف</option>
        </select>
        <button class="btn btn-sm" (click)="saveSeason()">حفظ</button>
      </div>
    </div>

    <div class="card box">
      <h3>الأسئلة الشائعة</h3>
      <div class="faq" *ngFor="let f of faqs">
        <input class="input" [ngModel]="f.question" (ngModelChange)="f.question = $event" [name]="'q-' + f._id" />
        <textarea class="textarea" [ngModel]="f.answer" (ngModelChange)="f.answer = $event" [name]="'a-' + f._id"></textarea>
        <div class="inline">
          <button class="btn btn-sm" (click)="saveFaq(f)">حفظ</button>
          <button class="btn btn-sm btn-danger" (click)="deleteFaq(f)">حذف</button>
        </div>
      </div>
      <div class="add-faq">
        <input class="input" name="newQuestion" [(ngModel)]="newQuestion" placeholder="سؤال جديد" />
        <textarea class="textarea" name="newAnswer" [(ngModel)]="newAnswer" placeholder="الجواب"></textarea>
        <button class="btn btn-sm" (click)="addFaq()">إضافة سؤال</button>
      </div>
    </div>

    <div class="card box">
      <h3>روابط السوشيال</h3>
      <div class="social" *ngFor="let s of socialLinks">
        <input class="input" [ngModel]="s.platform" (ngModelChange)="s.platform = $event" [name]="'p-' + s._id" />
        <input class="input" [ngModel]="s.url" (ngModelChange)="s.url = $event" [name]="'u-' + s._id" />
        <button class="btn btn-sm" (click)="saveSocial(s)">حفظ</button>
      </div>
      <div class="add-social">
        <input class="input" name="newPlatform" [(ngModel)]="newPlatform" placeholder="المنصة" />
        <input class="input" name="newUrl" [(ngModel)]="newUrl" placeholder="الرابط" />
        <button class="btn btn-sm" (click)="addSocial()">إضافة</button>
      </div>
    </div>
  `,
  styles: [
    `
      .box {
        padding: 18px;
        margin-bottom: 18px;
      }
      h3 {
        font-size: 16px;
        margin-bottom: 8px;
      }
      .page {
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 14px 16px;
        margin-top: 12px;
        background: #fcfbf9;
      }
      .page-name {
        font-size: 15px;
        margin-bottom: 10px;
        color: var(--brand);
      }
      .inline {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .inline .select {
        max-width: 200px;
      }
      .faq {
        border-top: 1px solid var(--line);
        padding-top: 12px;
        margin-top: 12px;
        display: grid;
        gap: 8px;
      }
      .add-faq,
      .add-social {
        border-top: 1px dashed var(--line);
        padding-top: 12px;
        margin-top: 12px;
        display: grid;
        gap: 8px;
      }
      .social {
        display: grid;
        grid-template-columns: 1fr 2fr auto;
        gap: 8px;
        margin-bottom: 8px;
      }
      .add-social {
        grid-template-columns: 1fr 2fr auto;
      }
      .small {
        font-size: 13px;
      }
    `
  ]
})
export class AdminContentComponent implements OnInit {
  pages: PageContent[] = [];
  faqs: Faq[] = [];
  socialLinks: SocialLink[] = [];
  season = 'all';
  newQuestion = '';
  newAnswer = '';
  newPlatform = '';
  newUrl = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<{ pages: PageContent[] }>('/admin/pages').subscribe((res) => {
      const seasonPage = res.pages.find((p) => p.key === 'current-season');
      if (seasonPage) this.season = seasonPage.content;
      const order = ['home', 'about', 'terms', 'contact'];
      this.pages = res.pages
        .filter((p) => p.key !== 'current-season')
        .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    });
    this.api.get<{ faqs: Faq[] }>('/admin/faqs').subscribe((res) => (this.faqs = res.faqs));
    this.api
      .get<{ socialLinks: SocialLink[] }>('/admin/social-links')
      .subscribe((res) => (this.socialLinks = res.socialLinks));
  }

  pageLabel(key: string): string {
    const labels: { [key: string]: string } = {
      home: 'الصفحة الرئيسية',
      about: 'عن المتجر',
      terms: 'الشروط والأحكام',
      contact: 'تواصل معنا'
    };
    return labels[key] || key;
  }

  savePage(page: PageContent): void {
    this.api.put(`/admin/pages/${page.key}`, { title: page.title, content: page.content }).subscribe();
  }

  saveSeason(): void {
    this.api.put('/admin/season', { season: this.season }).subscribe();
  }

  addFaq(): void {
    if (!this.newQuestion.trim() || !this.newAnswer.trim()) return;
    this.api.post<{ faq: Faq }>('/admin/faqs', { question: this.newQuestion, answer: this.newAnswer }).subscribe((res) => {
      this.faqs.push(res.faq);
      this.newQuestion = '';
      this.newAnswer = '';
    });
  }

  saveFaq(faq: Faq): void {
    this.api.put(`/admin/faqs/${faq._id}`, { question: faq.question, answer: faq.answer }).subscribe();
  }

  deleteFaq(faq: Faq): void {
    this.api.delete(`/admin/faqs/${faq._id}`).subscribe(() => {
      this.faqs = this.faqs.filter((f) => f._id !== faq._id);
    });
  }

  addSocial(): void {
    if (!this.newPlatform.trim() || !this.newUrl.trim()) return;
    this.api
      .post<{ socialLink: SocialLink }>('/admin/social-links', { platform: this.newPlatform, url: this.newUrl })
      .subscribe((res) => {
        this.socialLinks.push(res.socialLink);
        this.newPlatform = '';
        this.newUrl = '';
      });
  }

  saveSocial(link: SocialLink): void {
    this.api.put(`/admin/social-links/${link._id}`, { platform: link.platform, url: link.url }).subscribe();
  }
}
