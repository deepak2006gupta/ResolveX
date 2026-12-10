import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from './config/db.js';
import { Ticket } from './models/Ticket.js';
import { User } from './models/User.js';
import mongoose from 'mongoose';

const password = process.env.DEMO_PASSWORD || 'ResolveX123!';
const users = [
  { name: 'Avery Morgan', email: 'admin@resolvex.demo', role: 'admin', avatarColor: '#e9e5ff' },
  { name: 'Jordan Lee', email: 'agent@resolvex.demo', role: 'agent', avatarColor: '#dff3eb' },
  { name: 'Taylor Brooks', email: 'customer@resolvex.demo', role: 'customer', avatarColor: '#ffeadf' },
  { name: 'Morgan Chen', email: 'sam@resolvex.demo', role: 'customer', avatarColor: '#e4f0fc' },
];

await connectDatabase();
const passwordHash = await bcrypt.hash(password, 12);
const accounts = {};
for (const input of users) {
  accounts[input.email] = await User.findOneAndUpdate({ email: input.email }, { $set: { ...input, passwordHash, isActive: true } }, { upsert: true, new: true, runValidators: true });
}

await Ticket.deleteMany({ seedKey: 'resolvex-demo-v1' });
const [admin, agent, customer, customerTwo] = users.map(({ email }) => accounts[email]);
const samples = [
  ['Billing', 'Invoice shows the wrong plan', 'My latest invoice is charging me for the Pro plan, but I downgraded to Starter last week. Could you check the change date?', 'High', 'Open', customer, null, 1],
  ['Technical', 'Dashboard takes a long time to load', 'The analytics dashboard has taken over 20 seconds to open since this morning. Other areas of the app work normally.', 'Urgent', 'In Progress', customerTwo, agent, 2],
  ['Account', 'Please update the email on my account', 'I can no longer access the email address on file and need help changing it to my new work address.', 'Medium', 'In Progress', customer, agent, 5],
  ['Feature request', 'Export tickets to a spreadsheet', 'It would help our team to export filtered ticket reports as a CSV file for our weekly service review.', 'Low', 'Resolved', customerTwo, agent, 8],
  ['General', 'Where can I change notification settings?', 'I would like to control which account activity messages are sent to my inbox.', 'Low', 'Closed', customer, agent, 12],
  ['Technical', 'Unable to attach a screenshot', 'When I try to attach a PNG to the support form, the upload fails and I see a network error.', 'High', 'Open', customerTwo, null, 0],
];
for (const [category, subject, description, priority, status, owner, assignee, daysAgo] of samples) {
  const createdAt = new Date(Date.now() - daysAgo * 86400000);
  const ticket = await Ticket.create({
    seedKey: 'resolvex-demo-v1', ticketNumber: `RX-DEMO${101 + samples.findIndex((row) => row[1] === subject)}`,
    category, subject, description, priority, status, customer: owner._id, assignee: assignee?._id || null,
    dueAt: ['Open', 'In Progress'].includes(status) ? new Date(Date.now() + (priority === 'Urgent' ? 6 : 24) * 3600000) : null,
    comments: status === 'Resolved' || status === 'Closed' ? [{ author: assignee?._id || admin._id, body: 'Thanks for reporting this. We have checked the request and applied the relevant update.', internal: false, createdAt: new Date(createdAt.getTime() + 3600000) }] : [],
    activity: [{ actor: owner._id, action: 'Ticket created', detail: 'A new support request was submitted.', createdAt }],
    createdAt, updatedAt: new Date(createdAt.getTime() + (status === 'In Progress' ? 3600000 : 0)),
  });
  if (assignee) ticket.activity.push({ actor: admin._id, action: `Assigned to ${assignee.name}`, detail: assignee.email });
  await ticket.save();
}
console.log(`Seeded ${users.length} accounts and ${samples.length} tickets. Demo password: ${password}`);
await mongoose.disconnect();
