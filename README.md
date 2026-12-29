# REAL ESTATE

Real estate marketplace, CRM and property management platform with four roles: Admin, Agent, Buyer and Seller.

**Stack:** Angular 14 (NgModules, lazy loading), Bootstrap 4.6, RxJS, Chart.js · Node.js, Express, JWT · MongoDB, Mongoose

## Run it

Needs Node 20.19 or later. From this folder:

```bash
npm run setup         # first time only: installs everything
cp backend/.env.example backend/.env   # first time only: set JWT_SECRET and SEED_PASSWORD
npm run dev           # starts the database, API and web app, then prints the address
npm run seed          # first time only, in a second terminal while `npm run dev` runs: demo data
```

Open http://localhost:4200. `npm run seed -- --reset` erases the data and starts over. The local database is a real MongoDB, downloaded on first use and kept in `backend/.data`; it is skipped when `MONGODB_URI` points somewhere else.

Demo accounts are `admin@`, `agent@`, `seller@` and `buyer@estatepro.test`. They share the `SEED_PASSWORD` from `backend/.env`.

## Test it

`npm test` runs every check. The browser tests need Google Chrome or Microsoft Edge. GitHub runs the same command on each push to `main`.

| Command | Covers |
| --- | --- |
| `npm run test:api` | Business rules, permissions for each role, validation and uploads, on a throwaway database |
| `npm run test:web` | Angular services, guards, pipes, validators and components |
| `npm run test:e2e` | The production build in a real browser: a sale and a rental from start to finish, and every page for every role at four screen sizes |

## How the core flow works

1. A seller or agent saves a draft, adds photos and submits it. An admin approves it, or rejects it with a reason.
2. A buyer searches, saves and compares listings, then asks a question, requests a visit or requests a booking. Each of these opens a lead.
3. The lead goes to the property's agent. If there is none, it waits in the admin's unassigned list.
4. The agent logs calls, sets reminders and handles visits. The lead's stage moves forward on its own as visits and bookings happen.
5. The owner or an admin approves a booking. This reserves the property and sends the buyer an invoice: 1% of a sale price or two months' rent by default, and the approver can change the amount.
6. The buyer pays the owner directly and records the payment. The owner verifies it, or rejects it with a reason. **No money moves through REAL ESTATE; there is no payment gateway.**
7. Once the invoice is paid, the booking can be confirmed. The property is marked sold or rented, the agent earns a commission and competing requests are rejected.
8. For a rental, the owner then creates the agreement. Rent is invoiced monthly, the tenant can report maintenance problems, and the agreement can be renewed or ended.

Rules worth knowing:

- Editing a live listing sends it back for approval.
- A database index allows only one approved or confirmed booking per property, so two simultaneous approvals cannot both succeed.
- Cancelling a paid booking marks its payment as refunded. The owner returns the money outside the app.
- Rental commission is the agent's rate applied to twelve months of rent.
- Rent is due each month on the day the agreement started. Its invoice is raised seven days before.
- The API checks every five minutes (on Vercel: when someone uses the site, at most every five minutes) for rent to invoice, follow-ups due, overdue invoices and agreements about to end.
- Uploaded documents are only served to people allowed to see them.
- A valuation is the median asking price per square foot of similar listings. It needs at least three.
- Reports group months by `REPORT_TIMEZONE` in `backend/.env` (default `Asia/Kolkata`).
- Role permissions live in the database and are checked on every request. Records are also limited to the people involved.
- Logging out, changing a password or deactivating an account cancels existing tokens.

## Layout

```
backend/src    routes (one file per area) → middlewares → controllers → services → models
frontend/src/app
  core/        guards, interceptor, API services, models, navigation
  shared/      components, pipes, directives, validators, PagedList base class
  layouts/     shared shell plus one layout per role
  features/    one lazy-loaded module per feature
e2e/           browser tests and the server they run against
scripts/       npm run dev and npm test
```

## Status

All planned modules are built.

## Deploy

The web app runs on Vercel, the API runs in Docker on Render, and the database is MongoDB Atlas. Each push to `main` updates the web app; a push that changes `backend/` also updates the API.

| Part | Address |
| --- | --- |
| Web app | https://project-real-estate-bice.vercel.app |
| API | https://project-realestate-api-sr5n.onrender.com |

To set it up from the start:

1. **Database:** create a MongoDB Atlas cluster, allow the API's network addresses to reach it, and copy its connection string with `/estatepro` as the database name.
2. **API:** in Render choose New > Blueprint and pick this repository. `render.yaml` builds `backend/Dockerfile`; Render asks for `MONGODB_URI` and generates `JWT_SECRET`. `/api/health` answers `ok` when it works.
3. **Demo data:** from your own computer, run `npm run seed` in `backend` with `MONGODB_URI` and `SEED_PASSWORD` set for the hosted database.
4. **Web app:** create a Vercel project with Root Directory `frontend`. Put the API's address in `frontend/src/environments/environment.prod.ts` and in both places in `frontend/vercel.json`. If the web app's own address changes, set `CLIENT_ORIGIN` on the API.

The full project documentation is in `docs/REAL-ESTATE-Documentation.pdf`.

Uploaded files are stored in MongoDB; the server's disk is only a cache. Vercel accepts requests up to 4.5 MB, so files are limited to 4 MB.

Stock photos in `backend/scripts/seed-images` come from Unsplash.
