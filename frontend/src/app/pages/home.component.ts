import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Category, Faq, Product, SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  page: { title: string; content: string } | null = null;
  categories: Category[] = [];
  newArrivals: Product[] = [];
  bestSellers: Product[] = [];
  socialLinks: SocialLink[] = [];
  faqs: Faq[] = [];
  currentSeason = 'all';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api
      .get<any>('/home')
      .subscribe((res) => {
        this.page = res.page;
        this.newArrivals = res.newArrivals;
        this.bestSellers = res.bestSellers;
        this.socialLinks = res.socialLinks;
        this.faqs = res.faqs;
        this.currentSeason = res.currentSeason;
      });
    this.api.get<{ categories: Category[] }>('/categories').subscribe((res) => {
      this.categories = res.categories;
    });
  }

  get seasonLabel(): string {
    if (this.currentSeason === 'winter') return 'الشتاء';
    if (this.currentSeason === 'summer') return 'الصيف';
    return 'كل المواسم';
  }
}
