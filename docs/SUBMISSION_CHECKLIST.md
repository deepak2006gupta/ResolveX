# Assessment submission checklist

## Project package

- [x] MERN structure, React UI, Express APIs, Mongoose models, validation and error handling.
- [x] Role-specific customer, agent, and administrator workflows.
- [x] Demo seed accounts and tickets.
- [x] Setup instructions and API/architecture reference.
- [x] Automated server/client unit tests and production frontend build pass.
- [x] Run and record the core MongoDB-backed create/assign/status/comment and role-access workflow.
- [x] Verify live public reply delivery and internal-note privacy across customer and agent browser sessions.
- [x] Review the responsive dashboard and sidebar behavior in the browser.
- [ ] Capture and add genuine application screenshots to `docs/screenshots/`.

## Required Code0 evidence

- [x] Open this repository in VS Code with Code0.
- [x] Perform and log 3 specific Code0-assisted activities in `CODE0_ACTIVITY_LOG.md`.
- [x] Independently review and test the accepted Code0 contribution.
- [x] Replace the pending Code0 table in the README with the recorded activities.

## Public handoff

- [ ] Add verified screenshots or a short demonstration link to the README.
- [x] Keep demo credentials limited to synthetic assessment data; do not reuse them for production.
- [x] Public GitHub repository exists; check tracked files for secrets before each push.
- [x] Push the current fixes/docs and verify the public README and repository contents.
- [ ] Share the repository link with the recruiter through the submission channel.
- [ ] If deployed, add the verified live demo URL and deployment notes.

## Current status

Core application flows and role restrictions have been exercised against the assessment Atlas database; the browser dashboard, responsive sidebar, and focused two-session Socket.IO public/private comment behavior have been reviewed. Automated checks pass. Commit `5b50deb` is pushed to the public `main` branch; the current documentation update records the additional socket check. Remaining submission work is adding screenshots or a demonstration link and sharing the repository link with the recruiter. Socket room revocation after reassignment is still a test gap; deployment is optional and not configured.
