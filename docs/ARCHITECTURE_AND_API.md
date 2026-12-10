# Architecture and API reference

## Runtime layout

```text
React 18 + Vite browser app
  ├── Axios REST client with bearer token
  └── Socket.IO client with bearer token
            │
            ▼
Express API + Socket.IO server
  ├── Authentication, role checks, Zod request validation
  ├── Ticket access policy and dashboard aggregates
  └── Mongoose models
            │
            ▼
MongoDB: users, tickets (comments and activity embedded)
```

The client is under `client/`; the API is under `server/src/`. Routes delegate to controllers, with shared auth middleware, validation schemas, error handling, Mongoose models, and a Mongo connection module. The SPA uses the same API origin only when configured to do so; local Vite defaults to API port 5000.

## Data model

### User

- `name`, normalized unique `email`, `passwordHash` (bcrypt, excluded from default reads)
- `role`: `customer`, `agent`, or `admin`
- `avatarColor`, `isActive`, timestamps

### Ticket

- Unique `ticketNumber`, `subject`, `description`, `category`, `status`, `priority`
- `customer` and nullable `assignee` references to users
- Nullable `dueAt`; timestamps
- Embedded `comments`: author, body, internal flag, timestamps
- Embedded `activity`: actor, action, short detail, timestamps

Indexes cover ticket number, ownership, assignment, status, priority, category, creation time, and text search fields.

## REST endpoints

All paths are prefixed with `/api`. Protected endpoints use `Authorization: Bearer <JWT>`.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /health` | Public | API health response |
| `POST /auth/register` | Public | Create customer account |
| `POST /auth/login` | Public, rate limited | Issue 12-hour JWT session |
| `GET /auth/me` | Signed in | Return current user |
| `GET /tickets` | Signed in | Search/filter/sort/page tickets visible to role |
| `POST /tickets` | Signed in | Create ticket |
| `GET /tickets/:id` | Signed in | Read ticket under role/owner scope |
| `PATCH /tickets/:id` | Agent/admin | Change status/priority; admin may assign |
| `POST /tickets/:id/comments` | Signed in | Add public reply or permitted internal note |
| `GET /dashboard` | Signed in | Role-scoped operational aggregates |
| `GET /users/agents` | Agent/admin | List active agent assignment targets |

### List query parameters

- `page` (minimum 1), `limit` (1–50; default 10)
- `search` (ticket number, subject, or description; max 80 characters)
- `status`: `Open`, `In Progress`, `Resolved`, `Closed`; admins may also use `unassigned`
- `priority`: `Low`, `Medium`, `High`, `Urgent`
- `assignee`: `unassigned` for staff; `mine` for agents; an agent ID for admins
- `sort`: `newest` (default), `oldest`, `updated`, `priority` (Urgent first)

List responses use `{ items, pagination: { page, limit, total, pages } }`. Single resources use `{ item }`; errors use `{ error, details? }`.

## Realtime events

Socket.IO authenticates with `auth: { token }` and reads the active user role from MongoDB. Clients request `ticket:join`/`ticket:leave`; the server checks current access before joining. Ticket mutations emit `tickets:changed` as an invalidation signal. Authorized ticket-room clients receive `ticket:updated` and public `ticket:comment` events. Internal-note events are emitted only to support staff in the room. Membership is re-evaluated when assignment changes.

## Error handling

Request validation returns `400` with field-level details. Authentication failures return `401`, insufficient role returns `403`, missing/inaccessible tickets return `404`, duplicate records return `409`, and unexpected errors return a generic `500` message while the server logs the exception. Login routes have a 30-request-per-15-minute limit per IP.
