export class AppError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}

export function errorHandler(error, _req, res, _next) {
  if (error?.name === 'ValidationError') {
    const details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (error?.name === 'CastError') return res.status(400).json({ error: 'Invalid resource ID' });
  if (error?.code === 11000) return res.status(409).json({ error: 'A record with that value already exists' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({ error: status >= 500 ? 'An unexpected server error occurred' : error.message, ...(error.details ? { details: error.details } : {}) });
}

export function notFound(_req, res) { res.status(404).json({ error: 'Route not found' }); }
