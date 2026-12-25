#!/usr/bin/env node
'use strict';

/**
 * tiers.js — 선택된 자산을 "설치 작업(op) 목록"으로 변환하는 티어별 계획기.
 *
 * 쓰기는 하지 않는다. install.js 가 ops 를 받아 writeManaged(매니페스트/ dry-run)
 * 로 실행한다. 순수 계획 → 단독 검증 가능.
 *
 * op 형태 (destRel 은 설치 .kiro 루트 기준):
 *   { type:'copy',    src:<abs>,        destRel:'agents/devops.json' }
 *   { type:'content', destRel:'steering/docker-patterns.md', content:'...' }
 * postInstall: 설치 후 실행할 셸 명령 배열(예: 기본 에이전트 지정).
 *
 * 티어 차이:
 *   - CLI: V3 네이티브 JSON 에이전트(verbatim copy) + 스킬 디렉터리(skill:// progressive) +
 *          게이트 훅 스크립트 + 독립 훅 파일(hooks/*.json, v1 스키마, PascalCase trigger).
 *          글로벌 MCP 불필요(mcp.json 미생성; IDE 전용).
 *   - IDE: MD 에이전트 + 스킬 디렉터리(.kiro/skills — IDE 도 Agent Skills 네이티브) + 언어 rules(fileMatch) +
 *          core steering(always) + hooks(v1 JSON, IDE 1.0 포맷) + mcp.json(general+docker).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

// ── 공용 헬퍼 ───────────────────────────────────────────────
function stripFrontmatter(content) {
  if (!content.startsWith('---')) return content;
  const end = content.indexOf('---', 3);
  if (end === -1) return content;
  return content.slice(end + 3).trim();
}

function readSource(root, relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
}

/** 디렉터리를 재귀적으로 walk 해 파일 절대경로 목록 반환. */
function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__pycache__') continue; // 스킬 스크립트를 로컬에서 돌리면 생기는 캐시 — 설치하지 않는다
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// 언어당 digest 한 파일(v8.0.0 — 일반론을 빼고 하우스 규약·안전 규칙·최신 사실만 남겼다).
const RULE_FILES = new Set(['rules.md']);

/** 언어 워크로드 → rules/ 폴더 + fileMatch 패턴 + 출력 파일명. */
const LANG_RULES = {
  python:     { dir: 'rules/python',     fileMatch: '**/*.py,**/*.pyi',                     out: 'python-rules.md' },
  typescript: { dir: 'rules/typescript', fileMatch: '**/*.ts,**/*.tsx,**/*.mts,**/*.cts,**/*.js,**/*.jsx,**/*.mjs,**/*.cjs', out: 'typescript-rules.md' },
  go:         { dir: 'rules/golang',     fileMatch: '**/*.go',                              out: 'golang-rules.md' },
  rust:       { dir: 'rules/rust',       fileMatch: '**/*.rs',                              out: 'rust-rules.md' },
  java:       { dir: 'rules/java',       fileMatch: '**/*.java',                            out: 'java-rules.md' },
  kotlin:     { dir: 'rules/kotlin',     fileMatch: '**/*.kt',                              out: 'kotlin-rules.md' },
  swift:      { dir: 'rules/swift',      fileMatch: '**/*.swift',                           out: 'swift-rules.md' },
  php:        { dir: 'rules/php',        fileMatch: '**/*.php',                             out: 'php-rules.md' },
  cpp:        { dir: 'rules/cpp',        fileMatch: '**/*.cpp,**/*.hpp,**/*.cc,**/*.hh,**/*.cxx', out: 'cpp-rules.md' },
  csharp:     { dir: 'rules/csharp',     fileMatch: '**/*.cs',                              out: 'csharp-rules.md' },
  perl:       { dir: 'rules/perl',       fileMatch: '**/*.pl,**/*.pm,**/*.t',               out: 'perl-rules.md' },
};

/** rules/common 의 always-on 베이스라인(IDE steering) — v2 최소화: 상시 로딩은
 *  압축 digest(minimal-core) + ponytail 두 파일만. 나머지 규칙(coding-style,
 *  security, testing, git-workflow, product)은 digest 가 요약하며, 상세본은
 *  스킬/훅/규약이 담당한다. */
const CORE_RULES = ['minimal-core.md', 'ponytail.md'];

