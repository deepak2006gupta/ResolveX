# ResolveX

ResolveX is a full-stack support ticket management app for customers, support agents, and administrators. Customers can report and follow issues; agents can triage and respond; administrators can assign work and review team performance.

## Features

- Email/password authentication with bcrypt-hashed credentials and JWT sessions.
- Role-based access for customer, agent, and administrator workflows.
- Ticket creation with subject, description, category, and priority.
- Ticket assignment, lifecycle updates, internal or public comments, and activity history.
- Search, status and priority filters, sort order, and pagination.
- Live ticket and comment updates with Socket.IO rooms and access-checked membership.
- Operational dashboard with open/overdue counts, resolution rate, workload, and recent activity.
- Validation, rate limiting, security headers, ownership checks, and consistent API errors.

## Project documents

- [Product requirements and workflows](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture and API reference](docs/ARCHITECTURE_AND_API.md)
- [Test plan and verification record](docs/TEST_PLAN.md)
- [Local operations and deployment guide](docs/OPERATIONS_AND_DEPLOYMENT.md)
- [Security controls and limitations](docs/SECURITY_AND_LIMITATIONS.md)
- [Code0 activity log](docs/CODE0_ACTIVITY_LOG.md)
- [Assessment submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Assessment submission brief and email draft](docs/ASSESSMENT_SUBMISSION.md)

## Technology and architecture

- **Frontend:** React 18, Vite, React Router, Axios, Socket.IO client, Lucide icons, responsive CSS.
- **Backend:** Node.js, Express, Mongoose, Zod, JWT, bcrypt, Socket.IO.
- **Data:** MongoDB collections for users and tickets; comments and activity are embedded in tickets.

```text
React browser app ── REST (JWT) ── Express API ── Mongoose ── MongoDB
        │                                 │
        └──── Socket.IO (JWT + rooms) ────┘
```

## Requirements

- Node.js 20 or newer and npm.
- MongoDB 6 or newer, local or hosted.

## Setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`. `CLIENT_URL` should match the browser origin. `DEMO_PASSWORD` controls the seeded demo accounts.
2. Install dependencies from the repository root:

   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

3. Create demo users and sample tickets:

   ```bash
   npm run seed
   ```

4. Start the API and frontend:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173).

The seed script is safe to rerun: it upserts the demo users and replaces only the sample tickets carrying its `seedKey` marker.

## Demo accounts

All accounts use `DEMO_PASSWORD` (default `ResolveX123!`):

| Role | Email |
| --- | --- |
| Administrator | `admin@resolvex.demo` |
| Support agent | `agent@resolvex.demo` |
| Customer | `customer@resolvex.demo` |

