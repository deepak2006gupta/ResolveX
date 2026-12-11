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

export function canAccessTicketRoom(user, ticket) {
  const id = String(user.id || user._id);
  const customerId = String(ticket.customer?._id || ticket.customer);
  const assigneeId = ticket.assignee ? String(ticket.assignee._id || ticket.assignee) : null;
  return user.role === 'admin' || (user.role === 'customer' && customerId === id) || (user.role === 'agent' && (!assigneeId || assigneeId === id));
}

export function canSeeInternalComments(role) { return role === 'agent' || role === 'admin'; }

export function ticketUpdateEvent(ticket) {
  return {
    ticketId: String(ticket._id || ticket.id),
    status: ticket.status,
    priority: ticket.priority,
    updatedAt: ticket.updatedAt,
  };
}

export const listTickets = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
  const limit = Math.max(1, Math.min(50, Number.parseInt(req.query.limit, 10) || 10));
  const filters = { ...ticketScope(req.user) };
  if (req.query.status === 'unassigned' && req.user.role === 'admin') filters.assignee = null;
  else if (req.query.status && ['Open', 'In Progress', 'Resolved', 'Closed'].includes(req.query.status)) filters.status = req.query.status;
  if (req.query.priority && ['Low', 'Medium', 'High', 'Urgent'].includes(req.query.priority)) filters.priority = req.query.priority;
  if (req.query.assignee === 'unassigned' && req.user.role !== 'customer') filters.assignee = null;
  else if (req.query.assignee === 'mine' && req.user.role === 'agent') filters.assignee = req.user._id;
  else if (req.query.assignee && req.user.role === 'admin' && mongoose.isValidObjectId(req.query.assignee)) filters.assignee = req.query.assignee;
  if (req.query.search?.trim()) {
    const search = req.query.search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchClause = { $or: [{ ticketNumber: new RegExp(search, 'i') }, { subject: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }] };
    if (filters.$or) { filters.$and = [{ $or: filters.$or }, searchClause]; delete filters.$or; }
    else Object.assign(filters, searchClause);
  }
  const allowedSort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, updated: { updatedAt: -1 } };
  const sort = allowedSort[req.query.sort] || allowedSort.newest;
  const itemsPromise = req.query.sort === 'priority'
    ? Ticket.aggregate([
      { $match: filters },
      { $addFields: { priorityRank: { $switch: { branches: [
        { case: { $eq: ['$priority', 'Urgent'] }, then: 4 },
        { case: { $eq: ['$priority', 'High'] }, then: 3 },
        { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
        { case: { $eq: ['$priority', 'Low'] }, then: 1 },
      ], default: 0 } } } },
      { $sort: { priorityRank: -1, createdAt: -1 } }, { $skip: (page - 1) * limit }, { $limit: limit }, { $project: { priorityRank: 0, seedKey: 0, __v: 0 } },
    ]).then((items) => Ticket.populate(items, [{ path: 'customer', select: populateFields }, { path: 'assignee', select: populateFields }]))
    : Ticket.find(filters).populate('customer', populateFields).populate('assignee', populateFields).sort(sort).skip((page - 1) * limit).limit(limit);
  const [items, total] = await Promise.all([
    itemsPromise,
    Ticket.countDocuments(filters),
  ]);
  const visibleItems = req.user.role === 'customer' ? items.map((ticket) => {
    const safe = ticket.toObject();
    safe.comments = safe.comments.filter((comment) => !comment.internal);
    safe.activity = safe.activity.filter((event) => !/assignment|internal note/i.test(event.action));
    return safe;
  }) : items;
  res.json({ items: visibleItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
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
  req.app.get('io').emit('tickets:changed');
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
  const io = req.app.get('io');
  const room = `ticket:${ticket.id}`;
  if (changes.some((event) => /assigned|unassigned/i.test(event.action))) {
    const sockets = await io.in(room).fetchSockets();
    for (const socket of sockets) {
      if (!canAccessTicketRoom(socket.data.user, ticket)) socket.leave(room);
    }
  }
  io.to(room).emit('ticket:updated', ticketUpdateEvent(ticket));
  io.emit('tickets:changed');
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
  await ticket.populate('comments.author', populateFields);
  const payload = comment.toObject();
  const io = req.app.get('io');
  const room = `ticket:${ticket.id}`;
  const event = data.internal ? 'ticket:internal-comment' : 'ticket:comment';
  const message = { ticketId: ticket.id, comment: payload };
  if (data.internal) {
    const sockets = await io.in(room).fetchSockets();
    for (const socket of sockets) if (canSeeInternalComments(socket.data.user.role)) socket.emit(event, message);
  } else io.to(room).emit(event, message);
  io.emit('tickets:changed');
  res.status(201).json({ item: payload });
});
