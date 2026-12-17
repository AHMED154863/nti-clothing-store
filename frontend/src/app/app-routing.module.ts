import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard, AuthGuard } from './core/guards';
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

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'category/:slug', component: CategoryPageComponent },
  { path: 'shop/:slug', component: SubcategoryPageComponent },
  { path: 'product/:slug', component: ProductPageComponent },
  { path: 'search', component: SearchPageComponent },
  { path: 'cart', component: CartPageComponent },
  { path: 'checkout', component: CheckoutPageComponent },
  { path: 'orders', component: OrdersPageComponent, canActivate: [AuthGuard] },
  { path: 'profile', component: ProfilePageComponent, canActivate: [AuthGuard] },
  { path: 'login', component: LoginPageComponent },
  { path: 'register', component: RegisterPageComponent },
  { path: 'page/:key', component: StaticPageComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [AdminGuard],
    children: [
      { path: '', component: AdminDashboardComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'products/new', component: AdminProductFormComponent },
      { path: 'products/:slug/edit', component: AdminProductFormComponent },
      { path: 'categories', component: AdminCategoriesComponent },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'messages', component: AdminMessagesComponent },
      { path: 'content', component: AdminContentComponent }
    ]
  },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
