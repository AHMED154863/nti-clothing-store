import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ApiService } from './api.service';
import { PageContent } from './models';

export interface PriceLabels {
  up: string;
  down: string;
  upShort: string;
  downShort: string;
}

const EMPTY: PriceLabels = { up: '', down: '', upShort: '', downShort: '' };

// The price-change wording is content, so it comes from MongoDB (PageContent key
// price-change-labels) and not from the template.
@Injectable({ providedIn: 'root' })
export class PriceLabelsService {
  private subject = new BehaviorSubject<PriceLabels>(EMPTY);
  labels$ = this.subject.asObservable();
  private requested = false;

  constructor(private api: ApiService) {}

  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.api.get<{ page: PageContent }>('/pages/price-change-labels').subscribe({
      next: (res) => {
        const lines = String(res.page?.content || '')
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line);
        this.subject.next({
          up: lines[0] || '',
          down: lines[1] || '',
          upShort: lines[2] || lines[0] || '',
          downShort: lines[3] || lines[1] || ''
        });
      },
      error: () => this.subject.next(EMPTY)
    });
  }

  // fills {from} and {to} in a label taken from the database
  format(template: string, from: number, to: number): string {
    return String(template || '')
      .replace('{from}', String(from))
      .replace('{to}', String(to));
  }
}

// direction of the last price change stored on the product, or null when there is none
export function priceChangeOf(product: {
  price: number;
  previousPrice?: number | null;
  priceChangedAt?: string | null;
}): { direction: 'up' | 'down'; from: number; to: number } | null {
  if (product.previousPrice === null || product.previousPrice === undefined) return null;
  if (!product.priceChangedAt) return null;
  const from = Number(product.previousPrice);
  const to = Number(product.price);
  if (from === to) return null;
  return { direction: to > from ? 'up' : 'down', from, to };
}
