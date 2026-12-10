# Operations and deployment guide

## Local setup

1. Install Node.js 20+ and MongoDB 6+ (local or managed).
2. Copy `server/.env.example` to `server/.env`; set a long random `JWT_SECRET` and the MongoDB connection string.
3. Install from repository root:

   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

4. Seed demo data using `npm run seed`.
5. Start API and Vite with `npm run dev`.
6. Open `http://localhost:5173`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port; defaults to 5000 |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret used to sign/verify JWTs; use at least 32 random bytes |
| `CLIENT_URL` | No | Comma-separated allowed browser origins; defaults to local Vite origin |
| `DEMO_PASSWORD` | No | Seeded account password; defaults to `ResolveX123!` |
| `VITE_API_URL` | No | Browser API base URL; defaults to `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | No | Socket.IO server URL; defaults to `http://localhost:5000` |
| `VITE_DEMO_PASSWORD` | No | Optional password prefill in demo login form |

Never commit `.env`, JWT secrets, managed database credentials, or production demo passwords.

## Render deployment outline

1. Provision a managed MongoDB-compatible database reachable from the API. Restrict database network access to the application where possible.
2. Deploy `server/` as a Node web service. Build command: `npm install`; start command: `npm start`. Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` in the service environment.
3. Deploy `client/` as a static site. Build command: `npm install && npm run build`; publish directory: `dist`. Set `VITE_API_URL` and `VITE_SOCKET_URL` to the public API origin before building.
4. Configure the frontend origin in API `CLIENT_URL`. Configure a health check at `/api/health`.
5. Confirm the host supports WebSocket upgrades for Socket.IO; polling fallback is enabled.
6. Do not run the demo seed command on production data. Use a one-off private assessment database if demo accounts are needed.

This outline has not been deployed or verified against Render. Configure SPA fallback to `index.html` for client routes. Use HTTPS, managed secret storage, and an explicit production CORS origin.

## Start/stop and operations

- Start local development: `npm run dev`.
- Start API after build/deployment: `npm start` from project root or `npm start --prefix server`.
- Health endpoint: `GET /api/health`.
- Stop development processes with Ctrl+C in the terminal that runs `npm run dev`.
- Logs go to the API process stdout/stderr; unexpected 5xx errors are logged server-side.