Do not expose these demo credentials on a deployed public instance. Set a unique `DEMO_PASSWORD` and do not run the seed script on production data.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/tickets` (search, filters, pagination), `POST /api/tickets`
- `GET /api/tickets/:id`, `PATCH /api/tickets/:id`, `POST /api/tickets/:id/comments`
- `GET /api/users/agents` (admin/agent assignment options)
- `GET /api/dashboard` (role-scoped dashboard metrics)
- `GET /api/health`

The HTTP API returns JSON. Ticket access is scoped to the customer owner, assigned agent, or admin. Internal comments are visible to agents and admins only.

## Testing

Run `npm test` for the server's validation and access-control unit tests and client utility tests. Run `npm run build` to create the production frontend bundle. On 2026-12-11, all 8 server tests and 3 client tests passed, and the Vite production build passed. A live Atlas-backed workflow was also verified across customer, agent, and admin roles: create, assign, update status, add public and internal comments, reject agent assignment (403), hide internal notes from customers, and reject another customer's ticket access (404). See [the test record](docs/TEST_PLAN.md).

### Manual workflow

1. Log in as the seeded customer and create a ticket with a high priority.
2. Log in as the admin in another browser session, assign it to the agent, then change its status.
3. Add a public comment as the agent; check that it appears for the customer and is received live in an already-open ticket view.
4. Add an internal note as an agent; verify it is hidden in the customer account.
5. Search/filter the ticket list and confirm dashboard counts respond to state changes.
6. Try an invalid registration (bad email/short password), and try to read a ticket as an unrelated customer. Confirm validation and authorization errors are shown.

The Atlas-backed create/assign/status/comment and role-access checks in steps 1–4 and the unrelated-ticket check in step 6 were verified on 2026-12-11. A focused two-session browser check also confirmed that a public agent reply appears in the customer view without reloading and an internal note stays hidden from the customer. Room revocation after reassignment, invalid-registration browser feedback, and the remaining filter matrix still need a separate manual pass.

## Screenshots and demo

These screenshots were captured from the running app using synthetic demo records; no credentials or real customer information are shown. Together they show the customer dashboard, administrator workload view, customer conversation and activity history, and the agent's staff-only internal notes. The Code0 image shows the extension in VS Code with the actual client refresh review and its independent browser-check guidance. The project has not been deployed, so there is no hosted demo link.

![ResolveX customer dashboard using synthetic assessment data](docs/screenshots/customer-dashboard.jpg)

*Customer dashboard: ticket overview and current support activity.*

![ResolveX administrator dashboard showing workload and support metrics](docs/screenshots/admin-team-dashboard.jpg)

*Administrator dashboard: ticket counts, priorities, recent activity, and team workload.*

![Customer ticket conversation and activity history with internal notes hidden](docs/screenshots/customer-ticket-thread.jpg)

*Customer ticket detail: public replies and ticket history; staff-only notes are not exposed.*

![Agent ticket detail showing staff-only internal notes](docs/screenshots/agent-ticket-internal-notes.jpg)

*Agent ticket detail: internal notes are clearly marked for staff.*

![Code0 extension in VS Code showing the ticket refresh review](docs/screenshots/code0-activity.jpg)

*Code0 in VS Code: review of the ticket update event flow and a concrete independent browser verification step. The full activity record is in [the Code0 activity log](docs/CODE0_ACTIVITY_LOG.md).*

## Code0 development experience

Code0 was used in VS Code for three reviews: socket payload privacy, room access after reassignment, and client handling of the narrowed ticket update event. The first review led to an allowlisted event payload and regression test. The source review findings were independently inspected; the Atlas-backed workflow verifies database persistence, assignment and comment handling, and customer privacy. A focused two-session browser check verified live public reply delivery and internal-note privacy; room revocation after reassignment remains pending. See [the Code0 activity log](docs/CODE0_ACTIVITY_LOG.md) for each task, Code0 contribution, independent verification, and outcome.

| Development activity | What Code0 helped with | Independent verification and outcome |
| --- | --- | --- |
| Ticket update socket privacy review | Code0 found that the full ticket object broadcast could include internal comments/activity and suggested an allowlist. | Implemented a `ticketId`, `status`, `priority`, `updatedAt` allowlist and added unit coverage; all tests/build pass. |
| Agent reassignment and room-access review | Code0 flagged stale room access as a manual verification risk, not a confirmed defect. | Inspected the eviction and event-recipient filters; live room revocation after reassignment remains pending. |
| Client ticket refresh review | Code0 traced the event handler through `refresh()` to the ticket GET endpoint. | Verified the client reads only `ticketId` from the event, so the allowlist is compatible; a live browser check confirmed a public reply refreshes the customer ticket view without reloading. |

## Known limitations

- There is no password-reset or email-verification flow; registration is open for the assessment demo.
- Seeded demo users are not for production. Use a private deployment and replace all sample credentials.
- Activity history is embedded in ticket documents; high-volume systems may need a separate event collection.
- The dashboard reports basic operational aggregates and does not include configurable SLA rules or exports.
- Automated tests cover deterministic validation/access helpers and client utilities. The core API/database workflow was manually exercised against the assessment Atlas database; the focused live Socket.IO check and remaining browser checks are manual, not part of the automated suite.

## License

MIT
