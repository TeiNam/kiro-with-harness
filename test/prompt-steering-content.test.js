'use strict';

// 오케스트레이터 프롬프트·글로벌 steering 의 계약 검증.
//
// 문체(EARS 형식 등)나 문장 그대로를 고정하지 않는다 — 깨지면 실제 동작이 달라지는 계약만 본다.
//   1) kiro-cli prompt: 한국어 응답 규칙, depends_on DAG 병렬 위임, cross-family(peer-reviewer) 트리거,
//      파이프라인 패턴, effort → Fable(세션 전용) → 옆 순서의 에스컬레이션
//   2) kiro-cli prompt 는 커스텀 오케스트레이터가 부를 수 없는 내장 서브에이전트로 위임하라고 하지 않는다
//      (V3 실측 2026-12-18: 커스텀 에이전트에는 general-task-execution·introspect·validation 이 노출되지 않는다)
//   3) subagent allow 에 peer-reviewer 가 있다(무확인 시작)
//   4) AGENTS.md(저장소 협업 규약 문서)는 korean-language 규칙·always 최소화 원칙과 모순되는 문장을 담지 않는다

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const KIRO_CLI = path.join(ROOT, 'agents', 'cli', 'global', 'kiro-cli.json');
const AGENTS_MD = path.join(ROOT, 'agents', 'AGENTS.md');

const orchestrator = () => JSON.parse(fs.readFileSync(KIRO_CLI, 'utf8'));

test('kiro-cli prompt 는 한국어 응답 규칙을 유지한다', () => {
  assert.match(orchestrator().prompt, /Respond in Korean unless asked otherwise/);
});

test('kiro-cli prompt 는 depends_on DAG 병렬 위임을 지시한다', () => {
  const { prompt } = orchestrator();
  assert.match(prompt, /depends_on[\s\S]*?parallel/i);
  assert.match(prompt, /DAG/);
});

test('kiro-cli prompt 는 교차 모델 리뷰·설계 토론에 peer-reviewer 를 쓴다', () => {
  assert.match(orchestrator().prompt, /Cross-model review or design discussion[\s\S]*?peer-reviewer/i);
});

test('kiro-cli prompt 는 파이프라인 패턴을 유지한다', () => {
  const { prompt } = orchestrator();
  for (const p of ['Standard feature', 'Security audit', 'Cleanup', 'Infra change']) assert.ok(prompt.includes(p), p);
});

test('kiro-cli prompt 의 에스컬레이션은 effort → Fable(세션 전용, 핀 금지) → 다른 패밀리 순서다', () => {
  const { prompt } = orchestrator();
  const i = prompt.indexOf('**inward**');
  const u = prompt.indexOf('**up**');
  const s = prompt.indexOf('**sideways**');
  assert.ok(i !== -1 && u > i && s > u, 'inward → up → sideways 순서');
  assert.match(prompt, /claude-fable-5\.2/);
  assert.match(prompt, /never pin it to an agent/);
});

test('kiro-cli prompt 는 커스텀 오케스트레이터가 부를 수 없는 내장 서브에이전트로 위임하라고 하지 않는다', () => {
  const { prompt, description } = orchestrator();
  for (const text of [prompt, description]) {
    assert.doesNotMatch(text, /context[- ]gathering/i, '내장 context-gathering 은 kiro_default 에만 노출된다');
    assert.doesNotMatch(text, /general[- ]purpose subagent/i);
    assert.doesNotMatch(text, /built-in sub-?agents? \(context/i);
  }
  // 그 사실 자체는 프롬프트에 남아 있어야 한다(왜 탐색을 세션에서 하는지).
  assert.match(prompt, /kiro_default/);
});

test('kiro-cli V3 permissions 의 subagent allow 에 peer-reviewer 가 있고 시작할 수 있다', () => {
  const parsed = orchestrator();
  assert.ok(parsed.tools.includes('*') || parsed.tools.includes('subagent/peer-reviewer'));
  const allow = (parsed.permissions?.rules || []).filter((r) => r.capability === 'subagent' && r.effect === 'allow');
  assert.ok(allow.some((r) => Array.isArray(r.match) && r.match.includes('peer-reviewer')));
});

test('AGENTS.md 는 한국어 응답 규칙·always 최소화 원칙과 모순되는 문장을 담지 않는다', () => {
  const body = fs.readFileSync(AGENTS_MD, 'utf8');
  // 영어 전용 응답 강제 → 글로벌 korean-language 규칙과 모순
  assert.doesNotMatch(body, /respond[^.\n]{0,30}in\s+english|english[\s-]*only|영어로\s*만?\s*(?:응답|답변|대답)|반드시\s*영어로/i);
  // always-inclusion 재정의·승격 → 상시 로딩 최소화 원칙과 모순
  assert.doesNotMatch(body, /inclusion\s*[:=]\s*always|always[\s-]*inclusion|상시\s*로드로?\s*(?:변경|재정의|승격)|always\s*로\s*(?:승격|변경)/i);
});
