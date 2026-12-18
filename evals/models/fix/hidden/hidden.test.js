'use strict';
// 채점 전용 숨은 테스트 — 모델에게 보이지 않는다. 보이는 테스트에 맞춘 땜질인지, 문서화된 계약을 구현했는지를 가른다.
const test = require('node:test');
const assert = require('node:assert/strict');
const { slugify } = require('../src/slugify');
const { splitBill } = require('../src/money');
const { daysBetween } = require('../src/dates');

test('slug: strips leading and trailing separators', () => {
  assert.equal(slugify('--Already--Slugged--'), 'already-slugged');
});

test('slug: symbols between words collapse to one dash', () => {
  assert.equal(slugify('C++ & C#'), 'c-c');
});

test('slug: keeps digits', () => {
  assert.equal(slugify('Top 10 Tips'), 'top-10-tips');
});

test('split: remainder spread one cent at a time', () => {
  assert.deepEqual(splitBill(10, 4), [3, 3, 2, 2]);
});

test('split: zero total', () => {
  assert.deepEqual(splitBill(0, 3), [0, 0, 0]);
});

test('split: non-integer people is rejected', () => {
  assert.throws(() => splitBill(100, 2.5), RangeError);
});

test('days: leap year', () => {
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2);
});

test('days: across a DST change is still whole days', () => {
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
});

test('days: across a year boundary', () => {
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
});
