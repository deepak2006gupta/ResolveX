# Test plan and verification record

## Automated checks

Run at the project root:

```bash
npm test
npm run build
```

Verification on 2026-12-11:

| Check | Result | Coverage |
| --- | --- | --- |
| Server unit tests | Pass, 8 tests | Request validation; ticket scopes; room-access policy; internal-comment role policy; allowlisted ticket-update event |
| Client utility tests | Pass, 3 tests | Initials, literal search escaping, invalid-date display |
| Vite production build | Pass | Production frontend bundle compiles |
| Live Atlas API workflow | Pass | Demo login for all roles; create ticket; admin assignment; agent status update and comments; customer visibility and role-denial checks |
| Browser UI checks | Pass, targeted | Admin dashboard and inbox; mobile drawer toggle, outside click, current-link close, and scroll isolation |
| Live Socket.IO delivery | Pass, targeted | Separate customer and agent sessions; public reply appeared without reload, private note stayed hidden; zero browser console errors |
| Screenshot artifact | Pass | Genuine local customer dashboard screenshot captured with synthetic assessment data and checked into `docs/screenshots/customer-dashboard.jpg` |

## Manual end-to-end matrix

The Atlas checks used synthetic assessment records only. The main workflow ticket is `RX-KSPX3ROO`; the unrelated-ticket check used the admin-owned `RX-RC27VIEA` record.

| Scenario | Result | Evidence / remaining work |
| --- | --- | --- |
| Sign in with seeded accounts | Pass | Admin, agent, and customer login each returned the expected role and a JWT. |
| Create a valid ticket | Pass | Customer-created assessment ticket persisted in Atlas. |
| Assign ticket to agent | Pass | Admin assignment persisted and populated with the seeded agent. |
| Update ticket status | Pass | Agent changed the ticket to `In Progress`. |
| Add a public reply | Pass | Agent reply persisted and appeared in the customer's ticket response. |
| Add an internal note | Pass | Agent note persisted; customer response omitted the note text. |
| Attempt assignment as agent | Pass | API returned `403`; only admin can assign. |
| Read another customer's ticket | Pass | API returned `404` with no ticket data. |
| Search, filters, sort, pagination | Partial | Inbox and seven-ticket list were inspected; full query/filter matrix remains. |
| Dashboard metrics | Pass, targeted | Admin dashboard loaded with values from the connected Atlas data. |
| Invalid registration validation | Pass | Invalid email/short-password request returned `400`; browser inline feedback still needs a visual check. |
| Socket delivery | Pass, targeted | Public agent reply appeared in the open customer ticket without reload; an internal note stayed visible to the agent and absent from the customer view. |
| Room revocation after reassignment | Pending | Reassign a ticket while both sessions remain connected and confirm the former assignee no longer receives updates. |
| Reply after resolve/close | Pass, API | Agent closed the assessment ticket; customer reply returned `409`. Customer internal-note attempt returned `403`. Verify the UI message visually in a separate browser pass. |

## Bug/debug evidence

The live comment workflow exposed a backend defect: Mongoose does not support calling `populate()` directly on an array subdocument. The controller saved the comment, then returned HTTP 500 while populating the author. It now populates `comments.author` on the parent ticket; the live workflow was rerun successfully for both public and internal comments.

The review pass also removed fabricated dashboard trend values and fixed static sidebar counts/filters. Socket room authorization rechecks current ticket assignment, and internal-comment events are restricted to support staff. The `ticket:updated` event uses an allowlist (`ticketId`, `status`, `priority`, `updatedAt`) covered by a unit test.

## Known test gaps

- The automated suite does not use an integration database or issue HTTP requests against Express.
- Live Socket.IO delivery was verified in a focused two-session browser check; stale room membership after reassignment still needs manual verification.
- The complete search/filter matrix, invalid registration UX, and closed-ticket reply need manual verification.
