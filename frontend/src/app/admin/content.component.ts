import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Faq, PageContent, SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-admin-content',
  templateUrl: './content.component.html',
  styleUrls: ['./content.component.scss']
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
