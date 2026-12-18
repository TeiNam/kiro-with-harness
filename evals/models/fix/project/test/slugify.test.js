'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { slugify } = require('../src/slugify');

test('joins words with a dash', () => {
  assert.equal(slugify('Hello World'), 'hello-world');
});

test('collapses and trims whitespace', () => {
  assert.equal(slugify('  Hello   World  '), 'hello-world');
});

test('drops punctuation', () => {
  assert.equal(slugify('Rock & Roll!'), 'rock-roll');
});

test('reduces accented letters', () => {
  assert.equal(slugify('Crème Brûlée'), 'creme-brulee');
});
