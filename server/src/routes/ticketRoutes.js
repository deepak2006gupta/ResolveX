import { Router } from 'express';
import { addComment, createTicket, getTicket, listTickets, updateTicket } from '../controllers/ticketController.js';
import { allowRoles } from '../middleware/auth.js';

const router = Router();
router.get('/', listTickets);
router.post('/', allowRoles('customer', 'agent', 'admin'), createTicket);
router.get('/:id', getTicket);
router.patch('/:id', allowRoles('agent', 'admin'), updateTicket);
router.post('/:id/comments', addComment);
export default router;
