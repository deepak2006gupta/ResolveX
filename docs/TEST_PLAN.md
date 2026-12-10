# Test plan and verification record

## Automated checks

Run at the project root:

```bash
npm test
npm run build
```

Current verification record:

| Check | Result | Coverage |
| --- | --- | --- |
| Server unit tests | Pass, 8 tests | Registration/login/ticket/comment validation; role scopes; realtime room access; internal-comment role policy; allowlisted ticket update socket payload |
| Client utility tests | Pass, 3 tests | Initials, literal search escaping, invalid-date display |
| Vite production build | Pass | Production bundle compiles |
| Node syntax checks | Pass | Server entry, controllers, validation, seed and client JS utilities |
| MongoDB/API integration | Not run | VS Code MongoDB extension has a saved Atlas connection, but connecting failed with `querySrv ENOTFOUND _mongodb._tcp.cluster0.ns95xmb.mongodb.net` in this environment |
| Browser workflow and screenshot | Not run | Requires the API and seeded MongoDB data |

## Manual end-to-end matrix

Use isolated demo data and run `npm run seed` before these checks.

| Scenario | Role | Expected result |
| --- | --- | --- |
| Sign in with seeded accounts | All | Correct role-specific workspace appears |
| Submit invalid email/short password | Customer registration | Inline validation and no user record |
| Create valid ticket | Customer | Ticket persists and appears in list/dashboard |
| Read another customer's ticket by ID | Customer | `404` with no private data returned |
| Assign unassigned ticket | Admin | Active agent appears as assignee and activity event is recorded |
| Assign ticket as agent | Agent | `403`; no assignment change |
| Add public reply | Customer/agent | Comment persists and authorized open views receive update |
| Add internal note | Agent/admin | Note persists; customer HTTP and socket clients receive no note content |
| Change assignment during an open ticket view | Admin | No-longer-authorized agent leaves room; new agent can read after refresh |
| Search/filter/sort/page | All | Results respect current role scope and selected filters |
| Inspect dashboard | All | Metrics match visible MongoDB data; admin sees all team data |
| Reply after resolve/close | Customer | `409`; UI communicates that the ticket is closed |

## Bug/debug evidence

The review pass removed fabricated dashboard trend values and fixed static sidebar counts/filters. It also added current assignment checks to socket room membership and filters internal comments at the server event boundary. Code0 identified that `ticket:updated` broadcast the complete ticket document to customer-accessible rooms. The event now uses an allowlist (`ticketId`, `status`, `priority`, `updatedAt`), covered by a unit test. Mongo-backed end-to-end behavior still needs the manual matrix above.

## Known test gaps

- No request-level HTTP tests against Express yet.
- No integration test database or Socket.IO client test harness yet.
- Manual browser behavior, mobile layout, and keyboard accessibility need review after MongoDB is available.
