import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  internal: { type: Boolean, default: false },
}, { timestamps: true });

const activitySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true, maxlength: 120 },
  detail: { type: String, default: '', maxlength: 240 },
}, { timestamps: true });

const ticketSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  seedKey: { type: String, select: false },
  subject: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  category: { type: String, enum: ['General', 'Billing', 'Technical', 'Account', 'Feature request'], default: 'General', index: true },
  status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open', index: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium', index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  dueAt: { type: Date, default: null },
  comments: { type: [commentSchema], default: [] },
  activity: { type: [activitySchema], default: [] },
}, { timestamps: true, toJSON: { transform: (_doc, ret) => { delete ret.seedKey; delete ret.__v; return ret; } } });

ticketSchema.index({ subject: 'text', description: 'text', ticketNumber: 'text' });
ticketSchema.index({ createdAt: -1, status: 1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);
