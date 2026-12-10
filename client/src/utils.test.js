import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeSearch, initials, relativeDate } from './utils.js';

test('initials are stable for display names and empty input', () => {
  assert.equal(initials('Taylor Brooks'), 'TB');
  assert.equal(initials('  Cher '), 'C');
  assert.equal(initials(''), '?');
});

test('search escaping treats punctuation as literal text', () => {
  assert.equal(escapeSearch('RX-1 (billing)'), 'RX-1 \\(billing\\)');
});

test('relativeDate handles an invalid date', () => {
  assert.equal(relativeDate('not a date'), 'Unknown date');
});
