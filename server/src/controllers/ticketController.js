import mongoose from 'mongoose';
import { Ticket } from '../models/Ticket.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { commentSchema, createTicketSchema, parse, patchTicketSchema } from '../utils/validation.js';

const populateFields = 'name email role avatarColor';
export function ticketScope(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'agent') return { $or: [{ assignee: user._id }, { assignee: null }] };
  return { customer: user._id };
}

export const listTickets = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
  const limit = Math.max(1, Math.min(50, Number.parseInt(req.query.limit, 10) || 10));
  const filters = { ...ticketScope(req.user) };
  if (req.query.status === 'unassigned' && req.user.role === 'admin') filters.assignee = null;
  else if (req.query.status && ['Open', 'In Progress', 'Resolved', 'Closed'].includes(req.query.status)) filters.status = req.query.status;
  if (req.query.priority && ['Low', 'Medium', 'High', 'Urgent'].includes(req.query.priority)) filters.priority = req.query.priority;
  if (req.query.assignee && req.user.role === 'admin' && mongoose.isValidObjectId(req.query.assignee)) filters.assignee = req.query.assignee;
  if (req.query.search?.trim()) {
    const search = req.query.search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchClause = { $or: [{ ticketNumber: new RegExp(search, 'i') }, { subject: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }] };
    if (filters.$or) { filters.$and = [{ $or: filters.$or }, searchClause]; delete filters.$or; }
    else Object.assign(filters, searchClause);
  }
  const allowedSort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, priority: { priority: -1, createdAt: -1 }, updated: { updatedAt: -1 } };
  const sort = allowedSort[req.query.sort] || allowedSort.newest;
  const [items, total] = await Promise.all([
    Ticket.find(filters).populate('customer', populateFields).populate('assignee', populateFields).sort(sort).skip((page - 1) * limit).limit(limit),
    Ticket.countDocuments(filters),
  ]);
  res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findOne({ _id: req.params.id, ...ticketScope(req.user) }).populate('customer', populateFields).populate('assignee', populateFields).populate('comments.author', populateFields).populate('activity.actor', 'name role avatarColor');
  if (!ticket) throw new AppError(404, 'Ticket not found');
  const safe = ticket.toObject();
  if (req.user.role === 'customer') {
    safe.comments = safe.comments.filter((comment) => !comment.internal);
    safe.activity = safe.activity.filter((event) => !/assignment/i.test(event.action) && !/internal note/i.test(event.action));
  }
  res.json({ item: safe });
});

function numberForTicket() {
  return `RX-${Date.now().toString(36).slice(-5).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export const createTicket = asyncHandler(async (req, res) => {
  const data = parse(createTicketSchema, req.body);
  const ticket = await Ticket.create({ ...data, ticketNumber: numberForTicket(), customer: req.user._id, activity: [{ actor: req.user._id, action: 'Ticket created', detail: 'A new support request was submitted.' }] });
  const result = await ticket.populate([{ path: 'customer', select: populateFields }, { path: 'assignee', select: populateFields }]);
  req.app.get('io').to('role:admin').emit('ticket:created', { ticketId: ticket.id, ticketNumber: ticket.ticketNumber });
  res.status(201).json({ item: result });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const data = parse(patchTicketSchema, req.body);
  const ticket = await Ticket.findOne({ _id: req.params.id, ...ticketScope(req.user) });
  if (!ticket) throw new AppError(404, 'Ticket not found');
  if (req.user.role === 'customer' && ['Resolved', 'Closed'].includes(ticket.status)) throw new AppError(409, 'This ticket is closed to updates');
  const changes = [];
  if (data.status && data.status !== ticket.status) { changes.push({ action: `Status changed to ${data.status}`, detail: `${ticket.status} → ${data.status}` }); ticket.status = data.status; }
  if (data.priority && data.priority !== ticket.priority) { changes.push({ action: `Priority changed to ${data.priority}`, detail: `${ticket.priority} → ${data.priority}` }); ticket.priority = data.priority; }
  if (data.assigneeId !== undefined) {
    if (req.user.role !== 'admin') throw new AppError(403, 'Only administrators can assign tickets');
    let assignee = null;
    if (data.assigneeId) {
      assignee = await User.findOne({ _id: data.assigneeId, role: 'agent', isActive: true });
      if (!assignee) throw new AppError(400, 'Choose an active support agent');
    }
    if (String(ticket.assignee || '') !== String(assignee?._id || '')) {
      changes.push({ action: assignee ? `Assigned to ${assignee.name}` : 'Ticket unassigned', detail: assignee?.email || '' });
      ticket.assignee = assignee?._id || null;
    }
  }
  for (const event of changes) ticket.activity.push({ actor: req.user._id, ...event });
  await ticket.save();
  await ticket.populate([{ path: 'customer', select: populateFields }, { path: 'assignee', select: populateFields }]);
  req.app.get('io').to(`ticket:${ticket.id}`).emit('ticket:updated', { ticketId: ticket.id, item: ticket });
  req.app.get('io').to('role:admin').emit('dashboard:updated');
  res.json({ item: ticket });
});

export const addComment = asyncHandler(async (req, res) => {
  const data = parse(commentSchema, req.body);
  if (data.internal && req.user.role === 'customer') throw new AppError(403, 'Customers cannot add internal notes');
  const ticket = await Ticket.findOne({ _id: req.params.id, ...ticketScope(req.user) });
  if (!ticket) throw new AppError(404, 'Ticket not found');
  if (req.user.role === 'customer' && ['Resolved', 'Closed'].includes(ticket.status)) throw new AppError(409, 'This ticket is closed to replies');
  ticket.comments.push({ author: req.user._id, body: data.body, internal: data.internal });
  ticket.activity.push({ actor: req.user._id, action: data.internal ? 'Internal note added' : 'Comment added', detail: data.body.slice(0, 120) });
  await ticket.save();
  const comment = ticket.comments.at(-1);
  await comment.populate('author', populateFields);
  const payload = comment.toObject();
  req.app.get('io').to(`ticket:${ticket.id}`).emit(data.internal ? 'ticket:internal-comment' : 'ticket:comment', { ticketId: ticket.id, comment: payload });
  res.status(201).json({ item: payload });
});
