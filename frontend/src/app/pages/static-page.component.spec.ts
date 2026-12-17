import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { StaticPageComponent } from './static-page.component';

describe('StaticPageComponent', () => {
  let fixture: ComponentFixture<StaticPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StaticPageComponent],
      // the templates reference the app's own elements (app-header, router-outlet, ...),
      // so unknown elements are ignored here: this spec is a creation smoke test
      imports: [HttpClientTestingModule, RouterTestingModule, FormsModule, ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(StaticPageComponent);
    fixture.detectChanges();
  });

  it('creates the component', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders without throwing', () => {
    expect(fixture.nativeElement).toBeTruthy();
  });
});
