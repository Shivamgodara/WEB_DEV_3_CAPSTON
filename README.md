# WEB_DEV_3_CAPSTON

# EventEase – Event Management and Booking System

A full-stack MERN (MongoDB Atlas, Express.js, React.js, Node.js) web application built as a **Web Development 3 College Capstone Project**. EventEase provides role-based workspaces for **Administrators**, **Organizers**, and **Participants** with atomic seat inventory management, event moderation, file uploads, and analytics dashboards.

---

## A. Problem Statement

Managing campus summits, workshops, cultural festivals, and community conferences often relies on disconnected tools—static registration forms, manual spreadsheets for capacity tracking, and unmoderated event listings. This fragmentation causes three critical issues:
1. **Overbooking & Inventory Drift:** Concurrent ticket registrations exceed venue capacity when seat counts are not updated atomically.
2. **Lack of Governance:** Unverified organizers can publish incomplete or inappropriate listings without administrative review.
3. **Opaque Booking Records:** Attendees lack a centralized place to retrieve verifiable booking IDs, view schedules, or cancel eligible tickets so seats return to inventory.

---

## B. Solution and Technology Stack

**EventEase** unifies discovery, moderation, capacity control, and reporting inside a structured MVC web application:

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js (v22), Express.js (MVC Architecture), Morgan (HTTP request logging), CORS, Multer (multipart image uploads)
- **Database & ODM:** MongoDB Atlas + Mongoose (atomic conditional updates & partial unique indexes)
- **Security & Auth:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs` password hashing, HTTP-only session cookies + Bearer authorization, CSRF origin verification, path-confined Node.js `fs` utilities

---

## C. How to Run the Application

### Prerequisites
- Node.js `v20+` (tested on `v22.23.5`)
- A MongoDB Atlas cluster connection string (`MONGODB_URI`)

### Installation & Setup

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` (or configure secrets in your hosting environment):
   ```env
   MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/eventease?retryWrites=true&w=majority"
   APP_URL="http://localhost:3000"
   ADMIN_SETUP_KEY=""
   ```
   *(Optional: set `JWT_SECRET` in production; if omitted, the server generates an ephemeral cryptographically random key in memory).*

3. **Run in development mode (Express + Vite middleware on port 3000):**
   ```bash
   npm run dev
   ```

4. **Build and run in production mode:**
   ```bash
   npm run build
   npm start
   ```

5. **Claim the initial Admin account:**
   Navigate to `/register?mode=admin` on first launch (when zero admin accounts exist in MongoDB) to bootstrap the platform administrator account.

---

## D. Actors and User Roles

| Role | Capabilities & Responsibilities |
| :--- | :--- |
| **Admin** | Moderates submitted events (`approved` / `rejected`), deletes inappropriate events, views all users, views all platform bookings, inspects Recharts analytics, and reads server activity audit logs. |
| **Organizer** | Maintains an organization profile, creates/edits/deletes own events, uploads event banners via Multer, sets dates/times/pricing/capacity, views confirmed attendee rosters, and tracks sales charts. |
| **Participant** | Searches and filters approved events by keyword, category, and city; books tickets via the clearly labelled Demo Booking Flow; receives a unique `EVT-YYYY-XXXXXX` booking ID; views printable passes; cancels eligible bookings. |

---

## E. Actor-wise API Documentation