/**
 * IDE 최소 훅 세트 (IDE 1.0 v1 JSON) — CLI 티어와 같은 게이트 스크립트를 command 액션으로 돌린다.
 * IDE 의 command 액션은 프로젝트 루트에서 실행되고 stdin 으로 이벤트 JSON(tool_name·tool_input)을 받으며,
 * PreToolUse 에서 exit 2 면 도구 호출을 막는다(kiro.dev/docs/ide/whats-new-v1/hooks). 이전의 agent(askAgent)
 * 액션은 막지 못하면서 쓰기·셸 호출마다 프롬프트와 입력 사본을 대화에 쌓아 크레딧을 썼다(v8.0.0 에서 교체).
 * 스크립트는 `bash` 로 부르므로 실행 비트를 주지 않는다. event 는 레거시 표기, hookJson() 이 v1 trigger 로 바꾼다.
 */
const IDE_HOOKS = [
  { id: 'pre-write-guard', name: 'Pre-Write Guard', event: 'preToolUse', matcher: 'write', action: 'runCommand', script: 'pre-write-guard.sh', command: 'bash .kiro/hooks/pre-write-guard.sh', timeout: 5 },
  { id: 'git-pipeline-guard', name: 'Git Pipeline Guard (default-branch push gate)', event: 'preToolUse', matcher: 'shell', action: 'runCommand', script: 'pre-push-guard.sh', command: 'bash .kiro/hooks/pre-push-guard.sh', timeout: 8 },
];

/** 레거시 이벤트명 → IDE 1.0 v1 trigger 매핑. */
const HOOK_TRIGGER = {
  preToolUse: 'PreToolUse',
  postToolUse: 'PostToolUse',
  agentStop: 'Stop',
  promptSubmit: 'UserPromptSubmit',
  fileCreated: 'PostFileCreate',
  fileEdited: 'PostFileSave',
  fileDeleted: 'PostFileDelete',
  preTaskExecution: 'PreTaskExec',
  postTaskExecution: 'PostTaskExec',
};

function hookJson(h) {
  const hook = {
    name: h.name,
    description: h.description || h.name,
    trigger: HOOK_TRIGGER[h.event] || h.event,
  };
  if (h.matcher) hook.matcher = h.matcher;
  hook.action = h.action === 'runCommand'
    ? { type: 'command', command: h.command }
    : { type: 'agent', prompt: h.prompt };
  if (h.timeout != null) hook.timeout = h.timeout;
  hook.enabled = true;
  return JSON.stringify({ version: 'v1', hooks: [hook] }, null, 2) + '\n';
}

function mcpJsonContent({ general, devops, proxy }) {
  const mcpServers = {};
  // proxy(중앙 프록시 :9090) 먼저 — general/devops 의 동명 서버는 select 단계에서 이미 제외됨
  for (const [k, v] of Object.entries(proxy || {})) mcpServers[k] = v;
  for (const [k, v] of Object.entries(general || {})) mcpServers[k] = v;
  // devops — select 단계에서 런타임 키만 남긴 온디맨드 stdio 정의를 그대로 싣는다
  for (const [k, v] of Object.entries(devops || {})) mcpServers[k] = v;
  return JSON.stringify({ mcpServers }, null, 2) + '\n';
}

// ── cross 리뷰 스크립트 op(CLI/IDE 공용) ────────────────────
/** cross 리뷰 백엔드일 때 온디맨드 3-way 교차리뷰 스크립트 설치 op(그 외 null).
 *  자동 훅이 아니라 필요 시 `bash .kiro/hooks/cross-review.sh` 로 실행하는 스크립트다. */
function crossReviewScriptOp(root, selection) {
  if (selection.reviewBackend !== 'cross') return null;
  const src = path.join(root, 'agents/cli/hooks/cross-review.sh');
  if (!fs.existsSync(src)) return null;
  // 0o644 를 명시해 예전 설치본의 실행 비트도 지운다 — 실행 가능하면 Kiro Crew 가 헤더 없는 이 스크립트를
  // 모든 도구 호출의 preToolUse 훅으로 자동 가져온다(호출마다 codex·claude 실행).
  return { type: 'copy', src, destRel: 'hooks/cross-review.sh', mode: 0o644, label: 'hook cross-review' };
}

