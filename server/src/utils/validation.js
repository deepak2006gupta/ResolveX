import { z } from 'zod';

const password = z.string().min(8, 'Password must be at least 8 characters').max(100);
export const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password });
export const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(100) });
export const createTicketSchema = z.object({
  subject: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(['General', 'Billing', 'Technical', 'Account', 'Feature request']).default('General'),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
});
export const patchTicketSchema = z.object({
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  assigneeId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid agent ID').nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');
export const commentSchema = z.object({ body: z.string().trim().min(1).max(2000), internal: z.boolean().default(false) });

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error('Please check the submitted fields');
    error.status = 400;
    error.details = result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }));
    throw error;
  }
  return result.data;
}
