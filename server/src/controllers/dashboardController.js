import { Ticket } from '../models/Ticket.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ticketScope } from './ticketController.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const scope = ticketScope(req.user);
  const [total, open, inProgress, resolved, closed, urgent, overdue, byPriority, byCategory, recent, workload] = await Promise.all([
    Ticket.countDocuments(scope),
    Ticket.countDocuments({ ...scope, status: 'Open' }),
    Ticket.countDocuments({ ...scope, status: 'In Progress' }),
    Ticket.countDocuments({ ...scope, status: 'Resolved' }),
    Ticket.countDocuments({ ...scope, status: 'Closed' }),
    Ticket.countDocuments({ ...scope, priority: 'Urgent', status: { $in: ['Open', 'In Progress'] } }),
    Ticket.countDocuments({ ...scope, dueAt: { $lt: new Date() }, status: { $in: ['Open', 'In Progress'] } }),
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$priority', value: { $sum: 1 } } }]),
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$category', value: { $sum: 1 } } }, { $sort: { value: -1 } }]),
    Ticket.find(scope).select('_id ticketNumber subject category status priority createdAt updatedAt customer assignee').sort({ updatedAt: -1 }).limit(5).populate('customer', 'name avatarColor').populate('assignee', 'name avatarColor'),
    req.user.role === 'customer' ? [] : Ticket.aggregate([{ $match: scope }, { $group: { _id: '$assignee', count: { $sum: 1 }, open: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] } } } }, { $sort: { open: -1 } }, { $limit: 6 }, { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'agent' } }, { $unwind: { path: '$agent', preserveNullAndEmptyArrays: true } }, { $project: { name: { $ifNull: ['$agent.name', 'Unassigned'] }, count: 1, open: 1, avatarColor: '$agent.avatarColor' } }]),
  ]);
  res.json({ metrics: { total, open, inProgress, resolved, closed, urgent, overdue, resolutionRate: total ? Math.round(((resolved + closed) / total) * 100) : 0 }, charts: { byPriority: Object.fromEntries(byPriority.map(({ _id, value }) => [_id, value])), byCategory }, recent, workload });
});
