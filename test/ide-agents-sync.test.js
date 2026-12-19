'use strict';
// IDE 에이전트(.md)의 tools·permissions 가 CLI 판(JSON, 단일 출처)과 같은지 본다.
// IDE 판에 permissions 가 없으면 CLI 의 deny(rm -rf, force push, -auto-approve …)가 IDE 에서 빠진다.
const test = require('node:test');
const assert = require('node:assert');
const { sync } = require('../scripts/sync-ide-agents.js');

test('IDE 에이전트가 CLI 판과 같은 tools·permissions 를 갖는다 (node scripts/sync-ide-agents.js)', () => {
  assert.deepStrictEqual(sync({ check: true }), []);
});
