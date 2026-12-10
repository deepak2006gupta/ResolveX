import test from 'node:test';
import assert from 'node:assert/strict';
import { commentSchema, createTicketSchema, loginSchema, parse, patchTicketSchema, registerSchema } from './validation.js';
import { canAccessTicketRoom, canSeeInternalComments, ticketScope, ticketUpdateEvent } from '../controllers/ticketController.js';

test('registration normalizes and validates user input', () => {
  assert.deepEqual(parse(registerSchema, { name: '  Alex Doe ', email: 'alex@example.com', password: '12345678' }), { name: 'Alex Doe', email: 'alex@example.com', password: '12345678' });
  assert.throws(() => parse(registerSchema, { name: 'A', email: 'invalid', password: '123' }), { status: 400 });
});

test('ticket fields enforce length and enumerated values', () => {
  assert.equal(parse(createTicketSchema, { subject: 'Issue with billing', description: 'I need help with my latest invoice.' }).priority, 'Medium');
  assert.throws(() => parse(createTicketSchema, { subject: 'No', description: 'Short' }), { status: 400 });
  assert.throws(() => parse(patchTicketSchema, { status: 'Deleted' }), { status: 400 });
});

test('comment content must be present and capped', () => {
  assert.equal(parse(commentSchema, { body: 'Please look into this.' }).internal, false);
  assert.throws(() => parse(commentSchema, { body: '' }), { status: 400 });
});

test('login requires a valid email and non-empty password', () => {
  assert.equal(parse(loginSchema, { email: 'a@example.com', password: 'x' }).password, 'x');
  assert.throws(() => parse(loginSchema, { email: 'bad', password: '' }), { status: 400 });
});

test('ticket scopes match the role policy', () => {
  const id = '507f1f77bcf86cd799439011';
  assert.deepEqual(ticketScope({ role: 'customer', _id: id }), { customer: id });
  assert.deepEqual(ticketScope({ role: 'agent', _id: id }), { $or: [{ assignee: id }, { assignee: null }] });
  assert.deepEqual(ticketScope({ role: 'admin', _id: id }), {});
});

test('live ticket room access follows the current ticket assignment', () => {
  const ticket = { customer: 'customer-1', assignee: 'agent-2' };
  assert.equal(canAccessTicketRoom({ id: 'agent-1', role: 'agent' }, ticket), false);
  assert.equal(canAccessTicketRoom({ id: 'agent-2', role: 'agent' }, ticket), true);
  assert.equal(canAccessTicketRoom({ id: 'customer-1', role: 'customer' }, ticket), true);
  assert.equal(canAccessTicketRoom({ id: 'customer-2', role: 'customer' }, ticket), false);
  assert.equal(canAccessTicketRoom({ id: 'admin-1', role: 'admin' }, ticket), true);
});

test('internal comments are visible to support staff only', () => {
  assert.equal(canSeeInternalComments('customer'), false);
  assert.equal(canSeeInternalComments('agent'), true);
  assert.equal(canSeeInternalComments('admin'), true);
});

test('ticket update socket payload is limited to customer-safe fields', () => {
  const event = ticketUpdateEvent({
    _id: 'ticket-1', status: 'In Progress', priority: 'High', updatedAt: '2026-12-10T12:00:00.000Z',
    comments: [{ body: 'internal note', internal: true }], activity: [{ detail: 'private detail' }], description: 'private description',
  });
  assert.deepEqual(event, {
    ticketId: 'ticket-1', status: 'In Progress', priority: 'High', updatedAt: '2026-12-10T12:00:00.000Z',
  });
});
