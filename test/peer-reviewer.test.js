'use strict';

// peer-reviewer.json 정의 검증 테스트 (작업 8.4 — R9.1, R9.3, R9.6).
//
// 설계 C4(Peer Review Agent, 셸 인젝션 안전 설계)가 요구하는 peer-reviewer
// 에이전트 정의의 핵심 속성을 단언한다. 이 테스트는 자산을 변경하지 않는
// 읽기 전용 검증이며, 작업 8.1에서 생성된 정의가 회귀하지 않도록 보호한다.
//
// 검증 항목:
//   1) JSON 유효성 — JSON.parse가 구문 오류 없이 성공 (R9.6, R9.1)
//   2) model === claude-opus-5 — 모델 정책 적용 (R9.6, R8.1)
//   3) allowedCommands가 `claude( .*)?` 패턴을 포함 (R9.3)
//   4) deniedCommands가 안전 목록(rm/sudo/파괴적 git)을 유지 (R9.3)
//   5) validate-agents.js가 peer-reviewer를 오류·경고 없이 통과 (R9.1, R9.6)

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PEER_REVIEWER_PATH = path.join(ROOT, 'agents', 'cli', 'global', 'peer-reviewer.json');

// 모델 정책 SSOT 에서 파생한 기대값(peer-reviewer = deep-reasoning 천장 티어).
const EXPECTED_MODEL = require('../scripts/lib/model-policy').identifierForRole('peer-reviewer');
// V3 permissions(glob) — 읽기 전용(plan 모드) claude 호출만 묻지 않고 실행한다. 다른 모드는 부모 정책으로 묻는다.
const EXPECTED_ALLOWED_PATTERN = 'claude -p --permission-mode plan*';
// shell deny 가 반드시 유지해야 하는 안전 목록(rm/sudo/파괴적 git).
const REQUIRED_DENIED = [
  'rm *',
  'sudo *',
  'git push --force*',
  'git push -f*',
  'git reset --hard*',
  'git clean -f*',
  'git branch -D*',
];

/** peer-reviewer.json 원문을 읽어 파싱한 객체를 반환한다. */
function loadAgent() {
  const raw = fs.readFileSync(PEER_REVIEWER_PATH, 'utf8');
  return JSON.parse(raw);
}

/** V3 permissions 에서 shell 규칙의 match 를 effect 별로 모은다. */
function shellMatches(agent, effect) {
  return (agent.permissions?.rules || [])
    .filter((r) => r.capability === 'shell' && r.effect === effect)
    .flatMap((r) => r.match || []);
}

test('peer-reviewer.json 파일이 존재한다 (R9.1)', () => {
  assert.ok(
    fs.existsSync(PEER_REVIEWER_PATH),
    `peer-reviewer 정의 파일이 존재해야 한다: ${PEER_REVIEWER_PATH}`
  );
});

test('peer-reviewer.json은 구문 오류 없이 파싱되는 유효한 JSON이다 (R9.6)', () => {
  const raw = fs.readFileSync(PEER_REVIEWER_PATH, 'utf8');
  assert.doesNotThrow(() => JSON.parse(raw), 'JSON.parse가 구문 오류 없이 성공해야 한다');
});

test('peer-reviewer의 model은 정책 천장 티어 식별자다 (R9.6, R8.1)', () => {
  const agent = loadAgent();
  assert.strictEqual(agent.model, EXPECTED_MODEL);
});

test('V3 shell allow 가 claude 호출 패턴을 포함한다 (R9.3)', () => {
  const allowed = shellMatches(loadAgent(), 'allow');
  assert.ok(
    allowed.includes(EXPECTED_ALLOWED_PATTERN),
    `shell allow 는 '${EXPECTED_ALLOWED_PATTERN}' 패턴을 포함해야 한다 (actual=${JSON.stringify(allowed)})`
  );
});

test('V3 shell deny 가 안전 목록(rm/sudo/파괴적 git)을 유지한다 (R9.3)', () => {
  const denied = shellMatches(loadAgent(), 'deny');
  const missing = REQUIRED_DENIED.filter((cmd) => !denied.includes(cmd));
  assert.deepStrictEqual(
    missing,
    [],
    `shell deny 에서 누락된 안전 항목: ${missing.join(', ')}`
  );
});

