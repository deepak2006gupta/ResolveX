import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAgents = asyncHandler(async (_req, res) => {
  const items = await User.find({ role: 'agent', isActive: true }).select('name email role avatarColor').sort({ name: 1 });
  res.json({ items });
});
