# ResolveX product requirements

## Problem and outcome

Support requests often arrive through scattered channels, making ownership and customer updates difficult to follow. ResolveX centralizes requests in a shared ticket workflow. Customers can submit and track a request; agents can triage, respond, and resolve it; administrators can assign work and review operational totals.

## Roles and permissions

| Capability | Customer | Agent | Administrator |
| --- | --- | --- | --- |
| Register and sign in | Yes | Demo account | Demo account |
| Create ticket | Yes | Yes | Yes |
| List/read tickets | Own tickets | Assigned and unassigned | All tickets |
| Change status/priority | No | Visible tickets | All tickets |
| Assign/reassign agent | No | No | Yes |
| Add public reply | Own open tickets | Visible tickets | Visible tickets |
| Add internal note | No | Yes | Yes |
| Read internal notes | No | Yes | Yes |
| Read dashboard | Own-ticket metrics | Visible-ticket metrics | System-wide metrics |
| Read agent directory | No | Yes | Yes |

## Main workflows

### Customer

1. Register or sign in.
2. Create a ticket with a subject, description, category, and priority.
3. Search/filter own tickets and open one to see its status and public conversation.
4. Reply while the ticket is open; resolved and closed tickets are read-only for customers.

### Support agent

1. Sign in with the seeded agent account.
2. Review assigned and unassigned tickets, or filter to tickets assigned to the current agent.
3. Update status/priority and respond publicly or add a private internal note.

### Administrator

1. Sign in with the seeded administrator account.
2. Review all tickets and dashboard aggregates.
3. Assign an unassigned ticket to an active agent, monitor activity, and review team workload.

## Functional acceptance criteria

- Invalid request fields receive a structured `400` response.
- Duplicate email registration is rejected with `409`; bad credentials receive `401`.
- Ticket reads are restricted by role and ownership/assignment.
- Customer responses never include internal comment bodies or internal activity details.
- Only administrators can change assignment; the target must be an active agent.
- Customers cannot add internal notes or reply to resolved/closed tickets.
- Public comments and allowed ticket changes update open ticket views through Socket.IO.
- Live access is rechecked when assignment changes; internal-note events are sent only to support staff.
- Ticket search, status/priority filters, sorting, and pagination are server-side.
- Dashboard numbers and charts are derived from MongoDB records, not hard-coded sample totals.

## Deliberate scope limits

This assessment build does not implement email notifications, attachments, password reset, email verification, configurable SLA rules, multi-tenant workspaces, or a separate user-administration UI. Registration creates customer accounts only; agent/admin accounts are provisioned for the demo by the seed script.
