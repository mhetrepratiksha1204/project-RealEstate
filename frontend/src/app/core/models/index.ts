export type RoleKey = 'ADMIN' | 'AGENT' | 'BUYER' | 'SELLER';
export type ListingType = 'SALE' | 'RENT';
export type ApprovalStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type Availability = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'RENTED';
export type LeadStage = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'SITE_VISIT' | 'NEGOTIATION' | 'CONVERTED' | 'LOST';
export type FollowUpType = 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
export type VisitStatus = 'REQUESTED' | 'CONFIRMED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
export type InvoiceStatus = 'DUE' | 'PAID' | 'VOID' | 'REFUNDED';
export type PaymentStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'REFUNDED';
export type MaintenanceStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

export interface PageMeta { page: number; limit: number; total: number; pages: number; unread?: number; totals?: Record<string, number>; }
export interface Page<T> { items: T[]; meta: PageMeta; }
export interface ApiResponse<T> { success: boolean; data: T; meta?: PageMeta; }
export interface AppError { status: number; message: string; errors?: { field: string; message: string }[]; }
export type Query = Record<string, string | number | boolean | null | undefined>;

export interface Role { id: string; key: RoleKey; name: string; description: string; permissions: string[]; userCount?: number; }
export interface Profile {
  preferredCity?: string; budgetMax?: number; companyName?: string; address?: string;
  licenseNo?: string; city?: string; experienceYears?: number; commissionRate?: number;
}
export interface User {
  id: string; name: string; email: string; phone: string; role: Role; isActive: boolean;
  lastLoginAt?: string; createdAt: string; profile: Profile | null;
}
export interface Contact { id: string; name: string; email: string; phone: string; }
export interface Session { token: string; user: User; }

export interface Category {
  id: string; name: string; description: string; icon: string; isResidential: boolean; isActive: boolean; propertyCount?: number;
}
export interface PropertyImage { id: string; url: string; isCover: boolean; }
export interface Address { line: string; locality: string; city: string; state: string; pincode: string; }
export interface Highlight { label: string; value: string; }
export interface Property {
  id: string; title: string; description: string; category: Category; listingType: ListingType; price: number; areaSqft: number;
  bedrooms: number; bathrooms: number; furnishing: string; address: Address; amenities: string[]; highlights: Highlight[];
  approvalStatus: ApprovalStatus; rejectionReason: string; availability: Availability; owner?: Contact; agent?: Contact;
  images: PropertyImage[]; views: number; createdAt: string;
}
export type PropertySummary = Pick<Property, 'id' | 'title' | 'price' | 'listingType' | 'address' | 'availability' | 'images'>;
export interface PropertyDetail { property: Property; similar: Property[]; lead: { id: string; stage: LeadStage } | null; reviews: ListingReviews; }
export interface FilterOptions { cities: string[]; amenities: string[]; categories: Category[]; }

export interface Lead {
  id: string; property: PropertySummary; buyer: Contact; agent?: Contact; message: string; phone: string; stage: LeadStage;
  lostReason: string; history: { stage: LeadStage; at: string; by?: { name: string } }[]; createdAt: string; updatedAt: string;
}
export interface FollowUp<L = string> {
  id: string; lead: L; agent: { id: string; name: string }; type: FollowUpType; notes: string; dueAt?: string; completedAt?: string; createdAt: string;
}
export interface SiteVisit {
  id: string; property: PropertySummary; buyer: Contact; agent?: Contact; scheduledAt: string; status: VisitStatus; buyerNote: string; agentNote: string;
}
export interface Booking {
  id: string; reference: string; property: PropertySummary; buyer: Contact; agent?: Contact; offerAmount: number; moveInDate?: string;
  note: string; status: BookingStatus; decisionReason: string; createdAt: string;
  invoice?: { id: string; number: string; status: InvoiceStatus; total: number };
}
export interface LeadDetail { lead: Lead; followUps: FollowUp[]; visits: SiteVisit[]; bookings: Booking[]; }
export interface PipelineColumn { stage: LeadStage; total: number; leads: Lead[]; }