// ── CLI 티어 계획 ───────────────────────────────────────────
/**
 * CLI V3 게이트 훅 파일 op 2개를 만든다.
 * V3 는 에이전트 프로필 밖의 독립 `hooks/*.json`(version v1, PascalCase trigger)을 읽고,
 * 글로벌(`~/.kiro/hooks/`) 훅은 모든 에이전트·서브에이전트 세션에 적용된다.
 * matcher 는 V3 도구 태그(write = fs_write/fs_append/str_replace/delete_file/code,
 * shell = execute_bash/execute_pwsh), command 는 게이트 스크립트를 그대로 실행한다.
 */
function cliHookOps() {
  const mk = (name, matcher, script, timeout) => ({
    type: 'content',
    destRel: `hooks/${name}.json`,
    content: JSON.stringify({
      version: 'v1',
      hooks: [{
        name,
        trigger: 'PreToolUse',
        matcher,
        action: { type: 'command', command: `bash ~/.kiro/hooks/${script}` },
        timeout,
        enabled: true,
      }],
    }, null, 2) + '\n',
    label: `hook ${name}`,
  });
  return [
    mk('pre-write-guard', 'write', 'pre-write-guard.sh', 5),
    mk('pre-push-guard', 'shell', 'pre-push-guard.sh', 8),
  ];
}

function planCli(selection, { root = ROOT } = {}) {
  const ops = [];
  const postInstall = [];

  // 1) 에이전트(JSON) verbatim copy
  for (const a of selection.agents) {
    ops.push({ type: 'copy', src: path.join(root, a.sourceRel), destRel: `agents/${a.name}.json`, label: `agent ${a.name}` });
  }

  // 2) 스킬 디렉터리 전체 copy (skill:// progressive)
  for (const s of selection.skills) {
    const srcDir = path.join(root, s.sourceRel);
    if (!fs.existsSync(srcDir)) continue;
    for (const f of walkFiles(srcDir)) {
      const rel = path.relative(srcDir, f);
      ops.push({ type: 'copy', src: f, destRel: `skills/${s.name}/${rel.split(path.sep).join('/')}`, label: `skill ${s.name}` });
    }
  }

  // 3) CLI 글로벌은 MCP 불필요: 에이전트가 자체 mcpServers 를 갖고, 글로벌
  //    ~/.kiro/settings/mcp.json 은 IDE 전용이다. CLI 티어가 이를 쓰면 IDE 설정을
  //    덮어쓰므로 mcp.json 을 생성하지 않는다.

  // 4) 항상로딩 글로벌 steering: minimal-core(압축 코어 규칙, IDE 와 같은 digest — AWS/Terraform 게이트 포함)
  //    + ponytail(IDE 와 같은 core 세트). ponytail 은 에이전트 프롬프트 요약본과 겹치지만(1.7k자) 하네스
  //    프롬프트가 없는 kiro_default·Crew 세션에 닿는 유일한 경로라 넣는다.
  //    AGENTS.md 는 넣지 않는다 — 협업 규약은 오케스트레이터 프롬프트에 이미 있어 세션마다 두 번 실린다(8.3k자).
  for (const f of CORE_RULES) {
    const body = readSource(root, `rules/common/${f}`);
    if (body) ops.push({ type: 'content', destRel: `steering/${f}`, content: stripFrontmatter(body) + '\n', label: f.replace(/\.md$/, '') });
  }

  // 5) 오케스트레이터(kiro-cli) 선택 시: 게이트 스크립트 + 독립 훅 파일 + 기본 에이전트 지정
  if (selection.agents.some((a) => a.name === 'kiro-cli')) {
    for (const h of ['pre-write-guard.sh', 'pre-push-guard.sh']) {
      const src = path.join(root, 'agents/cli/hooks', h);
      if (fs.existsSync(src)) {
        // 실행 비트: Kiro Crew 는 ~/.kiro/hooks/*.json 을 읽지 않고, 실행 가능한 *.sh 를 앞 5줄의
        // `# event:`·`# matcher:` 헤더로 자동 가져온다(crew 기본값 agent.kiro_hooks_autoimport=true).
        ops.push({ type: 'copy', src, destRel: `hooks/${h}`, mode: 0o755, label: `hook ${h.replace(/\.sh$/, '')}` });
      }
    }
    ops.push(...cliHookOps());
    postInstall.push('kiro-cli agent set-default kiro-cli');
  }

  // cross 리뷰 백엔드: 온디맨드 3-way 교차리뷰 스크립트 설치(자동 훅 아님)
  const crossOp = crossReviewScriptOp(root, selection);
  if (crossOp) ops.push(crossOp);

  return { ops, postInstall };
}

