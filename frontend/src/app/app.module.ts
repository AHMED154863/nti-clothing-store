import { NgModule, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeArEg from '@angular/common/locales/ar-EG';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';

registerLocaleData(localeArEg, 'ar-EG');

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { TokenInterceptor } from './core/token.interceptor';

import { HeaderComponent } from './shared/header.component';
import { FooterComponent } from './shared/footer.component';
import { ProductCardComponent } from './shared/product-card.component';

import { HomeComponent } from './pages/home.component';
import { CategoryPageComponent } from './pages/category-page.component';
import { SubcategoryPageComponent } from './pages/subcategory-page.component';
import { ProductPageComponent } from './pages/product-page.component';
import { SearchPageComponent } from './pages/search-page.component';
import { CartPageComponent } from './pages/cart-page.component';
import { CheckoutPageComponent } from './pages/checkout-page.component';
import { OrdersPageComponent } from './pages/orders-page.component';
import { ProfilePageComponent } from './pages/profile-page.component';
import { LoginPageComponent } from './pages/login-page.component';
import { RegisterPageComponent } from './pages/register-page.component';
import { StaticPageComponent } from './pages/static-page.component';

import { AdminLayoutComponent } from './admin/admin-layout.component';
import { AdminDashboardComponent } from './admin/dashboard.component';
import { AdminProductsComponent } from './admin/products.component';
import { AdminProductFormComponent } from './admin/product-form.component';
import { AdminCategoriesComponent } from './admin/categories.component';
import { AdminOrdersComponent } from './admin/orders.component';
import { AdminMessagesComponent } from './admin/messages.component';
import { AdminContentComponent } from './admin/content.component';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    ProductCardComponent,
    HomeComponent,
    CategoryPageComponent,
    SubcategoryPageComponent,
    ProductPageComponent,
    SearchPageComponent,
    CartPageComponent,
    CheckoutPageComponent,
    OrdersPageComponent,
    ProfilePageComponent,
    LoginPageComponent,
    RegisterPageComponent,
    StaticPageComponent,
    AdminLayoutComponent,
    AdminDashboardComponent,
    AdminProductsComponent,
    AdminProductFormComponent,
    AdminCategoriesComponent,
    AdminOrdersComponent,
    AdminMessagesComponent,
    AdminContentComponent
  ],
  imports: [BrowserModule, CommonModule, FormsModule, HttpClientModule, AppRoutingModule],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: TokenInterceptor, multi: true },
    { provide: LOCALE_ID, useValue: 'ar-EG' }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
