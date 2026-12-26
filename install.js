#!/usr/bin/env node
'use strict';

/**
 * Kiro Harness Installer — tier × workload model.
 *
 * 두 축으로 설치한다:
 *   - tier:  cli | ide   (설정 포맷/경로/훅 방식 결정)
 *   - workload: 워크로드 그룹들 (필요한 자산만; scripts/lib/workloads.js GROUPS)
 *
 * 사용:
 *   node install.js cli  [--scope global|workspace] [--workload a,b] [--review-backend kiro|claude|cross] [--target <path>] [--dry-run]
 *   node install.js ide  [--workload a,b] [--review-backend kiro|claude|cross] [--target <path>] [--dry-run]
 *   node install.js --list                          # 워크로드 목록
 *   node install.js --status [--scope global|workspace] [--target <path>]
 *   node install.js --workload all ...              # core 를 제외한 모든 워크로드
 *
 * CLI 기본 scope=global(~/.kiro), IDE 기본 scope=workspace(<project>/.kiro).
 * review-backend 기본 claude(리뷰는 peer-reviewer→claude -p 라우팅). 프로그래밍 에이전트는 항상 Kiro 네이티브.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { isDeepStrictEqual } = require('util');

const HARNESS_ROOT = __dirname;
const { GROUPS, validateGroups } = require(path.join(HARNESS_ROOT, 'scripts/lib/workloads'));
const { CATEGORIES, parseCliFlags: parseCategoryFlags, resolveSelection, categoryFlagNames } = require(path.join(HARNESS_ROOT, 'scripts/lib/categories'));
const { selectAssets, selectMcpServers } = require(path.join(HARNESS_ROOT, 'scripts/lib/select-assets'));
const tiers = require(path.join(HARNESS_ROOT, 'scripts/lib/tiers'));
const { splitFrontmatter, hasWorkloads } = require(path.join(HARNESS_ROOT, 'scripts/lib/tag-assets'));
const { runInteractiveInstall } = require(path.join(HARNESS_ROOT, 'scripts/lib/interactive'));
const { ensureMcpProxy } = require(path.join(HARNESS_ROOT, 'scripts/lib/mcp-proxy'));
const { buildProxyConfig } = require(path.join(HARNESS_ROOT, 'scripts/lib/proxy-config'));
const { mergeMcpConfig } = require(path.join(HARNESS_ROOT, 'scripts/lib/mcp-merge'));
const {
  DEFAULT_PROVIDER,
  PROVIDERS,
  identifierForRole,
  effortForRole,
  modelEffortDefaults,
  familyOfModel,
  isKnownProvider,
  operatingNoteFor,
  providerProfile,
} = require(path.join(HARNESS_ROOT, 'scripts/lib/model-policy'));
const {
  applyModelToAgentJson,
  applyModelToFrontmatter,
  applyTopLevelJsonString,
} = require(path.join(HARNESS_ROOT, 'scripts/lib/model-edits'));

let DRY_RUN = false;
const MANIFEST_FILE = '.harness-manifest.json';
// CLI 티어가 겨냥하는 엔진. V3(통합 하네스) 전용이다 — 에이전트는 V3 네이티브
// 스키마(태그 tools + permissions)로, 훅은 독립 hooks/*.json 으로 설치한다.
const CLI_VERSION = 3;
// CLI 2.x(V2 엔진) 포맷을 마지막으로 설치하던 하네스 커밋(v3.4.0).
const LAST_V2_HARNESS = '6d85d08 (v3.4.0)';
// 하네스 소스 버전(package.json). 설치 시 매니페스트에 sourceVersion 으로 기록해
// --status 에서 설치본이 현재 소스보다 오래됐는지(outdated)를 판정한다.
const HARNESS_VERSION = (() => {
  try { return require(path.join(HARNESS_ROOT, 'package.json')).version || '0.0.0'; }
  catch { return '0.0.0'; }
})();

// ── 파일시스템 유틸 ─────────────────────────────────────────
function ensureDir(dir) {
  if (DRY_RUN) return;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function writeManaged(destAbs, content, kiroRoot, tracked, mode) {
  tracked.add(path.relative(kiroRoot, destAbs));
  if (DRY_RUN) { console.log(`  DRY-RUN: would write ${path.relative(kiroRoot, destAbs)}`); return; }
  ensureDir(path.dirname(destAbs));
  fs.writeFileSync(destAbs, content, 'utf8');
  // writeFileSync 의 mode 는 새 파일에만 적용되므로 기존 파일도 chmod 로 맞춘다.
  if (mode !== undefined) fs.chmodSync(destAbs, mode);
  console.log(`  OK: ${path.relative(kiroRoot, destAbs)}`);
}

function manifestPath(kiroRoot) { return path.join(kiroRoot, MANIFEST_FILE); }

/**
 * semver 대략 비교: a<b→-1, a>b→1, 같으면 0.
 * ponytail: major.minor.patch 숫자 세 파트만 비교하고 prerelease 태그(-beta 등)는
 * 무시한다 — 설치본 outdated 판정에는 이 정도로 충분하다.
 */
function compareSemver(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

function readManifest(kiroRoot) {
  const p = manifestPath(kiroRoot);
  if (!fs.existsSync(p)) return { managedFiles: [] };
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return { managedFiles: [] }; }
}

