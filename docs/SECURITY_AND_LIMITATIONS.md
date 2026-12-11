# Security and limitations

## Controls implemented

- Password hashes use bcrypt; password hashes are excluded from normal user queries/JSON.
- JWT sessions expire after 12 hours and API endpoints verify active users.
- Role and ownership checks are performed by the API; the frontend is not an authorization boundary.
- Ticket IDs are constrained through scoped database queries; inaccessible tickets return `404`.
- Ticket/comment input uses Zod validation and Mongoose schema constraints.
- Login/register routes are rate-limited; Helmet security headers and JSON body size limit are enabled.
- Customers receive only public comments; internal note content and related activity are filtered from customer responses and never broadcast to customer sockets.
- Socket.IO ticket-room access is checked against the current user and assignment; assignment changes revoke stale room membership.
- CORS defaults to the local Vite origin and should be set explicitly for deployment.

## Remaining risks and limitations

- The browser stores the bearer token in `localStorage`; an XSS vulnerability could expose the token. A production deployment should consider secure, HttpOnly, SameSite cookies plus CSRF controls.
- No refresh-token rotation, password reset, email verification, lockout policy, or admin user-management UI is implemented.
- Open registration is intended only for the assessment demo; there is no tenant boundary or invitation workflow.
- The provided demo credentials are public in the README and must never be reused for a public production deployment.
- The seed script replaces the demo sample-ticket set marked with its seed key and upserts the demo accounts. Do not run it against a production database.
- Comments/activity are embedded in ticket documents; long-lived or high-volume tickets may need separate collections and retention policies.
- No attachment malware scanning, audit export, SLA configuration, or email notifications are included.
- Core MongoDB/API workflows and live Socket.IO public-reply delivery/internal-note privacy were verified against the assessment Atlas cluster on 2026-12-11. Room revocation after reassignment and any cloud deployment remain unverified.
