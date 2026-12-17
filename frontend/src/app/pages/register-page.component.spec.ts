import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RegisterPageComponent } from './register-page.component';
describe('RegisterPageComponent', () => {
  let fixture: ComponentFixture<RegisterPageComponent>;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [RegisterPageComponent],
      imports: [HttpClientTestingModule, RouterTestingModule, FormsModule, ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
    fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();
  });
  it('creates the component', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
  it('renders without throwing', () => {
    expect(fixture.nativeElement).toBeTruthy();
  });
});
