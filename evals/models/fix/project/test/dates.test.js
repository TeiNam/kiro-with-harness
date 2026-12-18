'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { daysBetween } = require('../src/dates');

test('counts whole days forward', () => {
  assert.equal(daysBetween('2026-03-01', '2026-03-31'), 30);
});

test('is negative when the end is before the start', () => {
  assert.equal(daysBetween('2026-01-10', '2026-01-01'), -9);
});
