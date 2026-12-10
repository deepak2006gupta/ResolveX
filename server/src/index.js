import 'dotenv/config';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { Ticket } from './models/Ticket.js';
import { User } from './models/User.js';
import { canAccessTicketRoom } from './controllers/ticketController.js';

const port = Number(process.env.PORT || 5000);
const app = createApp();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((item) => item.trim()), methods: ['GET', 'POST'] } });
app.set('io', io);

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.user = { id: payload.sub, role: payload.role };
    next();
  } catch { next(new Error('Invalid session')); }
});

io.on('connection', async (socket) => {
  try {
    const { id } = socket.data.user;
    const dbUser = await User.findById(id).select('_id role isActive');
    if (!dbUser || !dbUser.isActive) { socket.disconnect(true); return; }
    const role = dbUser.role;
    socket.data.user.role = role;
    if (role === 'admin') socket.join('role:admin');
    socket.on('ticket:join', async (ticketId) => {
      try {
        if (typeof ticketId !== 'string' || !/^[a-f\d]{24}$/i.test(ticketId)) return;
        const ticket = await Ticket.findById(ticketId).select('_id customer assignee');
        if (ticket && canAccessTicketRoom({ id, role }, ticket)) socket.join(`ticket:${ticketId}`);
      } catch { socket.disconnect(true); }
    });
    socket.on('ticket:leave', (ticketId) => { if (typeof ticketId === 'string' && /^[a-f\d]{24}$/i.test(ticketId)) socket.leave(`ticket:${ticketId}`); });
  } catch { socket.disconnect(true); }
});

try {
  await connectDatabase();
  server.listen(port, () => console.log(`ResolveX API listening on http://localhost:${port}`));
} catch (error) {
  console.error('Unable to connect to MongoDB:', error.message);
  process.exit(1);
}