function writeManifest(kiroRoot, tracked, meta) {
  const p = manifestPath(kiroRoot);
  if (DRY_RUN) { console.log(`  DRY-RUN: would update manifest ${p}`); return; }
  ensureDir(kiroRoot);
  fs.writeFileSync(p, JSON.stringify({ managedFiles: [...tracked].sort(), installedAt: new Date().toISOString(), sourceVersion: HARNESS_VERSION, ...meta }, null, 2) + '\n', 'utf8');
}

function cleanManaged(kiroRoot, keepPrefixes = []) {
  const { managedFiles } = readManifest(kiroRoot);
  let removed = 0;
  for (const rel of managedFiles) {
    if (keepPrefixes.some((p) => rel.startsWith(p))) continue;
    const full = path.join(kiroRoot, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      if (DRY_RUN) { console.log(`  DRY-RUN: would remove ${rel}`); removed++; continue; }
      fs.unlinkSync(full); removed++;
    }
  }
  return removed;
}

/**
 * 하네스가 더는 배포하지 않는 스킬. 매니페스트가 생기기 전 설치본이나 다른 워크로드로 설치했던
 * 스킬은 cleanManaged 가 모르는 고아로 남아, 저장소에서 지운 스킬이 스킬 카탈로그에 계속 뜬다
 * (2026-12-18 실측: ~/.kiro/skills 102개 중 73개가 매니페스트 밖). v5.0.0·v7.0.0 에서 제거한 목록.
 */
const RETIRED_SKILLS = [
  'agent-eval', 'agent-harness-construction', 'agentic-engineering', 'agentic-loops', 'ai-first-engineering',
  'ai-regression-testing', 'analysis-methodology', 'android-clean-architecture', 'api-design', 'archify',
  'architecture-decision-records', 'article-writing', 'backend-patterns', 'blueprint', 'brand-guidelines', 'bun-runtime',
  'carrier-relationship-management', 'codebase-onboarding', 'coding-standards', 'compose-multiplatform-patterns',
  'content-engine', 'content-hash-cache-pattern', 'context-budget', 'cost-aware-llm-pipeline', 'cost-tracking',
  'cpp-coding-standards', 'cpp-testing', 'crosspost', 'customs-trade-compliance', 'dashboard-builder', 'deep-research',
  'deployment-patterns', 'django-patterns', 'django-security', 'django-tdd', 'django-verification', 'documentation-lookup',
  'e2e-testing', 'energy-procurement', 'eval-harness', 'flutter-dart-code-review', 'frontend-patterns', 'git-workflow',
  'golang-patterns', 'golang-testing', 'hexagonal-architecture', 'inventory-demand-planning', 'investor-materials',
  'investor-outreach', 'iterative-retrieval', 'java-coding-standards', 'jpa-patterns', 'kotlin-coroutines-flows',
  'kotlin-exposed-patterns', 'kotlin-ktor-patterns', 'kotlin-patterns', 'kotlin-testing', 'laravel-patterns',
  'laravel-security', 'laravel-tdd', 'laravel-verification', 'lessons-learned', 'logistics-exception-management',
  'markdown-writing', 'market-research', 'mcp-server-patterns', 'mle-workflow', 'nextjs-turbopack', 'nuxt4-patterns',
  'perl-patterns', 'perl-security', 'perl-testing', 'production-scheduling', 'prompt-optimizer', 'python-patterns',
  'python-testing', 'pytorch-patterns', 'quality-nonconformance', 'regex-vs-llm-structured-text', 'returns-reverse-logistics',
  'rust-patterns', 'rust-testing', 'search-first', 'security-review', 'security-scan', 'springboot-patterns',
  'springboot-security', 'springboot-tdd', 'springboot-verification', 'strategic-compact', 'swift-actor-persistence',
  'swift-concurrency-6-2', 'swift-protocol-di-testing', 'swiftui-patterns', 'tdd-workflow', 'terminal-ops',
  'verification-loop', 'video-editing',
];

