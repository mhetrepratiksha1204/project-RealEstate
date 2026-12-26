# EstatePro

Real estate marketplace, CRM and property management platform with four roles: Admin, Agent, Buyer and Seller.

**Stack:** Angular 14 (NgModules, lazy loading), Bootstrap 4.6, RxJS, Chart.js · Node.js, Express, JWT · MongoDB, Mongoose

## Run it

Needs Node 20.19 or later. Use three terminals.

```bash
# 1. Database (skip if MONGODB_URI in backend/.env points at your own MongoDB or Atlas)
cd backend && npm install
npm run db            # real mongod, downloaded on first run, data kept in backend/.data

# 2. API on http://localhost:5000
cd backend
cp .env.example .env  # first time only: set JWT_SECRET and SEED_PASSWORD
npm run seed          # first time only: demo data (add `-- --reset` to erase and start over)
npm run dev

# 3. Web app on http://localhost:4200
cd frontend && npm install && npm start
```

Demo accounts are `admin@`, `agent@`, `seller@` and `buyer@estatepro.test`. They share the `SEED_PASSWORD` from `backend/.env`.

Run the API tests with `cd backend && npm test`. They use their own temporary database.

## How the core flow works

1. A seller or agent saves a draft, adds photos and submits it. An admin approves it, or rejects it with a reason.
2. A buyer searches, saves and compares listings, then asks a question, requests a visit or requests a booking. Each of these opens a lead.
3. The lead goes to the property's agent. If there is none, it waits in the admin's unassigned list.
4. The agent logs calls, sets reminders and handles visits. The lead's stage moves forward on its own as visits and bookings happen.
5. The owner or an admin approves a booking. This reserves the property and sends the buyer an invoice: 1% of a sale price or two months' rent by default, and the approver can change the amount.
6. The buyer pays the owner directly and records the payment. The owner verifies it, or rejects it with a reason. **No money moves through EstatePro; there is no payment gateway.**
7. Once the invoice is paid, the booking can be confirmed. The property is marked sold or rented, the agent earns a commission and competing requests are rejected.
8. For a rental, the owner then creates the agreement. Rent is invoiced monthly, the tenant can report maintenance problems, and the agreement can be renewed or ended.

Rules worth knowing:

- Editing a live listing sends it back for approval.
- A database index allows only one approved or confirmed booking per property, so two simultaneous approvals cannot both succeed.
- Cancelling a paid booking marks its payment as refunded. The owner returns the money outside the app.
- Rental commission is the agent's rate applied to twelve months of rent.
- Rent is due each month on the day the agreement started. Its invoice is raised seven days before.
- The API process checks every five minutes for rent to invoice, follow-ups due, overdue invoices and agreements about to end.
- Uploaded documents are stored in `backend/private` and only served to people allowed to see them.
- A valuation is the median asking price per square foot of similar listings. It needs at least three.
- Reports group months by `REPORT_TIMEZONE` in `backend/.env` (default `Asia/Kolkata`).
- Role permissions live in the database and are checked on every request. Records are also limited to the people involved.
- Logging out, changing a password or deactivating an account cancels existing tokens.

## Layout

```
backend/src    routes → middlewares → controllers → services → models
frontend/src/app
  core/        guards, interceptor, API services, models, navigation
  shared/      components, pipes, directives, validators, PagedList base class
  layouts/     shared shell plus one layout per role
  features/    one lazy-loaded module per feature
```

## Status

All planned modules are built. The app has not been deployed. Before hosting it, set a new `JWT_SECRET`, point `MONGODB_URI` at a real database, and keep `backend/uploads` and `backend/private` on storage that survives restarts.

Stock photos in `backend/scripts/seed-images` come from Unsplash.
