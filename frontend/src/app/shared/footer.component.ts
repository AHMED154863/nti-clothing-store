import { Component, OnInit } from '@angular/core';
import { ApiService } from '../core/api.service';
import { SocialLink } from '../core/models';

@Component({
  standalone: false,
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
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
