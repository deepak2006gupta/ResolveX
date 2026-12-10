import { Router } from 'express';
import authRoutes from './authRoutes.js';
import ticketRoutes from './ticketRoutes.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { getDashboard } from '../controllers/dashboardController.js';
import { listAgents } from '../controllers/userController.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/tickets', authenticate, ticketRoutes);
router.get('/dashboard', authenticate, getDashboard);
router.get('/users/agents', authenticate, allowRoles('admin', 'agent'), listAgents);
export default router;