export interface AppNotification { id: string; title: string; message: string; link: string; icon: string; readAt?: string; createdAt: string; }
export interface DashboardCard { label: string; value: number; icon: string; link: string; format: 'number' | 'money'; }
export interface DashboardData {
  cards: DashboardCard[];
  tasks: { label: string; count: number; link: string; params: Record<string, string> }[];
  stages?: { stage: LeadStage; total: number }[];
  enquiries?: { month: string; total: number }[];
  properties?: Property[];
  visits?: SiteVisit[];
  activity: AppNotification[];
}

interface Parties { property: PropertySummary; buyer: Contact; owner: Contact; agent?: Contact; }
export interface TenantDetails { occupants: number; occupation: string; emergencyName: string; emergencyPhone: string; }
export interface Rental extends Parties {
  id: string; reference: string; booking: string; tenant: TenantDetails & { id: string }; startDate: string; endDate: string; termMonths: number;
  monthlyRent: number; deposit: number; terms: string; status: 'ACTIVE' | 'ENDED'; endedAt?: string; endReason: string;
}
export interface Tenant extends TenantDetails {
  id: string; user: Contact; owner: { id: string; name: string };
  rentals: { id: string; reference: string; status: 'ACTIVE' | 'ENDED'; monthlyRent: number; endDate: string; property: { id: string; title: string } }[];
}
export interface MaintenanceRequest extends Parties {
  id: string; reference: string; rental: string; title: string; description: string; category: string; priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: MaintenanceStatus; updates: { status: MaintenanceStatus; note: string; at: string; by?: { name: string } }[]; createdAt: string;
}
export interface Invoice<P = PropertySummary> {
  id: string; number: string; type: 'BOOKING' | 'RENT'; property: P; buyer: Contact; owner: Contact; agent?: Contact;
  booking?: { id: string; reference: string }; rental?: { id: string; reference: string };
  items: { label: string; amount: number }[]; total: number; dueDate: string; status: InvoiceStatus; overdue: boolean; paidAt?: string; createdAt: string;
}
export interface Payment extends Parties {
  id: string; reference: string; invoice: { id: string; number: string; type: string }; amount: number; method: string; transactionRef: string;
  paidOn: string; status: PaymentStatus; rejectionReason: string; recordedBy: { name: string } | string;
}
export interface Commission extends Parties {
  id: string; booking: { reference: string }; baseAmount: number; rate: number; amount: number; status: 'PENDING' | 'PAID'; paidAt?: string; createdAt: string;
}
export interface MonthTotal { month: string; total: number; }
export interface NamedTotal { name: string; total: number; }
export interface RentalSummary {
  occupied: number; vacant: number; collected: number; outstanding: number; overdue: number; openMaintenance: number; income: MonthTotal[]; upcoming: Invoice[];
}
export interface RentalDetail { rental: Rental; invoices: Invoice<string>[]; maintenance: MaintenanceRequest[]; }
export interface AppDocument {
  id: string; title: string; type: string; fileName: string; mimeType: string; size: number; shared: boolean; createdAt: string;
  uploadedBy: { id: string; name: string }; property?: { id: string; title: string }; rental?: { id: string; reference: string };
}
export interface DocumentTargets { rentals: { id: string; reference: string; property: { title: string } }[]; properties: { id: string; title: string }[]; }
export interface Review extends Parties { id: string; rating: number; agentRating?: number; comment: string; hidden: boolean; createdAt: string; }
export interface ListingReviews {
  average: number; count: number; agent: { average: number; count: number };
  items: { id: string; rating: number; comment: string; createdAt: string; author: string }[];
}
export interface Valuation {
  basis: 'CITY_AND_BEDROOMS' | 'CITY' | 'ALL_CITIES' | 'NOT_ENOUGH_DATA'; count: number; low?: number; estimate?: number; high?: number; ratePerSqft?: number; comparables: Property[];
}
export interface Report {
  from: string; to: string;
  properties: { approval: NamedTotal[]; categories: NamedTotal[] };
  leads: { stages: NamedTotal[]; agents: { name: string; leads: number; converted: number; lost: number }[]; monthly: MonthTotal[] };
  bookings: { status: NamedTotal[]; monthly: MonthTotal[] };
  rentals: { active: number; ended: number };
  payments: { invoices: NamedTotal[]; monthly: MonthTotal[]; methods: NamedTotal[] } | null;
}
