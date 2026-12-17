import { TestBed, ComponentFixture } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { ProductCardComponent } from './product-card.component';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { PriceLabelsService } from '../core/price-labels.service';
import { Product } from '../core/models';

const product = {
  _id: '1',
  name: 'تيشيرت قطن أبيض',
  slug: 'white-cotton-tshirt',
  description: 'تيشيرت قطن',
  img: '/uploads/tshirt-white.jpg',
  price: 329,
  stock: 5,
  isAvailable: true,
  season: 'all',
  isNewArrival: false,
  isBestSeller: false
} as Product;

describe('ProductCardComponent', () => {
  let fixture: ComponentFixture<ProductCardComponent>;
  let cart: { add: jasmine.Spy };

  const setup = (isAdmin: boolean, value: Product) => {
    cart = { add: jasmine.createSpy('add') };
    // the same spec builds the card more than once (customer, then admin)
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [ProductCardComponent],
      providers: [
        { provide: CartService, useValue: cart },
        { provide: AuthService, useValue: { isAdmin, user: null } },
        {
          provide: PriceLabelsService,
          useValue: {
            load: () => {},
            labels$: of({ up: 'السعر زاد', down: 'السعر قل', upShort: 'السعر زاد', downShort: 'السعر قل' }),
            format: (template: string, from: number, to: number) => `${template} ${from} لـ ${to}`
          }
        }
      ]
    });
    fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentInstance.product = value;
    fixture.detectChanges();
  };

  it('shows the product name and its price', () => {
    setup(false, product);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('تيشيرت قطن أبيض');
    expect(text).toContain('329');
  });

  it('shows a green flag when the price went down and a red one when it went up', () => {
    setup(false, { ...product, previousPrice: 349, priceChangedAt: '2026-12-14T00:00:00.000Z' });
    const down = fixture.nativeElement.querySelector('.flags .badge-green') as HTMLElement;
    expect(down).toBeTruthy();
    expect(down.textContent).toContain('السعر قل');

    setup(false, { ...product, previousPrice: 299, priceChangedAt: '2026-12-14T00:00:00.000Z' });
    const up = fixture.nativeElement.querySelector('.flags .badge-red') as HTMLElement;
    expect(up).toBeTruthy();
    expect(up.textContent).toContain('السعر زاد');
  });

  it('gives the customer an add to cart button and hides it from the admin', () => {
    setup(false, product);
    const button = fixture.nativeElement.querySelector('button.add') as HTMLButtonElement;
    expect(button).toBeTruthy();
    button.click();
    expect(cart.add).toHaveBeenCalled();

    setup(true, product);
    expect(fixture.nativeElement.querySelector('button.add')).toBeFalsy();
    expect((fixture.nativeElement.textContent as string)).toContain('حساب الأدمن مش بيشتري');
  });
});