- **Public (Unauthenticated):** `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/admin-status`, `POST /api/auth/bootstrap-admin`, `GET /api/events`, `GET /api/events/:id`, `POST /api/contact`
- **Authenticated (Any Role):** `GET /api/auth/me`, `GET /api/bookings/my-bookings`, `GET /api/bookings/:id`, `PUT /api/bookings/:id/cancel`
- **Participant / Admin:** `POST /api/bookings`
- **Organizer / Admin:** `GET /api/organizers/profile`, `PUT /api/organizers/profile`, `GET /api/organizers/stats`, `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `GET /api/bookings/organizer`
- **Admin Only:** `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/events`, `GET /api/admin/bookings`, `PUT /api/admin/events/:id/approval`, `DELETE /api/admin/events/:id`

---

## F. Complete API Endpoint Reference

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Check Express server and MongoDB Atlas status | Public |
| `POST` | `/api/auth/register` | Register a Participant or Organizer account | Public |
| `POST` | `/api/auth/login` | Authenticate user and issue JWT + session cookie | Public |
| `POST` | `/api/auth/logout` | Clear HTTP-only session cookie | Public |
| `GET` | `/api/auth/me` | Retrieve current authenticated user profile | Bearer / Cookie |
| `GET` | `/api/auth/admin-status` | Check whether initial Admin has been claimed | Public |
| `POST` | `/api/auth/bootstrap-admin` | One-time initial Admin account creation | Public (Locks after 1st Admin) |
| `POST` | `/api/events` | Create a new event (supports Multer file upload) | Organizer / Admin |
| `GET` | `/api/events` | List approved events with search/category/location filters | Optional Auth |
| `GET` | `/api/events/:id` | Get full details of a single event | Optional Auth |
| `PUT` | `/api/events/:id` | Update own event (ownership verified) | Organizer / Admin |
| `DELETE` | `/api/events/:id` | Delete own event & clean up uploaded image | Organizer / Admin |
| `POST` | `/api/bookings` | Book seats atomically and issue `EVT-...` booking ID | Participant / Admin |
| `GET` | `/api/bookings/my-bookings` | Get booking history for current user | Authenticated |
| `GET` | `/api/bookings/organizer` | List attendee bookings for organizer's events | Organizer / Admin |
| `GET` | `/api/bookings/:id` | Get single booking (participant, event owner, or admin) | Authenticated |
| `PUT` | `/api/bookings/:id/cancel` | Cancel eligible booking & restore seats atomically | Authenticated (Owner / Admin) |
| `GET` | `/api/organizers/profile` | Fetch current organizer's profile | Organizer / Admin |
| `PUT` | `/api/organizers/profile` | Create or update organizer profile | Organizer / Admin |
| `GET` | `/api/organizers/stats` | Get organizer KPI totals and Recharts event series | Organizer / Admin |
| `GET` | `/api/admin/dashboard` | Get platform KPIs, category/monthly charts & audit logs | Admin |
| `GET` | `/api/admin/users` | List all registered users | Admin |
| `GET` | `/api/admin/events` | List all events across all statuses | Admin |
| `GET` | `/api/admin/bookings` | List all bookings across the platform | Admin |
| `PUT` | `/api/admin/events/:id/approval` | Approve or reject a submitted event | Admin |
| `DELETE` | `/api/admin/events/:id` | Force delete any inappropriate event | Admin |
| `POST` | `/api/contact` | Persist contact inquiry in MongoDB and audit log | Public |

---

## G. Authentication Requirements

Protected endpoints validate a JWT sent either in the `Authorization: Bearer <token>` header or via the `HttpOnly` `eventease_token` cookie.
- Client-side React state stores the Bearer token strictly **in memory** (`src/services/api.ts`), never in `localStorage` or `sessionStorage`.
- Cookie-authenticated state-changing requests (`POST`, `PUT`, `DELETE`) additionally enforce matching `Origin` or `X-Requested-With: XMLHttpRequest` headers.

---

## H. JSON Request Examples

### 1. Register (`POST /api/auth/register`)
```json
{
  "name": "Maya Lin",
  "email": "maya@example.com",
  "password": "securePassword123",
  "role": "organizer",
  "organizationName": "Pacific Tech Guild",
  "city": "Seattle, WA"
}
```

### 2. Create Event (`POST /api/events` — JSON or `multipart/form-data`)
```json
{
  "title": "Distributed Systems Symposium 2026",
  "description": "Full-day technical conference covering consensus protocols and fault-tolerant storage.",
  "category": "Technology",
  "location": "Bell Harbor Center, Seattle",
  "eventDate": "2026-12-18",
  "startTime": "09:30",
  "endTime": "17:00",
  "ticketPrice": 75,
  "totalSeats": 180
}
```

### 3. Book Event Tickets (`POST /api/bookings`)
```json
{
  "eventId": "674c1f0a9b2e4c0012ab3456",
  "quantity": 2,
  "attendeeName": "Alex Rivera",
  "attendeeEmail": "alex@example.com",
  "paymentMode": "demo_card"
}
```

### 4. Admin Event Approval (`PUT /api/admin/events/:id/approval`)
```json
{
  "status": "approved"
}
```

---

## I. JSON Response Examples

### 1. Login Response (`200 OK`)
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "674c1d9e9b2e4c0012ab1001",
    "name": "Alex Rivera",
    "email": "alex@example.com",
    "role": "participant",
    "phone": ""
  }
}
```

### 2. Booking Confirmation (`201 Created`)
```json
{
  "success": true,
  "booking": {
    "_id": "674c21aa9b2e4c0012ab9001",
    "bookingId": "EVT-2026-A4F91C",
    "quantity": 2,
    "totalAmount": 150,
    "bookingStatus": "confirmed",
    "paymentMode": "demo_card",
    "attendeeName": "Alex Rivera",
    "attendeeEmail": "alex@example.com"
  }
}
```

### 3. Over-Capacity Error (`400 Bad Request`)
```json
{
  "success": false,
  "message": "Only 1 seat(s) remaining for this event."
}
```

---

## J. Database Collections

