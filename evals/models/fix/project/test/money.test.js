'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { splitBill } = require('../src/money');

test('splits evenly when possible', () => {
  assert.deepEqual(splitBill(900, 3), [300, 300, 300]);
});

test('gives the remainder to the first shares', () => {
  assert.deepEqual(splitBill(1000, 3), [334, 333, 333]);
});

test('handles fewer cents than people', () => {
  assert.deepEqual(splitBill(1, 2), [1, 0]);
});

test('rejects an invalid number of people', () => {
  assert.throws(() => splitBill(100, 0), RangeError);
});
