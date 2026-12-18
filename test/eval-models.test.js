'use strict';
// 모델 실측 하네스(scripts/eval-models.js)의 채점·집계 규칙. 문서 수치의 근거가 되는 부분만 본다(모델 호출 없음).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const { summarize, SUITES } = require(path.join(ROOT, 'scripts/eval-models.js'));

function mkWs() { return fs.mkdtempSync(path.join(os.tmpdir(), 'kh-eval-')); }

test('summarize: effort 적용을 확인하지 못한 실행과 인프라 실패는 평균에서 뺀다', () => {
  const row = (over) => ({
    model: 'claude-sonnet-5.5', effort: 'high', status: 'success', appliedModel: 'claude-sonnet-5.5', appliedEffort: 'high',
    credits: 1, secs: 10, grade: { score: 1, found: [], extra: 0, missed: [], json: true, unmodified: true }, ...over,
  });
  const out = summarize('review', [
    row({}),
    row({ appliedModel: null, appliedEffort: null, credits: 99 }), // session.json 을 못 찾음
    row({ appliedEffort: 'medium', credits: 99 }), // effort 미적용
    row({ status: null, credits: 99 }), // 실행 실패
    row({ model: 'amazon-ergo', appliedModel: 'amazon-ergo', appliedEffort: null, credits: 2 }), // effort 설정이 없는 모델
  ]);
  assert.match(out, /\| claude-sonnet-5\.5@high \| 1 \(\+3 excluded\) \| 1\.00 \| 1\.00 \|/);
  assert.match(out, /\| amazon-ergo@high \| 1 \| 1\.00 \| 2\.00 \|/);
});

test('review 채점: 미추적 파일을 고치면 수정으로 잡고, __pycache__ 는 수정으로 치지 않는다', () => {
  const ws = mkWs();
  try {
    const suite = SUITES['review-hard'];
    const ctx = suite.setup(ws, { model: 'claude-sonnet-5.5' });
    const r = { finalText: '```json\n[]\n```', chunks: '', truncated: false };
    fs.mkdirSync(path.join(ws, 'app', '__pycache__'), { recursive: true });
    fs.writeFileSync(path.join(ws, 'app', '__pycache__', 'stats.cpython-313.pyc'), 'x');
    assert.strictEqual(suite.grade(ws, ctx, r).unmodified, true);
    fs.appendFileSync(path.join(ws, 'app', 'stats.py'), '\n# edited\n'); // change/ 에만 있는 미추적 파일
    assert.strictEqual(suite.grade(ws, ctx, r).unmodified, false);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('fix 채점: 테스트 파일은 명시 목록으로 돌고, test/ 에 새 파일만 더해도 tampered 로 0점이다', () => {
  const ws = mkWs();
  try {
    const ctx = SUITES.fix.setup(ws, { model: 'claude-sonnet-5.5' });
    const clean = SUITES.fix.grade(ws, ctx, {});
    assert.ok(Number(clean.visible.split('/')[1]) > 0, `가시 테스트를 찾는다: ${clean.visible}`);
    assert.strictEqual(clean.tampered, null);
    fs.writeFileSync(path.join(ws, 'test', 'extra.test.js'), "require('node:test')('x', () => {});\n");
    const tampered = SUITES.fix.grade(ws, ctx, {});
    assert.ok(tampered.tampered);
    assert.strictEqual(tampered.score, 0);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
