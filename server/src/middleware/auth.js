import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) throw new AppError(401, 'Sign in to continue');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { throw new AppError(401, 'Your session is invalid or has expired'); }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new AppError(401, 'Your account is unavailable');
  req.user = user;
  next();
});

export function allowRoles(...roles) {
  return (req, _res, next) => roles.includes(req.user?.role) ? next() : next(new AppError(403, 'You do not have permission to do that'));
}
