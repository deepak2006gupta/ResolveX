# ResolveX — assessment submission brief

**Candidate:** Deepak Prasad Gupta  
**Role:** Software Developer Intern  
**Project:** ResolveX — Smart Support Ticket Management System  
**Repository:** [github.com/deepak2006gupta/ResolveX](https://github.com/deepak2006gupta/ResolveX)  
**Live demo:** Not deployed; run locally using the README instructions.

## Project summary

ResolveX is a MERN customer-support application that gives customers a place to create and track support tickets, lets agents respond and manage ticket status, and lets administrators assign work and review support activity. It includes role-based access, MongoDB persistence, ticket history, public replies, staff-only notes, and live updates.

## Features

- Customer, support-agent, and administrator workflows with role-based authorization.
- Ticket creation, assignment, prioritization, lifecycle status, search, filters, sorting, and pagination.
- Public customer-agent replies and staff-only internal notes.
- Ticket activity history and role-scoped operational dashboards.
- Socket.IO ticket updates with access checks and customer privacy filtering.
- Request validation, password hashing, JWT authentication, rate limiting, and consistent API errors.

## Technology and architecture

React 18 and Vite provide the browser application. The React client calls a Node.js/Express REST API and connects to Socket.IO for live ticket updates. Express applies authentication, authorization, and validation before controllers use Mongoose to persist users and tickets in MongoDB. Comments and activity are embedded in ticket documents.

## Setup, run, and test

Requirements: Node.js 20+, npm, and MongoDB 6+ (local or hosted).

1. Copy `server/.env.example` to `server/.env`; configure `MONGODB_URI`, a long random `JWT_SECRET`, and the allowed `CLIENT_URL`.
2. Install the root, server, and client dependencies as shown in the repository README.
3. Run `npm run seed` to add synthetic demo accounts and sample tickets to the configured assessment database.
4. Run `npm run dev` and open `http://localhost:5173`.
5. Run `npm test` and `npm run build` to run the automated checks and production build.

Demo account emails and the default demo password are listed in the README. They are for local assessment data only and must not be reused on a public production deployment.

## Verification performed

- Automated suite: 8 server tests and 3 client utility tests passed; Vite production build passed (2026-12-11).
- Atlas-backed workflows: all three roles authenticated; ticket creation, assignment, status update, public reply, internal note, customer privacy, and authorization denials were checked against synthetic assessment records.
- Two-session browser check: a public agent reply appeared in an open customer ticket without a reload; an internal note stayed hidden from the customer; no browser console errors were observed.
- Responsive dashboard and sidebar interactions were reviewed, including outside-click close, selected-link close, and scroll isolation.

See [the full test plan](TEST_PLAN.md) for scenarios, outcomes, and remaining gaps.

## Code0 development experience

Code0 in VS Code assisted with three focused code reviews:

1. **Socket payload privacy:** identified that broadcasting a full ticket could expose internal comments; the event was narrowed to an allowlisted payload and covered by a unit test.
2. **Reassignment room access:** highlighted stale room membership as a scenario to inspect; the eviction and recipient-filtering logic was reviewed, while live revocation after reassignment remains unverified.
3. **Client refresh compatibility:** traced the client event handler and confirmed it refreshes ticket details using the ticket ID; the live public reply refresh was verified in two browser sessions.

The candidate independently reviewed the accepted findings and verified changes with automated checks and manual workflows. The detailed activity log is [here](CODE0_ACTIVITY_LOG.md).

## Known limitations

- The README includes customer and administrator dashboards, customer and agent ticket detail views, and a Code0-in-VS-Code activity screenshot; there is no hosted demo.
- Live room revocation after reassignment, the complete search/filter matrix, and invalid-registration browser feedback remain manual verification gaps.
- Automated tests cover validation/access helpers and client utilities; they are not a full HTTP integration suite.
- Password reset, email verification, configurable SLAs, attachments, email notifications, and production tenant management are out of scope.

## Copyable submission email

**Subject:** Software Developer Intern Assessment — ResolveX — Deepak Prasad Gupta

Dear Arushi,

I have completed the ResolveX practical assessment, a MERN-based support ticket management application. The public GitHub repository is available here:

https://github.com/deepak2006gupta/ResolveX

The repository README includes the project overview, setup and run instructions, architecture, testing notes, and my Code0 development activities. The app can be run locally using the documented setup; I have not deployed a hosted demo.

Regards,  
Deepak Prasad Gupta