// ── IDE 티어 계획 ───────────────────────────────────────────
function planIde(selection, { root = ROOT } = {}) {
  const ops = [];

  // 1) 에이전트(MD) verbatim copy
  for (const a of selection.agents) {
    ops.push({ type: 'copy', src: path.join(root, a.sourceRel), destRel: `agents/${a.name}.md`, label: `agent ${a.name}` });
  }

  // 2) core steering (always) — rules/common 베이스라인
  for (const f of CORE_RULES) {
    const body = readSource(root, `rules/common/${f}`);
    if (body) ops.push({ type: 'content', destRel: `steering/${f}`, content: stripFrontmatter(body) + '\n', label: `steering ${f}` });
  }

  // 3) 언어 rules (fileMatch) — 선택된 언어 워크로드만
  for (const g of selection.activeGroups) {
    const lr = LANG_RULES[g];
    if (!lr) continue;
    const dirPath = path.join(root, lr.dir);
    if (!fs.existsSync(dirPath)) continue;
    let body = '';
    for (const file of fs.readdirSync(dirPath).filter((x) => RULE_FILES.has(x)).sort()) {
      const c = readSource(root, path.posix.join(lr.dir, file));
      if (c) body += stripFrontmatter(c) + '\n\n';
    }
    if (body.trim()) {
      const fm = `---\ninclusion: fileMatch\nfileMatchPattern: "${lr.fileMatch}"\n---\n`;
      ops.push({ type: 'content', destRel: `steering/${lr.out}`, content: fm + body.trim() + '\n', label: `lang ${g}` });
    }
  }

  // 4) 스킬 → 워크스페이스 .kiro/skills/ (IDE 도 Agent Skills 를 네이티브로 읽는다 — progressive 로드,
  //    `/스킬명` 슬래시 호출). SKILL.md 만 steering 으로 옮기던 예전 방식은 분할 스킬의 참고 파일
  //    (예: fastapi-backend-best-practices/testing/*.md)을 빠뜨려 링크가 깨졌다. CLI 와 같은 디렉터리 복사로 통일한다.
  for (const s of selection.skills) {
    const srcDir = path.join(root, s.sourceRel);
    if (!fs.existsSync(srcDir)) continue;
    for (const f of walkFiles(srcDir)) {
      const rel = path.relative(srcDir, f);
      ops.push({ type: 'copy', src: f, destRel: `skills/${s.name}/${rel.split(path.sep).join('/')}`, label: `skill ${s.name}` });
    }
  }

  // 5) 최적화 훅 세트 (IDE 1.0 v1 JSON: .kiro/hooks/*.json)
  for (const h of IDE_HOOKS) {
    ops.push({ type: 'content', destRel: `hooks/${h.id}.json`, content: hookJson(h), label: `hook ${h.id}` });
    const src = path.join(root, 'agents/cli/hooks', h.script);
    if (fs.existsSync(src)) ops.push({ type: 'copy', src, destRel: `hooks/${h.script}`, mode: 0o644, noDedup: true, label: `hook ${h.script.replace(/\.sh$/, '')}` });
  }

  // 6) mcp.json — general + docker(워크로드 매칭). IDE 에이전트는 MCP 미보유.
  if (selection.mcp) {
    ops.push({ type: 'content', destRel: 'settings/mcp.json', content: mcpJsonContent(selection.mcp), label: 'mcp.json' });
  }

  // cross 리뷰 백엔드: 온디맨드 3-way 교차리뷰 스크립트 설치(자동 훅 아님)
  const crossOp = crossReviewScriptOp(root, selection);
  if (crossOp) ops.push(crossOp);

  return { ops, postInstall: [] };
}

function plan(tier, selection, opts) {
  if (tier === 'cli') return planCli(selection, opts);
  if (tier === 'ide') return planIde(selection, opts);
  throw new Error(`Unknown tier: ${tier} (use cli|ide)`);
}

module.exports = {
  ROOT,
  stripFrontmatter,
  walkFiles,
  LANG_RULES,
  CORE_RULES,
  IDE_HOOKS,
  mcpJsonContent,
  cliHookOps,
  planCli,
  planIde,
  plan,
};