1. **`users`** — `name`, `email` (unique), `password` (bcrypt hash), `role` (`admin` | `organizer` | `participant`), `phone`, `createdAt`, `updatedAt`
2. **`organizers`** — `userId` (ref `User`, unique), `organizationName`, `bio`, `website`, `contactEmail`, `contactPhone`, `city`, `verified`
3. **`events`** — `organizerId` (ref `User`), `organizerProfileId` (ref `Organizer`), `title`, `description`, `category`, `location`, `eventDate`, `startTime`, `endTime`, `ticketPrice`, `totalSeats`, `availableSeats`, `eventImage`, `status` (`pending` | `approved` | `rejected` | `cancelled` | `completed`)
4. **`bookings`** — `participantId` (ref `User`), `eventId` (ref `Event`), `bookingId` (unique), `quantity`, `totalAmount`, `bookingStatus` (`confirmed` | `cancelled`), `bookingDate`, `attendeeName`, `attendeeEmail`, `paymentMode`
5. **`contactmessages`** — `name`, `email`, `subject`, `message`, `createdAt`

---

## K. Folder Structure

```text
├── server.ts                       # Express app bootstrap & Vite middleware integration
├── server/
│   ├── config/db.ts                # MongoDB Atlas connection manager
│   ├── controllers/                # MVC controllers (auth, event, booking, organizer, admin, contact)
│   ├── middleware/                 # Auth, RBAC, Multer upload, and central error handling
│   ├── models/                     # Mongoose schemas (User, Organizer, Event, Booking, ContactMessage)
│   ├── routes/                     # Express Router definitions
│   └── utils/                      # Node.js fs helpers, audit logger, JWT utilities
├── src/
│   ├── assets/images/              # Curated event & venue photography
│   ├── components/                 # Navbar, Footer, EventCard, EventImage, BookingPassModal, ProtectedRoute
│   ├── constants/                  # Categories, presets, and formatters
│   ├── context/AuthContext.tsx     # In-memory JWT & session context
│   ├── pages/                      # Home, Browse, Details, About, Contact, Login, Register, Dashboards
│   ├── services/api.ts             # Axios client with Bearer interceptor
│   └── types/index.ts              # Shared TypeScript types
├── .env.example                    # Environment variable template
├── package.json                    # Scripts and dependencies
└── README.md                       # Project documentation
```

---

## L. Security Implementation

- **Password Hashing:** `bcryptjs` with per-password random salt (`genSalt(10)`).
- **Atomic Seat Reservation:** `Event.findOneAndUpdate({ _id, status: 'approved', availableSeats: { $gte: quantity } }, { $inc: { availableSeats: -quantity } })` with automatic seat rollback if booking creation fails.
- **Duplicate Prevention:** Partial unique MongoDB index on `{ participantId: 1, eventId: 1 }` where `bookingStatus === 'confirmed'`.
- **Ownership & RBAC Enforcement:** Controllers verify `organizerId` or `participantId` matches `req.user.id` (or `admin` role) before updating, viewing private passes, cancelling, or deleting records.
- **NoSQL Injection & Regex Escaping:** Query inputs are type-checked and regex-escaped prior to Mongoose `$regex` matching.
- **File Confinement & Cleanup:** `path.resolve` checks prevent path traversal when saving receipts or deleting replaced event images via `fs.unlink`.
- **Privilege Escalation Guard:** Public `/api/auth/register` strictly restricts roles to `participant` and `organizer`.

---

## M. Testing Instructions

1. **Type-check & Production Build Verification:**
   ```bash
   npm run lint
   npm run build
   ```
2. **End-to-End Manual Workflow Check:**
   - Start server with `MONGODB_URI` configured (`npm run dev`).
   - Claim initial Admin at `/register?mode=admin`.
   - Register an Organizer at `/register`, complete Organizer Profile, and create an event with an uploaded image at `/create-event`.
   - Sign in as Admin (`/login`), inspect `/dashboard/admin`, and click **Approve** on the pending event.
   - Register a Participant, search/filter the event at `/events`, open `/events/:id`, and complete the **Demo Booking Flow**. Verify `availableSeats` decrements and the `EVT-YYYY-XXXXXX` pass modal appears.
   - Attempt a duplicate booking for the same event to verify the `409 Conflict` duplicate guard.
   - Visit `/my-bookings` and click **Cancel** to verify `availableSeats` increments back atomically.

---

## N. Screenshots

Screenshots of the live UI (Home hero, Browse Events grid, Event Details & Demo Checkout, Organizer Analytics, and Admin Moderation Console) can be captured from `http://localhost:3000` after running `npm run dev` and stored in `docs/screenshots/`.

---

## O. Future Enhancements

- Automated email pass delivery (PDF/ICS calendar invites) via SMTP or transactional email APIs.
- QR code scanner check-in mode for organizers at venue entrances.
- Waitlist notifications when cancelled bookings restore seats to sold-out events.
- Multi-tier ticket types (Early Bird, VIP, Student) per event.
