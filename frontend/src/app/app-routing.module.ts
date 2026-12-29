import { NgModule } from '@angular/core';
import { Route, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { GuestGuard } from './core/guards/guest.guard';
import { RoleGuard } from './core/guards/role.guard';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { AgentLayoutComponent } from './layouts/agent-layout/agent-layout.component';
import { BuyerLayoutComponent } from './layouts/buyer-layout/buyer-layout.component';
import { NotFoundComponent } from './shared/components/not-found.component';
import { SellerLayoutComponent } from './layouts/seller-layout/seller-layout.component';

const common: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', data: { title: 'Dashboard' }, loadChildren: () => import('./features/dashboard/dashboard.module').then((m) => m.DashboardModule) },
  { path: 'site-visits', data: { title: 'Site visits' }, loadChildren: () => import('./features/site-visits/site-visits.module').then((m) => m.SiteVisitsModule) },
  { path: 'bookings', data: { title: 'Bookings' }, loadChildren: () => import('./features/bookings/bookings.module').then((m) => m.BookingsModule) },
  { path: 'notifications', data: { title: 'Notifications' }, loadChildren: () => import('./features/notifications/notifications.module').then((m) => m.NotificationsModule) },
  { path: 'profile', data: { title: 'My profile' }, loadChildren: () => import('./features/profile/profile.module').then((m) => m.ProfileModule) },
];
const leads = (title: string): Route => ({ path: 'leads', data: { title }, loadChildren: () => import('./features/leads/leads.module').then((m) => m.LeadsModule) });
const properties = (title: string): Route => ({ path: 'properties', data: { title }, loadChildren: () => import('./features/properties/properties.module').then((m) => m.PropertiesModule) });
const people = (path: string, title: string, role?: string): Route => ({ path, data: { title, role }, loadChildren: () => import('./features/users/users.module').then((m) => m.UsersModule) });
const sales: Routes = [
  { path: 'crm', data: { title: 'CRM pipeline' }, loadChildren: () => import('./features/crm/crm.module').then((m) => m.CrmModule) },
  { path: 'follow-ups', data: { title: 'Follow-ups' }, loadChildren: () => import('./features/follow-ups/follow-ups.module').then((m) => m.FollowUpsModule) },
];

const rentals = (title: string): Route => ({ path: 'rentals', data: { title }, loadChildren: () => import('./features/rentals/rentals.module').then((m) => m.RentalsModule) });
const upkeep: Routes = [
  { path: 'maintenance', data: { title: 'Maintenance' }, loadChildren: () => import('./features/maintenance/maintenance.module').then((m) => m.MaintenanceModule) },
  { path: 'documents', data: { title: 'Documents' }, loadChildren: () => import('./features/documents/documents.module').then((m) => m.DocumentsModule) },
  { path: 'reviews', data: { title: 'Reviews' }, loadChildren: () => import('./features/reviews/reviews.module').then((m) => m.ReviewsModule) },
];
const money: Routes = [
  { path: 'invoices', data: { title: 'Invoices' }, loadChildren: () => import('./features/invoices/invoices.module').then((m) => m.InvoicesModule) },
  { path: 'payments', data: { title: 'Payments' }, loadChildren: () => import('./features/payments/payments.module').then((m) => m.PaymentsModule) },
];
const insight: Routes = [
  { path: 'reports', data: { title: 'Reports' }, loadChildren: () => import('./features/reports/reports.module').then((m) => m.ReportsModule) },
  { path: 'valuation', data: { title: 'Valuation' }, loadChildren: () => import('./features/valuation/valuation.module').then((m) => m.ValuationModule) },
];
const tenants: Route = { path: 'tenants', data: { title: 'Tenants' }, loadChildren: () => import('./features/tenants/tenants.module').then((m) => m.TenantsModule) };
const commissions: Route = { path: 'commissions', data: { title: 'Commissions' }, loadChildren: () => import('./features/commissions/commissions.module').then((m) => m.CommissionsModule) };

/** Keeps the menu on screen when a signed-in user follows a bad link. Must come last. */
const missing: Route = { path: '**', component: NotFoundComponent, data: { title: 'Page not found' } };

const guards = [AuthGuard, RoleGuard];
const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/login' },
  { path: 'auth', canActivate: [GuestGuard], loadChildren: () => import('./features/auth/auth.module').then((m) => m.AuthModule) },
  {
    path: 'admin', component: AdminLayoutComponent, canActivate: guards, data: { role: 'ADMIN' },
    children: [
      ...common, ...sales, properties('Properties'), leads('Leads'), rentals('Rentals'), ...upkeep, ...money, ...insight, tenants, commissions,
      people('users', 'All users'), people('agents', 'Agents', 'AGENT'), people('buyers', 'Buyers', 'BUYER'), people('sellers', 'Sellers', 'SELLER'),
      { path: 'roles', data: { title: 'Roles' }, loadChildren: () => import('./features/roles/roles.module').then((m) => m.RolesModule) },
      { path: 'categories', data: { title: 'Categories' }, loadChildren: () => import('./features/categories/categories.module').then((m) => m.CategoriesModule) },
      missing,
    ],
  },
  { path: 'agent', component: AgentLayoutComponent, canActivate: guards, data: { role: 'AGENT' }, children: [...common, ...sales, properties('Properties'), leads('Leads'), rentals('Rentals'), ...upkeep, ...insight, commissions, missing] },
  {
    path: 'buyer', component: BuyerLayoutComponent, canActivate: guards, data: { role: 'BUYER' },
    children: [
      ...common, leads('My enquiries'), rentals('My rentals'), ...upkeep, ...money,
      { path: 'marketplace', data: { title: 'Browse properties' }, loadChildren: () => import('./features/marketplace/marketplace.module').then((m) => m.MarketplaceModule) },
      { path: 'compare', data: { title: 'Compare' }, loadChildren: () => import('./features/comparison/comparison.module').then((m) => m.ComparisonModule) },
      { path: 'wishlist', data: { title: 'Wishlist' }, loadChildren: () => import('./features/wishlist/wishlist.module').then((m) => m.WishlistModule) },
      missing,
    ],
  },
  { path: 'seller', component: SellerLayoutComponent, canActivate: guards, data: { role: 'SELLER' }, children: [...common, properties('My properties'), leads('Interested buyers'), rentals('Rentals'), ...upkeep, ...money, ...insight, tenants, missing] },
  { path: '**', component: NotFoundComponent, title: 'Page not found · REAL ESTATE' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
