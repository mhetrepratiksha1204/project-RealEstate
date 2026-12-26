import { FollowUpType, LeadStage, RoleKey } from '../models';

export const LEAD_STAGES: LeadStage[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'SITE_VISIT', 'NEGOTIATION', 'CONVERTED', 'LOST'];
export const FOLLOW_UP_TYPES: FollowUpType[] = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];
export const FURNISHING = ['UNFURNISHED', 'SEMI_FURNISHED', 'FURNISHED'];
export const AMENITIES = [
  'Covered parking', 'Power backup', '24x7 security', 'Lift', 'Swimming pool', 'Private garden', 'Clubhouse', 'Gym', 'Cafeteria',
  'Fireplace', 'Road access', 'Water connection',
];
export const PAYMENT_METHODS = ['UPI', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'CASH'];
export const MAINTENANCE_CATEGORIES = ['PLUMBING', 'ELECTRICAL', 'APPLIANCE', 'STRUCTURAL', 'CLEANING', 'OTHER'];
export const DOCUMENT_TYPES = ['AGREEMENT', 'IDENTITY', 'PROPERTY_PAPER', 'RECEIPT', 'OTHER'];
/** Keep in step with the API's defaults in backend/src/constants. */
export const SALE_BOOKING_PERCENT = 1;
export const RENT_DEPOSIT_MONTHS = 2;
export const MAX_COMPARE = 4;

export const ROLE_HOME: Record<RoleKey, string> = { ADMIN: '/admin', AGENT: '/agent', BUYER: '/buyer', SELLER: '/seller' };

export interface NavItem { label: string; icon: string; path: string; permission?: string; heading?: string; exact?: boolean; }

const dashboard: NavItem = { label: 'Dashboard', icon: 'fa-chart-pie', path: 'dashboard' };
const visits: NavItem = { label: 'Site visits', icon: 'fa-calendar-days', path: 'site-visits', permission: 'visits:read' };
const bookings: NavItem = { label: 'Bookings', icon: 'fa-file-signature', path: 'bookings', permission: 'bookings:read' };
const pipeline: NavItem = { label: 'CRM pipeline', icon: 'fa-table-columns', path: 'crm', permission: 'leads:manage' };
const followUps: NavItem = { label: 'Follow-ups', icon: 'fa-phone', path: 'follow-ups', permission: 'leads:manage' };

const rentals: NavItem = { label: 'Rentals', icon: 'fa-key', path: 'rentals', permission: 'rentals:read', heading: 'Rentals' };
const tenants: NavItem = { label: 'Tenants', icon: 'fa-people-roof', path: 'tenants', permission: 'rentals:manage' };
const maintenance: NavItem = { label: 'Maintenance', icon: 'fa-screwdriver-wrench', path: 'maintenance', permission: 'maintenance:read' };
const invoices: NavItem = { label: 'Invoices', icon: 'fa-file-invoice', path: 'invoices', permission: 'payments:read', heading: 'Finance' };
const payments: NavItem = { label: 'Payments', icon: 'fa-indian-rupee-sign', path: 'payments', permission: 'payments:read' };
const commissions: NavItem = { label: 'Commissions', icon: 'fa-percent', path: 'commissions', permission: 'commissions:read' };
const documents: NavItem = { label: 'Documents', icon: 'fa-folder-open', path: 'documents', permission: 'documents:use' };
const reviews: NavItem = { label: 'Reviews', icon: 'fa-star', path: 'reviews', permission: 'reviews:read' };
const reports: NavItem = { label: 'Reports', icon: 'fa-chart-column', path: 'reports', permission: 'reports:read' };
const valuation: NavItem = { label: 'Valuation', icon: 'fa-calculator', path: 'valuation', permission: 'valuation:use' };
const insights: NavItem[] = [{ ...reports, heading: 'Insights' }, valuation, reviews, documents];

export const NAVIGATION: Record<RoleKey, NavItem[]> = {
  ADMIN: [
    dashboard,
    { label: 'Properties', icon: 'fa-building', path: 'properties', permission: 'properties:read', heading: 'Listings' },
    { label: 'Categories', icon: 'fa-tags', path: 'categories', permission: 'categories:manage' },
    { label: 'Leads', icon: 'fa-filter', path: 'leads', permission: 'leads:read', heading: 'Sales' },
    pipeline, followUps, visits, bookings,
    rentals, tenants, maintenance, invoices, payments, commissions, ...insights,
    { label: 'All users', icon: 'fa-users', path: 'users', permission: 'users:manage', heading: 'People' },
    { label: 'Agents', icon: 'fa-user-tie', path: 'agents', permission: 'users:manage' },
    { label: 'Buyers', icon: 'fa-user', path: 'buyers', permission: 'users:manage' },
    { label: 'Sellers', icon: 'fa-user-tag', path: 'sellers', permission: 'users:manage' },
    { label: 'Roles', icon: 'fa-user-shield', path: 'roles', permission: 'roles:manage' },
  ],
  AGENT: [
    dashboard,
    { label: 'Properties', icon: 'fa-building', path: 'properties', permission: 'properties:read', heading: 'Listings' },
    { label: 'Leads', icon: 'fa-filter', path: 'leads', permission: 'leads:read', heading: 'Sales' },
    pipeline, followUps, visits, bookings,
    rentals, maintenance, { ...commissions, heading: 'Finance' }, ...insights,
  ],
  BUYER: [
    dashboard,
    { label: 'Browse properties', icon: 'fa-magnifying-glass', path: 'marketplace', permission: 'marketplace:browse', heading: 'Find a home' },
    { label: 'Compare', icon: 'fa-code-compare', path: 'compare', permission: 'marketplace:browse' },
    { label: 'Wishlist', icon: 'fa-heart', path: 'wishlist', permission: 'wishlist:use' },
    { label: 'My enquiries', icon: 'fa-paper-plane', path: 'leads', permission: 'leads:read', heading: 'My activity' },
    visits, bookings, reviews,
    { ...rentals, label: 'My rentals', heading: 'My home' }, maintenance, invoices, payments, documents,
  ],
  SELLER: [
    dashboard,
    { label: 'My properties', icon: 'fa-building', path: 'properties', permission: 'properties:read', heading: 'Listings', exact: true },
    { label: 'Add property', icon: 'fa-plus', path: 'properties/new', permission: 'properties:write' },
    { label: 'Interested buyers', icon: 'fa-user-group', path: 'leads', permission: 'leads:read', heading: 'Sales' },
    visits, bookings, rentals, tenants, maintenance, invoices, payments, ...insights,
  ],
};