test('validate-agents.js가 peer-reviewer를 오류·경고 없이 통과시킨다 (R9.1, R9.6)', () => {
  const result = spawnSync(process.execPath, [path.join('scripts', 'validate-agents.js')], {
    cwd: ROOT,
    encoding: 'utf8',
  });

  assert.strictEqual(result.signal, null, '검증기가 시그널로 비정상 종료되어서는 안 된다');
  assert.strictEqual(result.status, 0, `validate-agents.js는 종료 코드 0이어야 한다 (actual=${result.status})`);

  // peer-reviewer 행이 성공 표시(✅)로 출력되어야 한다.
  const lines = result.stdout.split('\n');
  const peerLine = lines.find((l) => l.includes('peer-reviewer.json'));
  assert.ok(peerLine, '출력에 peer-reviewer.json 항목이 있어야 한다');
  assert.ok(
    peerLine.includes('✅'),
    `peer-reviewer.json이 통과(✅)로 표시되어야 한다 (actual='${peerLine.trim()}')`
  );

  // 전체 요약에 ERROR/WARN이 0이어야 한다.
  assert.ok(result.stdout.includes('ERROR: 0'), '요약에 ERROR: 0이어야 한다');
  assert.ok(result.stdout.includes('WARN:  0'), '요약에 WARN: 0이어야 한다');
});

// ── Codex 모델 핀 정책의 표면 간 일치 (드리프트 방지) ──
//
// 2026-08-01 에 cross-review.sh 에서 `--model gpt-5.6-sol` 핀을 제거했으나(특정 모델에
// 핀하면 그 모델이 없거나 이름이 바뀔 때 조용히 실패하므로), 같은 훅을 설명하는
// hook-reference(en/kr)와 peer-reviewer 지시문은 핀을 계속 안내했다. 문서를 보고
// CODEX_MODEL 을 설정해도 스크립트에 그 변수가 없어 아무 효과가 없었다.
// 스크립트를 단일 출처로 삼아 네 표면이 갈리지 않게 고정한다.
test('Codex 모델 핀 정책이 cross-review.sh 와 문서·에이전트 지시문에서 일치한다 (드리프트 방지)', () => {
  const script = fs.readFileSync(path.join(ROOT, 'agents', 'cli', 'hooks', 'cross-review.sh'), 'utf8');
  const scriptPins = script.includes('--model');

  // 핀 안내는 스크립트의 실제 동작과 일치해야 한다(양방향 — 핀을 되살리면 함께 갱신되도록).
  for (const rel of [
    'agents/cli/global/peer-reviewer.json',
    'agents/ide/peer-reviewer.md',
    'docs/en/hook-reference.md',
    'docs/kr/hook-reference.md',
  ]) {
    const text = fs.readFileSync(path.join(ROOT, ...rel.split('/')), 'utf8');
    assert.strictEqual(
      text.includes('--model gpt-5.6-sol'),
      scriptPins,
      `${rel}: Codex 모델 핀 안내가 cross-review.sh 의 실제 동작과 불일치`,
    );
  }

  // CODEX_MODEL 오버라이드는 스크립트 전용 개념이므로 스크립트를 설명하는 문서만 대상으로 한다.
  const scriptHasEnvOverride = script.includes('CODEX_MODEL');
  for (const rel of ['docs/en/hook-reference.md', 'docs/kr/hook-reference.md']) {
    const text = fs.readFileSync(path.join(ROOT, ...rel.split('/')), 'utf8');
    assert.strictEqual(
      text.includes('CODEX_MODEL'),
      scriptHasEnvOverride,
      `${rel}: CODEX_MODEL 안내가 cross-review.sh 에 존재하지 않는 동작을 설명한다`,
    );
  }
});

test('peer-reviewer 는 외부 CLI 를 읽기 전용으로 부르고, Codex 리뷰를 임시 프롬프트 파일보다 먼저 돌린다', () => {
  // 리뷰 대상은 신뢰할 수 없는 입력이다. claude 는 사용자 기본 모드(예: auto)를 물려받으면 파일을 고칠 수 있고,
  // codex exec 는 사용자 config 의 sandbox 를 따른다. 임시 파일을 먼저 만들면 codex review 가 그걸 미추적 변경으로 본다.
  for (const rel of ['agents/cli/global/peer-reviewer.json', 'agents/ide/peer-reviewer.md']) {
    const raw = fs.readFileSync(path.join(ROOT, ...rel.split('/')), 'utf8');
    const text = rel.endsWith('.json') ? JSON.parse(raw).prompt : raw;
    const usage = text.split('\n').filter((l) => !l.startsWith('- FORBIDDEN:')).join('\n'); // 금지 예시 줄은 제외
    assert.ok(!/claude -p (?!--permission-mode plan)/.test(usage), `${rel}: claude -p 는 항상 --permission-mode plan`);
    assert.ok(!/codex exec (?!--sandbox read-only)/.test(usage), `${rel}: codex exec 는 항상 --sandbox read-only`);
    assert.ok(text.indexOf('codex review --uncommitted') < text.indexOf('**Write the prompt to a temp file**'), `${rel}: Codex 리뷰가 임시 파일 작성보다 앞`);
  }
});
