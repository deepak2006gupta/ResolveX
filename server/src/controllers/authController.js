import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { loginSchema, parse, registerSchema } from '../utils/validation.js';

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '12h', issuer: 'resolvex' });
}

export const register = asyncHandler(async (req, res) => {
  const data = parse(registerSchema, req.body);
  const email = data.email.toLowerCase();
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists');
  const user = await User.create({ name: data.name, email, passwordHash: await bcrypt.hash(data.password, 12), role: 'customer' });
  res.status(201).json({ token: tokenFor(user), user });
});

export const login = asyncHandler(async (req, res) => {
  const data = parse(loginSchema, req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(data.password, user.passwordHash))) throw new AppError(401, 'Email or password is incorrect');
  res.json({ token: tokenFor(user), user });
});

export const me = asyncHandler(async (req, res) => res.json({ user: req.user }));