/** 하네스가 넣은 스킬의 origin 값. 은퇴 72종은 HEAD 기준 harness 69, community 3 이다. */
const HARNESS_ORIGIN = /^origin:\s*["']?(?:harness|community)\b/;

/**
 * RETIRED_SKILLS 중 하네스가 넣은 것만 설치 루트에서 걷어 낸다 — 파일 맨 앞 frontmatter 에 `workloads:` 가
 * 있고 origin 이 harness·community 이며 심볼릭 링크가 아닌 것. 사용자 스킬(`origin: custom`)·브리지
 * (`origin: plugin:`)·외부 설치본은 둔다. 단 이전 매니페스트가 그 SKILL.md 를 관리했다면 origin 과 무관하게
 * workloads 태그가 있으면 하네스가 넣은 것이다(v7.0.0 에서 은퇴한 analysis-methodology 는 `origin: custom` 으로 배포됐다).
 * 지우지 않고 `.harness-retired-<시각>/skills/` 로 옮긴다(되돌릴 수 있게).
 * @returns {string[]} 옮긴(또는 dry-run 에서 옮길) 스킬 이름
 */
function retireSkills(kiroRoot, names = RETIRED_SKILLS) {
  const moved = [];
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const managed = new Set(readManifest(kiroRoot).managedFiles || []);
  for (const name of names) {
    const dir = path.join(kiroRoot, 'skills', name);
    let fm;
    try {
      if (fs.lstatSync(dir).isSymbolicLink()) continue;
      fm = splitFrontmatter(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'));
    } catch { continue; }
    const byManifest = managed.has(`skills/${name}/SKILL.md`);
    // 매니페스트는 SKILL.md 를 바꿔 깐 외부 설치본(workloads 없는 상위판)도 가리킬 수 있어 workloads 태그는 늘 요구한다.
    if (!fm || !hasWorkloads(fm.fmLines) || !(byManifest || fm.fmLines.some((l) => HARNESS_ORIGIN.test(l)))) continue;
    if (DRY_RUN) { console.log(`  DRY-RUN: would retire skills/${name}`); moved.push(name); continue; }
    const dest = path.join(kiroRoot, `.harness-retired-${stamp}`, 'skills', name);
    try {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.renameSync(dir, dest);
      moved.push(name);
    } catch (e) {
      // 다른 볼륨(EXDEV) 등으로 못 옮기면 그대로 둔다 — 설치는 계속한다.
      console.warn(`  WARN: could not retire skills/${name} (${e.code || e.message}) — left in place`);
    }
  }
  return moved;
}

/**
 * 설치 루트를 결정한다.
 * `--target` 은 **스코프와 무관하게** 우선한다 — global 에서 이를 무시하면 테스트나
 * 미리보기 의도로 `--target` 을 준 실행이 조용히 사용자의 실제 `~/.kiro` 를 덮는다
 * (실제로 이 버그로 한 번 덮였다). global 은 target 자체를, workspace 는 그 아래
 * `.kiro` 를 쓴다 — global 의 target 은 "이 경로가 곧 .kiro 루트"라는 의미다.
 * @param {'global'|'workspace'} scope
 * @param {string|null} target --target 값(절대경로) 또는 null
 */
function resolveKiroRoot(scope, target) {
  if (scope === 'global') return target || path.join(os.homedir(), '.kiro');
  return path.join(target || process.cwd(), '.kiro');
}

// ── 계획 실행 ───────────────────────────────────────────────
function executePlan(plan, kiroRoot, tracked) {
  for (const op of plan.ops) {
    let content;
    if (op.type === 'copy') {
      if (!fs.existsSync(op.src)) { console.warn(`  SKIP: source missing ${op.src}`); continue; }
      content = fs.readFileSync(op.src, 'utf8');
    } else if (op.type === 'content') {
      content = op.content;
    } else {
      console.warn(`  SKIP: unknown op type ${op.type}`); continue;
    }
    writeManaged(path.join(kiroRoot, op.destRel), content, kiroRoot, tracked, op.mode);
  }
}

// ── settings/mcp.json 병합 ──────────────────────────────────
// 사용자도 고치는 파일이라 managedFiles 로 관리하지 않는다. 하네스가 넣은 서버만 매니페스트 mcpServers 에 적는다.
const MCP_REL = 'settings/mcp.json';

/**
 * @param {Object|null} op 이번 설치의 mcp.json 계획(없으면 이전에 넣은 하네스 서버만 걷어 낸다)
 * @param {Object} manifest 이전 설치의 매니페스트
 * @returns {Object} 매니페스트에 적을 하네스 서버
 */
function installMcpConfig(kiroRoot, op, manifest) {
  const dest = path.join(kiroRoot, MCP_REL);
  const existing = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : null;
  if (!op && existing === null) return {};
  const servers = op ? JSON.parse(op.content).mcpServers : {};
  // 서버를 기록하지 않던 옛 설치본은 지금 정의와 같은 서버만 하네스 것으로 본다.
  const previous = manifest.mcpServers || ((manifest.managedFiles || []).includes(MCP_REL) ? servers : {});
  const merged = mergeMcpConfig(existing, servers, previous);
  if (merged.error) {
    console.warn(`  WARN: ${MCP_REL} left unchanged, MCP servers not installed (${merged.error}). Fix the file and re-run install.`);
    return previous;
  }
  if (merged.kept.length) console.log(`  MCP: kept your server(s): ${merged.kept.join(', ')}`);
  if (merged.conflicts.length) console.log(`  MCP: same name as a harness server, yours wins: ${merged.conflicts.join(', ')}`);
  const isEmpty = Object.keys(merged.config).length === 1 && Object.keys(merged.config.mcpServers).length === 0;
  const shouldRemove = !op && isEmpty;
  if (DRY_RUN) { console.log(`  DRY-RUN: would ${shouldRemove ? 'remove' : 'merge'} ${MCP_REL}`); return merged.owned; }
  if (shouldRemove) { fs.unlinkSync(dest); return {}; }
  ensureDir(path.dirname(dest));
  fs.writeFileSync(dest, JSON.stringify(merged.config, null, 2) + '\n', 'utf8');
  console.log(`  OK: ${MCP_REL}`);
  return merged.owned;
}

function runPostInstall(cmds) {
  for (const cmd of cmds || []) {
    console.log(`  RUN: ${cmd}`);
    if (DRY_RUN) { console.log('  DRY-RUN: would run (skipped)'); continue; }
    try {
      require('child_process').execSync(cmd, { stdio: 'pipe', timeout: 10000 });
      console.log('  OK: post-install');
    } catch (e) {
      console.warn(`  WARN: post-install failed (${String(e.message).split('\n')[0]}) — run manually: ${cmd}`);
    }
  }
}

// ── 글로벌↔워크스페이스 중복 제거 ──────────────────────────
function opContent(op) {
  if (op.type === 'copy') return fs.existsSync(op.src) ? fs.readFileSync(op.src, 'utf8') : null;
  return op.content;
}

/**
 * 워크스페이스 설치 시, 글로벌(~/.kiro)에 이미 관리 중이며 내용이 바이트 단위로
 * 동일한 파일은 설치 대상에서 제외한다(글로벌에서 상속). 내용이 다르면(예: docker
 * 서버가 추가된 IDE mcp.json) 유지한다 → 안전. 스킬은 **패키지 단위**로만 상속한다 —
 * 파일 하나라도 다르면 그 스킬 디렉터리 전체를 워크스페이스에 둔다(SKILL.md 의 상대 링크 보존).
 */
function dedupAgainstGlobal(ops, scope) {
  if (scope !== 'workspace') return { ops, inherited: 0 };
  const globalKiro = path.join(os.homedir(), '.kiro');
  const gm = readManifest(globalKiro);
  if (!gm.managedFiles || gm.managedFiles.length === 0) return { ops, inherited: 0 };
  const gset = new Set(gm.managedFiles);
  const same = ops.map((op) => {
    // noDedup: 워크스페이스 경로로 참조되는 파일(IDE 훅이 부르는 .kiro/hooks/*.sh)은 글로벌에 같은 내용이 있어도 둔다.
    if (op.destRel === MCP_REL) return isDeepStrictEqual(gm.mcpServers, JSON.parse(op.content).mcpServers);
    if (op.noDedup || !gset.has(op.destRel)) return false;
    const gp = path.join(globalKiro, op.destRel);
    const c = opContent(op);
    return c != null && fs.existsSync(gp) && fs.readFileSync(gp, 'utf8') === c;
  });
  const pkgOf = (rel) => (/^skills\/[^/]+\//.exec(rel) || [null])[0];
  const splitPkgs = new Set(ops.filter((op, i) => !same[i] && pkgOf(op.destRel)).map((op) => pkgOf(op.destRel)));
  const kept = [];
  let inherited = 0;
  ops.forEach((op, i) => {
    if (same[i] && !splitPkgs.has(pkgOf(op.destRel))) { inherited++; return; }
    kept.push(op);
  });
  return { ops: kept, inherited };
}

// ── 프로바이더별 모델·운영 프로필·effort ────────────────────
const PROVIDER_NOTE_START = '<!-- kiro-harness:provider-profile:start -->';
const PROVIDER_NOTE_END = '<!-- kiro-harness:provider-profile:end -->';

/**
 * 운영 노트 블록. model 을 주면 그 모델의 패밀리 노트 + 모델 전용 노트(MODEL_NOTES)를,
 * 생략하면 프로바이더 프로필 노트를 쓴다.
 */
function providerNote(provider, model = null) {
  const profile = providerProfile(provider);
  const lines = model ? operatingNoteFor(model) : profile.operatingNote;
  return [
    PROVIDER_NOTE_START,
    `## Provider profile — ${profile.label}`,
    ...lines.map((line) => `- ${line}`),
    PROVIDER_NOTE_END,
  ].join('\n');
}

function replaceProviderNote(text, block) {
  const start = text.indexOf(PROVIDER_NOTE_START);
  const end = text.indexOf(PROVIDER_NOTE_END, start);
  if (start === -1 || end === -1) return `${text.replace(/\s*$/, '')}\n\n${block}\n`;
  return text.slice(0, start) + block + text.slice(end + PROVIDER_NOTE_END.length);
}

/** 선택한 provider를 설치 산출물에만 적용한다. 저장소의 Claude 기준 소스는 바꾸지 않는다.
 * 운영 노트는 프로바이더가 아니라 **각 에이전트 모델의 패밀리**를 따른다 — mixed 처럼
 * 한 설치 안에 Claude(Opus 5.5)와 GPT(Sol)가 공존하면 에이전트별로 노트가 갈린다. */
function applyProviderToOps(ops, provider) {
  let agents = 0;
  for (const op of ops) {
    if (/^agents\/.+\.json$/.test(op.destRel)) {
      const raw = opContent(op);
      if (raw == null) continue;
      const role = path.basename(op.destRel, '.json');
      const model = identifierForRole(role, provider);
      const modelEdit = applyModelToAgentJson(raw, model);
      if (modelEdit.reason) throw new Error(`${op.destRel}: ${modelEdit.reason}`);
      const parsed = JSON.parse(modelEdit.text);
      const promptEdit = applyTopLevelJsonString(
        modelEdit.text,
        'prompt',
        replaceProviderNote(parsed.prompt, providerNote(familyOfModel(model), model))
      );
      if (promptEdit.reason) throw new Error(`${op.destRel}: ${promptEdit.reason}`);
      op.type = 'content';
      op.content = promptEdit.text;
      delete op.src;
      agents += 1;
    } else if (/^agents\/.+\.md$/.test(op.destRel)) {
      const raw = opContent(op);
      if (raw == null) continue;
      const role = path.basename(op.destRel, '.md');
      const model = identifierForRole(role, provider);
      const modelEdit = applyModelToFrontmatter(raw, model);
      if (modelEdit.reason) throw new Error(`${op.destRel}: ${modelEdit.reason}`);
      op.type = 'content';
      op.content = replaceProviderNote(modelEdit.text, providerNote(familyOfModel(model), model));
      delete op.src;
      agents += 1;
    } else if (op.destRel === 'hooks/cross-review.sh') {
      const raw = opContent(op);
      if (raw == null) continue;
      op.type = 'content';
      op.content = raw.replace(/^HOST_PROVIDER="[^"]*"$/m, `HOST_PROVIDER="${provider}"`);
      delete op.src;
    }
  }
  return agents;
}

function orchestratorModel(provider = DEFAULT_PROVIDER) {
  return identifierForRole('kiro-cli', provider);
}

function printEffortHint(model, provider) {
  const effort = effortForRole('kiro-cli');
  // chat.modelDefaults 는 객체 전체를 교체한다 — 모델별 명령을 따로 주면 서로 덮어쓰므로
  // 이 프로바이더가 쓰는 모든 모델의 effort 를 한 객체로 안내한다(경로는 모델 패밀리별).
  const settings = JSON.stringify(modelEffortDefaults(provider));
  const profile = providerProfile(provider);
  console.log(`  effort: 기본 ${effort} (오케스트레이터 ${model}). max 는 같은 결과에 크레딧·시간만 더 들어(2026-12-18 실측) 세션에서 필요할 때 올립니다.`);
  console.log(`    kiro-cli settings chat.modelDefaults '${settings}'`);
  console.log('    (Kiro 는 effort 를 모델 단위로 적용 — 기존 chat.modelDefaults 객체를 통째로 교체합니다)');
  console.log('    더 깊게: /effort xhigh → max (세션 단위) → 승인된 Enterprise 프로필이면 Fable 5.2 세션(fable-mode 스킬, 핀 금지)');
  console.log(`    그다음은 위가 아니라 옆 — cross-family 우선: ${profile.crossFamilyBackend} (${profile.sameFamilyBackend}는 same-family 보강).`);
}

// ── 워크로드 정규화 ─────────────────────────────────────────
function resolveWorkloads(list) {
  if (list.length === 1 && list[0] === 'all') {
    return GROUPS.filter((g) => g !== 'core');
  }
  validateGroups(list, '--workload');
  return list;
}

// ── 명령: install ──────────────────────────────────────────
function runInstall(opts) {
  const tier = opts.tier;
  const scope = opts.scope || (tier === 'ide' ? 'workspace' : 'global');
  const workloads = resolveWorkloads(opts.workload);
  const reviewBackend = opts.reviewBackend || 'claude';
  const provider = opts.provider || DEFAULT_PROVIDER;
  const cliVersion = CLI_VERSION;
  const useProxy = opts.mcpProxy === true;

  const kiroRoot = resolveKiroRoot(scope, opts.target);
  console.log(`\ntier=${tier} scope=${scope} provider=${provider}${tier === 'cli' ? ` cli-version=${cliVersion}` : ''} workloads=[${workloads.join(',') || 'core'}] review-backend=${reviewBackend}${useProxy ? ' mcp-proxy=on' : ''}`);
  if (tier === 'ide' && opts.cliVersion) {
    console.log('  NOTE: --cli-version 은 CLI 티어에만 의미가 있습니다. IDE 1.0 은 이미 V3 와 같은 에이전트·훅 스키마를 씁니다.');
  }
  console.log(`target: ${kiroRoot}`);
  if (useProxy && tier === 'cli') {
    console.log('  NOTE: --mcp-proxy 는 IDE 티어의 settings/mcp.json 에만 적용됩니다. CLI 티어는 mcp.json 을 생성하지 않아 효과가 없습니다.');
  }
  if (provider === 'mixed' && reviewBackend !== 'kiro') {
    console.log('  NOTE: mixed 의 GPT-5.6 리뷰어(*-reviewer)는 --review-backend kiro 에서만 설치됩니다. 지금 백엔드에서는 리뷰가 peer-reviewer(외부 CLI)로 갑니다.');
  }

  const selection = selectAssets({ root: HARNESS_ROOT, tier, scope, workloads, reviewBackend });
  selection.mcp = selectMcpServers({ root: HARNESS_ROOT, activeGroups: selection.activeGroups, useProxy });
  const plan = tiers.plan(tier, selection, { root: HARNESS_ROOT });

  // 선택한 provider의 모델·운영 노트를 설치 산출물에만 굽는다.
  const profiledAgents = applyProviderToOps(plan.ops, provider);
  console.log(`provider profile: ${providerProfile(provider).label} (${profiledAgents} agent(s) optimized)`);

  const hasOrchestrator = selection.agents.some((a) => a.name === 'kiro-cli');
  const orchModel = orchestratorModel(provider);
  if (hasOrchestrator) {
    console.log(`orchestrator(kiro-cli) model: ${orchModel} (ceiling tier: deep-reasoning)`);
    printEffortHint(orchModel, provider);
  }
  if (tier === 'cli') {
    console.log('  CLI V3: 에이전트는 V3 네이티브(태그 tools + permissions)로, 훅은 독립 hooks/*.json 으로 설치합니다.');
    console.log('    엔진 전환: kiro-cli settings chat.agentEngine v3  (일회성: kiro-cli --v3)');
  }

  // 글로벌↔워크스페이스 중복 제거: 워크스페이스 설치 시 글로벌에 이미 있는 동일 파일은 상속(스킵)
  const dedup = dedupAgainstGlobal(plan.ops, scope);
  const inherited = dedup.inherited;
  plan.ops = dedup.ops;
  if (inherited > 0) console.log(`Inherited from global (skipped): ${inherited} file(s)`);

  ensureDir(kiroRoot);
  // 은퇴 스킬을 먼저 백업 디렉터리로 옮긴다 — cleanManaged 가 매니페스트에 있던 파일을 지우기 전에.
  const retired = retireSkills(kiroRoot);
  if (retired.length) console.log(`Retired ${retired.length} skill(s) the harness no longer ships (moved under .harness-retired-*/): ${retired.join(', ')}`);
  // 은퇴 이름으로 남은 스킬은 하네스 것이 아니다(외부 설치본·심볼릭 링크) — 매니페스트에 옛 경로가 있어도 지우지 않는다.
  const previousManifest = readManifest(kiroRoot);
  const removed = cleanManaged(kiroRoot, [...RETIRED_SKILLS.map((n) => `skills/${n}/`), MCP_REL]);
  if (removed > 0) console.log(`Cleaned ${removed} previously managed file(s).`);

  const tracked = new Set();
  console.log('');
  const mcpOp = plan.ops.find((op) => op.destRel === MCP_REL) || null;
  executePlan({ ...plan, ops: plan.ops.filter((op) => op !== mcpOp) }, kiroRoot, tracked);
  const mcpServers = installMcpConfig(kiroRoot, mcpOp, previousManifest);
  writeManifest(kiroRoot, tracked, { mcpServers, tier, scope, provider, ...(tier === 'cli' ? { cliVersion } : {}), workloads, reviewBackend, mcpProxy: useProxy, ...(hasOrchestrator ? { orchestratorModel: orchModel } : {}) });
  // 기본 모델: 핀이 없는 에이전트(kiro_default·Crew·내장 서브에이전트)는 chat.defaultModel 을 쓴다.
  // 설정이 없으면 서비스 기본값(이전 세대)이 잡히므로 오케스트레이터 모델로 맞춘다.
  if (tier === 'cli' && scope === 'global' && hasOrchestrator) plan.postInstall.push(`kiro-cli settings chat.defaultModel ${orchModel}`);
  // --target 설치는 미리보기·테스트용이다 — 사용자 전역 설정(~/.kiro/settings)을 바꾸는 명령은 실행하지 않고 보여만 준다.
  if (opts.target) {
    for (const cmd of plan.postInstall) console.log(`  SKIP (--target): ${cmd}`);
  } else {
    runPostInstall(plan.postInstall);
  }

  // IDE + --mcp-proxy: 워크로드로 필터한 프록시 config 생성 후 mcp-proxy 컨테이너 보장
  if (useProxy && tier === 'ide') {
    console.log('');
    const { config: proxyConfig, selectedNames } = buildProxyConfig({ root: HARNESS_ROOT, activeGroups: selection.activeGroups });
    const genPath = path.join(HARNESS_ROOT, 'mcp-proxy', 'config.generated.json');
    if (DRY_RUN) {
      console.log(`  DRY-RUN: would write mcp-proxy/config.generated.json (${selectedNames.length} backends: ${selectedNames.join(', ') || 'none'})`);
    } else {
      fs.writeFileSync(genPath, JSON.stringify(proxyConfig, null, 2) + '\n', 'utf8');
      console.log(`  proxy config: ${selectedNames.length} backends → mcp-proxy/config.generated.json (${selectedNames.join(', ') || 'none'})`);
    }
    ensureMcpProxy({ root: HARNESS_ROOT, dryRun: DRY_RUN });
  }

  if (DRY_RUN) {
    console.log(`\nDRY-RUN complete. ${tracked.size} file(s) would be written. Re-run without --dry-run to apply.`);
    return;
  }
  console.log(`\nDone. ${tracked.size} managed file(s) written to ${kiroRoot}.`);
  console.log(`  agents: ${selection.agents.length}, skills: ${selection.skills.length}`);
}

// ── 명령: list ─────────────────────────────────────────────
function listWorkloads() {
  console.log('\n설치 카테고리 (대분류 → 중분류 → 소분류; core 는 항상 설치):\n');
  for (const cat of CATEGORIES) {
    console.log(`  ■ ${cat.label}   --category=${cat.id}`);
    for (const sub of cat.subOptions || []) {
      if (sub.detailOptions && sub.detailOptions.length) {
        console.log(`     ├─ ${sub.label}   --${cat.id}=${sub.id} (소분류↓)`);
        for (const det of sub.detailOptions) {
          console.log(`     │    · ${det.label}   --${cat.id}-${sub.id}=${det.id} → [${det.workloads.join(',')}]`);
        }
      } else {
        console.log(`     ├─ ${sub.label}   --${cat.id}=${sub.id} → [${sub.workloads.join(',')}]`);
      }
    }
  }
  console.log('  저수준: --workload=<키,...> 로 워크로드 키 직접 지정도 가능 (기존 표면 유지)\n');
  console.log('사용: node install.js cli --category=cloud --dev=rust  |  node install.js ide --data=postgres\n');
}

// ── 명령: status ───────────────────────────────────────────
function showStatus(opts) {
  const scope = opts.scope || 'workspace';
  const kiroRoot = resolveKiroRoot(scope, opts.target);
  console.log(`\nHarness status: ${kiroRoot} (scope: ${scope})\n`);
  const m = readManifest(kiroRoot);
  if (!m.managedFiles || m.managedFiles.length === 0) {
    console.log('  (no harness manifest — not installed)\n');
    return;
  }
  console.log(`  tier: ${m.tier || '?'}  provider: ${m.provider || DEFAULT_PROVIDER}${m.cliVersion ? `  cli-version: ${m.cliVersion}` : ''}  workloads: [${(m.workloads || []).join(',') || 'core'}]  review-backend: ${m.reviewBackend || '?'}${m.mcpProxy ? '  mcp-proxy: on' : ''}${m.orchestratorModel ? `  orchestrator: ${m.orchestratorModel}` : ''}`);
  console.log(`  managed files: ${m.managedFiles.length}`);
  if (m.installedAt) console.log(`  installed at: ${m.installedAt}`);
  // 설치 버전 vs 현재 소스 버전 — outdated(갱신 필요) 판정
  if (m.sourceVersion) {
    const cmp = compareSemver(m.sourceVersion, HARNESS_VERSION);
    const note = cmp < 0 ? ` — ⚠ outdated, source is now v${HARNESS_VERSION} (re-run install to update)`
      : cmp > 0 ? ` — ahead of source v${HARNESS_VERSION}`
        : ' — up to date';
    console.log(`  version: installed v${m.sourceVersion}${note}`);
  } else {
    console.log(`  version: (installed before version tracking) — re-run install to record v${HARNESS_VERSION}`);
  }
  const byTop = {};
  for (const rel of m.managedFiles) { const t = rel.split('/')[0]; byTop[t] = (byTop[t] || 0) + 1; }
  console.log(`  by dir: ${Object.entries(byTop).map(([k, v]) => `${k}=${v}`).join(', ')}\n`);
}

// ── 명령: intro ────────────────────────────────────────────
function printIntro() {
  console.log([
    '',
    'Kiro Harness — tier × category installer',
    '',
    '  CLI 전용 (kiro-cli chat):',
    '    node install.js cli --scope global  --category=cloud --dev=rust   # ~/.kiro 글로벌',
    '    node install.js cli --scope workspace --dev=rust                  # 프로젝트 .kiro',
    '',
    '  IDE 전용 (Kiro IDE):',
    '    node install.js ide --dev=python --category=cloud                 # 프로젝트 .kiro',
    '    node install.js ide --category=cloud,writing --mcp-proxy          # MCP를 로컬 mcp-proxy 경유로',
    '',
    '  카테고리 선택 (대분류 → 중분류 → 소분류):',
    '    --category=dev,cloud,ai,data,research,writing   대분류 (전체 하위 포함)',
    '    --dev=frontend,rust --data=postgres             중분류',
    '    --writing-social=voice                          소분류 (3단; 세분화가 있는 중분류만)',
    '    --workload=<키,...> | all                       워크로드 키 직접 지정(저수준)',
    '',
    '  옵션:',
    '    --provider anthropic|openai|mixed 모델 패밀리(기본 anthropic). anthropic=Claude Opus/Sonnet/Haiku 5.5, openai=GPT-5.6 Sol/Terra/Luna,',
    '                                   mixed=작성·조율은 Claude 티어 + 리뷰·판정 역할만 같은 티어의 GPT-5.6(Sol/Terra)',
    '    (CLI 티어는 Kiro CLI V3 전용 — 에이전트는 V3 네이티브 스키마, 훅은 독립 .kiro/hooks/*.json)',
    '    --review-backend kiro|claude|cross  리뷰 백엔드(기본 claude=peer-reviewer→claude -p; cross=claude+codex 3-way + cross-review.sh 온디맨드)',
    '    --mcp-proxy                    IDE 티어: mcp.json을 mcp-proxy(:9090) 경유로 생성 + 프록시 컨테이너 자동 보장(없으면 docker compose up -d, 있으면 스킵). mcp-proxy/README.md',
    '    --target <path>                설치 위치. global=이 경로가 곧 .kiro 루트(기본 ~/.kiro), workspace=이 경로 아래 .kiro(기본 cwd)',
    '    --dry-run                      변경 미리보기',
    '',
    '  node install.js --list      카테고리 트리 목록',
    '  node install.js --status    설치 상태',
    '',
    '  플러그인 (Claude Code 플러그인 → Kiro 자산):',
    '    node scripts/install-plugins.js --list    처리 방식 확인(네트워크 없음)',
    '    node scripts/install-plugins.js --apply   ~/.kiro/skills 로 설치(기본 dry-run). plugins/README.md',
    '',
    '  대화형 설치: 인자 없이 실행(TTY)하거나 `node install.js -i`',
    '',
  ].join('\n'));
}

// ── CLI 파싱 ───────────────────────────────────────────────
function parseArgs(argv) {
  const opts = { tier: null, scope: null, provider: DEFAULT_PROVIDER, cliVersion: null, workload: [], reviewBackend: null, target: null, dryRun: false, list: false, status: false, intro: false, mcpProxy: false, interactive: false, categoryFlags: {} };
  const catFlagNames = categoryFlagNames(); // 'category' + 대분류 + 소분류 플래그 (categories.js)
  const args = argv.slice(2);
  if (args.length === 0) opts.intro = true;
  for (let i = 0; i < args.length; i++) {
    let a = args[i];
    let inlineVal = null;
    if (a.startsWith('--') && a.includes('=')) { const idx = a.indexOf('='); inlineVal = a.slice(idx + 1); a = a.slice(0, idx); }
    const next = () => (inlineVal !== null ? inlineVal : args[++i]);
    switch (a) {
      case 'cli': case 'ide': opts.tier = a; break;
      case '--tier': opts.tier = next(); break;
      case '--scope': opts.scope = next(); break;
      case '--workload': case '--workloads': opts.workload = String(next() || '').split(',').map((s) => s.trim()).filter(Boolean); break;
      case '--provider': opts.provider = next(); break;
      case '--cli-version': opts.cliVersion = parseInt(next(), 10); break;
      case '--review-backend': opts.reviewBackend = next(); break;
      case '--mcp-proxy': opts.mcpProxy = true; break;
      case '-i': case '--interactive': opts.interactive = true; break;
      case '--target': opts.target = path.resolve(next()); break;
      case '--dry-run': opts.dryRun = true; break;
      case '--list': opts.list = true; break;
      case '--status': opts.status = true; break;
      default:
        if (a.startsWith('--') && catFlagNames.has(a.slice(2))) {
          // 카테고리 플래그: `--dev=rust,go` 또는 bare `--dev`(= 그 대분류 전체).
          // 레퍼런스(select-workloads.js)와 동일하게 인라인 `=` 문법만 값으로 받는다.
          opts.categoryFlags[a.slice(2)] = inlineVal !== null ? inlineVal : '';
        }
        else if (a.startsWith('--')) { console.error(`Unknown flag: ${a}`); process.exit(1); }
        else if (!opts.tier) opts.tier = a;
    }
  }
  // 카테고리 선택 → 워크로드로 해석해 --workload 와 합집합.
  if (Object.keys(opts.categoryFlags).length > 0) {
    const sel = resolveSelection(parseCategoryFlags(opts.categoryFlags));
    const problems = [
      ...sel.unknownCategories.map((c) => `category: ${c}`),
      ...sel.unknownSubs.map((s) => `sub-option: ${s}`),
      ...sel.unknownDetails.map((d) => `detail: ${d}`),
    ];
    if (problems.length) {
      console.error(`Unknown category selection — ${problems.join(', ')}`);
      console.error(`유효한 플래그: ${[...catFlagNames].map((n) => `--${n}`).join(', ')} (node install.js --list 로 트리 확인)`);
      process.exit(1);
    }
    opts.workload = [...new Set([...opts.workload, ...sel.workloads])];
  }
  if (opts.scope && !['global', 'workspace'].includes(opts.scope)) { console.error(`Invalid --scope: ${opts.scope}`); process.exit(1); }
  if (!isKnownProvider(opts.provider)) { console.error(`Invalid --provider: ${opts.provider} (use ${PROVIDERS.join('|')})`); process.exit(1); }
  if (opts.cliVersion !== null && opts.cliVersion !== CLI_VERSION) {
    if (opts.cliVersion === 2) {
      console.error(`Invalid --cli-version: 2 — CLI 2.x(V2 엔진) 포맷 설치는 지원을 종료했습니다. 이 하네스는 Kiro CLI V3 전용입니다.`);
      console.error(`  V2 포맷이 꼭 필요하면 하네스 커밋 ${LAST_V2_HARNESS} 를 체크아웃해 설치하세요.`);
    } else {
      console.error(`Invalid --cli-version: ${opts.cliVersion} (only ${CLI_VERSION} is supported)`);
    }
    process.exit(1);
  }
  if (opts.reviewBackend && !['kiro', 'claude', 'cross'].includes(opts.reviewBackend)) { console.error(`Invalid --review-backend: ${opts.reviewBackend} (use kiro|claude|cross)`); process.exit(1); }
  return opts;
}

async function main(argv = process.argv) {
  const opts = parseArgs(argv);
  DRY_RUN = opts.dryRun;
  console.log('Kiro Harness Installer (tier × workload)');
  if (DRY_RUN) console.log('** DRY-RUN — 변경 없이 미리보기 **');

  if (opts.list) return listWorkloads();
  if (opts.status) return showStatus(opts);

  // 대화형: -i 명시, 또는 tier 미지정 + TTY(파이프/CI 아님).
  const wantInteractive = opts.interactive || (!opts.tier && Boolean(process.stdin.isTTY));
  if (wantInteractive) {
    if (!process.stdin.isTTY) {
      console.error('대화형 설치는 TTY가 필요합니다. 플래그로 지정하세요 (예: node install.js cli --workload=core). 목록: node install.js --list');
      process.exit(1);
    }
    let chosen;
    try {
      chosen = await runInteractiveInstall({ dryRun: opts.dryRun, target: opts.target });
    } catch (e) {
      console.error(`\nERROR: ${e.message}`);
      process.exit(1);
    }
    if (!chosen) { console.log('\n설치를 취소했습니다.'); return; }
    DRY_RUN = chosen.dryRun === true;
    try {
      runInstall(chosen);
    } catch (e) {
      console.error(`\nERROR: ${e.message}`);
      process.exit(1);
    }
    return;
  }

  if (opts.intro || !opts.tier) return printIntro();
  if (!['cli', 'ide'].includes(opts.tier)) { console.error(`Unknown tier: ${opts.tier} (use cli|ide)`); process.exit(1); }

  try {
    runInstall(opts);
  } catch (e) {
    console.error(`\nERROR: ${e.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch((e) => { console.error(`\nERROR: ${e.message}`); process.exit(1); });
}

module.exports = {
  parseArgs, resolveWorkloads, resolveKiroRoot, executePlan,
  readManifest, cleanManaged, retireSkills, RETIRED_SKILLS, runInstall, main,
  opContent, dedupAgainstGlobal, compareSemver, HARNESS_VERSION,
  applyProviderToOps, providerNote, orchestratorModel,
  setDryRun: (v) => { DRY_RUN = v; },
};
