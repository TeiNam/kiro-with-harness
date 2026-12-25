'use strict';

// 티어 × 워크로드 설치기 테스트 (프로파일 모델 대체 후 신규 모델 검증).
//   - 선택 엔진: 워크로드 필터 + review-backend 라우팅(리뷰만 kiro/claude, 프로그래밍은 항상 네이티브)
//   - 계획 엔진: CLI=JSON에이전트+스킬+mcp(general), IDE=MD에이전트+steering+훅+mcp(general+docker)
//   - e2e: 임시 타깃 실제 설치 → 파일/매니페스트, 멱등성(재설치 clean), dry-run(쓰기 없음)

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const { selectAssets, selectMcpServers } = require(path.join(ROOT, 'scripts/lib/select-assets'));
const tiers = require(path.join(ROOT, 'scripts/lib/tiers'));
const { compareSemver } = require(path.join(ROOT, 'install.js'));

// e2e 는 실제 install.js 를 실행한다 — 호스트 docker 상태(프록시 컨테이너)를 바꾸지 않도록 프로비저닝만 끈다.
process.env.KIRO_HARNESS_SKIP_PROXY_PROVISION = '1';

function names(arr) { return arr.map((a) => a.name); }
function mkTmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'kh-test-')); }
function runInstall(args) {
  return spawnSync('node', [path.join(ROOT, 'install.js'), ...args], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
}

test('review-backend=claude: 네이티브 리뷰어 제외, peer-reviewer 포함', () => {
  const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python'], reviewBackend: 'claude' });
  const n = names(sel.agents);
  assert.ok(n.includes('peer-reviewer'), 'peer-reviewer 포함되어야 함');
  assert.ok(!n.includes('code-reviewer'), 'code-reviewer 제외');
  assert.ok(!n.includes('security-reviewer'), 'security-reviewer 제외');
});

test('review-backend=kiro: 네이티브 리뷰어 포함', () => {
  const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python'], reviewBackend: 'kiro' });
  const n = names(sel.agents);
  assert.ok(n.includes('code-reviewer') && n.includes('security-reviewer'), '네이티브 리뷰어 포함');
});

test('review-backend=cross: 네이티브 리뷰어 제외, peer-reviewer 포함(claude와 동일 라우팅)', () => {
  const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python'], reviewBackend: 'cross' });
  const n = names(sel.agents);
  assert.ok(n.includes('peer-reviewer'), 'peer-reviewer 포함되어야 함');
  assert.ok(!n.includes('code-reviewer'), 'code-reviewer 제외');
  assert.ok(!n.includes('security-reviewer'), 'security-reviewer 제외');
});

test('review-backend=cross: 온디맨드 cross-review.sh 스크립트가 CLI/IDE에 설치된다', () => {
  for (const [tier, scope] of [['cli', 'global'], ['ide', 'workspace']]) {
    const sel = selectAssets({ root: ROOT, tier, scope, workloads: ['python'], reviewBackend: 'cross' });
    sel.mcp = selectMcpServers({ root: ROOT, activeGroups: sel.activeGroups });
    const plan = tiers.plan(tier, sel, { root: ROOT });
    const op = plan.ops.find((o) => o.destRel === 'hooks/cross-review.sh');
    assert.ok(op, `${tier}: hooks/cross-review.sh 설치되어야 함`);
    assert.strictEqual(op.type, 'copy', `${tier}: cross-review.sh는 copy op`);
  }
});

test('review-backend=claude/kiro: cross-review.sh 미설치(자동 강제 아님)', () => {
  for (const rb of ['claude', 'kiro']) {
    const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python'], reviewBackend: rb });
    sel.mcp = selectMcpServers({ root: ROOT, activeGroups: sel.activeGroups });
    const plan = tiers.plan('ide', sel, { root: ROOT });
    assert.ok(!plan.ops.some((o) => o.destRel === 'hooks/cross-review.sh'), `${rb}: cross-review.sh 미설치여야 함`);
  }
});

test('프로그래밍/빌드 에이전트는 review-backend 무관하게 항상 설치', () => {
  for (const rb of ['kiro', 'claude']) {
    const sel = selectAssets({ root: ROOT, tier: 'cli', scope: 'workspace', workloads: ['rust'], reviewBackend: rb });
    const n = names(sel.agents);
    assert.ok(n.includes('build-error-resolver'), `build-error-resolver (${rb})`);
    assert.ok(n.includes('e2e-runner'), `e2e-runner (${rb})`);
  }
});

test('워크로드 필터: rust 선택 시 mongodb 자산 미포함', () => {
  const sel = selectAssets({ root: ROOT, tier: 'cli', scope: 'workspace', workloads: ['rust'], reviewBackend: 'kiro' });
  const n = names(sel.agents);
  assert.ok(!n.includes('database-reviewer'), 'database-reviewer 미포함');
  assert.ok(!names(sel.skills).includes('mongodb-patterns'), 'mongodb 스킬 미포함');
});

test('CLI 계획: .kiro.hook 없음 + pre-write-guard 스크립트 + mcp.json 미생성(글로벌 MCP 불필요)', () => {
  const sel = selectAssets({ root: ROOT, tier: 'cli', scope: 'global', workloads: ['cloud'], reviewBackend: 'claude' });
  sel.mcp = selectMcpServers({ root: ROOT, activeGroups: sel.activeGroups });
  const plan = tiers.plan('cli', sel, { root: ROOT });
  assert.ok(!plan.ops.some((o) => o.destRel.endsWith('.kiro.hook')), 'CLI는 .kiro.hook 미생성(훅은 V3 독립 hooks/*.json)');
  assert.ok(plan.ops.some((o) => o.destRel === 'hooks/pre-write-guard.sh'), 'pre-write-guard 훅 스크립트 설치');
  assert.ok(!plan.ops.some((o) => o.destRel === 'settings/mcp.json'), 'CLI 글로벌은 mcp.json 미생성(IDE 전용)');
  assert.ok(plan.ops.some((o) => o.destRel === 'steering/minimal-core.md'), 'minimal-core 는 서브에이전트의 유일한 보안·git·AWS 규칙 출처라 설치');
  assert.ok(!plan.ops.some((o) => o.destRel === 'steering/AGENTS.md'), 'AGENTS.md 는 오케스트레이터 프롬프트에 이미 있어 steering 으로 중복 설치하지 않는다');
  assert.ok(plan.ops.some((o) => o.destRel === 'steering/ponytail.md'), 'ponytail 은 kiro_default·Crew 세션에도 닿도록 steering 으로 설치');
  assert.ok(plan.postInstall.includes('kiro-cli agent set-default kiro-cli'), 'orchestrator 기본 지정');
});

test('IDE 계획: 훅 + steering(always/fileMatch) + mcp.json(general+docker)', () => {
  const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python', 'cloud'], reviewBackend: 'kiro' });
  sel.mcp = selectMcpServers({ root: ROOT, activeGroups: sel.activeGroups });
  const plan = tiers.plan('ide', sel, { root: ROOT });
  assert.ok(plan.ops.some((o) => o.destRel.startsWith('hooks/')), 'IDE는 .kiro.hook 생성');
  assert.ok(plan.ops.some((o) => o.destRel === 'steering/minimal-core.md'), 'core steering (v2 minimal digest)');
  assert.ok(plan.ops.some((o) => o.destRel === 'steering/ponytail.md'), 'ponytail core steering');
  assert.ok(plan.ops.some((o) => o.destRel === 'steering/python-rules.md'), 'python fileMatch steering');
  const mcpOp = plan.ops.find((o) => o.destRel === 'settings/mcp.json');
  assert.ok(mcpOp && mcpOp.content.includes('terraform'), 'cloud → docker MCP(terraform) 포함');
});

test('MCP general 워크로드 스코핑: mcpydoc→python, cloudflare-docs→cloud, token-optimizer 제거', () => {
  const core = selectMcpServers({ root: ROOT, activeGroups: ['core'] });
  assert.deepStrictEqual(Object.keys(core.general), [], 'core 전용은 general MCP 없음');

  const py = selectMcpServers({ root: ROOT, activeGroups: ['core', 'python'] });
  assert.ok(py.general.mcpydoc, 'python → mcpydoc 포함');
  assert.ok(!py.general['cloudflare-docs'], 'python → cloudflare-docs 미포함');

  const cl = selectMcpServers({ root: ROOT, activeGroups: ['core', 'cloud'] });
  assert.ok(cl.general['cloudflare-docs'], 'cloud → cloudflare-docs 포함');
  assert.ok(!cl.general.mcpydoc, 'cloud → mcpydoc 미포함');
  assert.ok(!('workloads' in cl.general['cloudflare-docs']), 'workloads 제어필드는 출력에서 제거');

  for (const g of [core, py, cl]) assert.ok(!g.general['token-optimizer'], 'token-optimizer 카탈로그에서 제거됨');
});

test('e2e: 기본 claude — 네이티브 리뷰어 미설치, 멱등성, dry-run 무쓰기', () => {
  const tmp = mkTmp();
  try {
    const r1 = runInstall(['ide', '--workload=python', `--target=${tmp}`]);
    assert.strictEqual(r1.status, 0);
    const kiro = path.join(tmp, '.kiro');
    const m1 = JSON.parse(fs.readFileSync(path.join(kiro, '.harness-manifest.json'), 'utf8'));
    assert.strictEqual(m1.tier, 'ide');
    assert.strictEqual(m1.reviewBackend, 'claude');
    assert.ok(!fs.existsSync(path.join(kiro, 'agents', 'code-reviewer.md')), 'claude 모드: code-reviewer 미설치');
    assert.ok(fs.existsSync(path.join(kiro, 'agents', 'peer-reviewer.md')), 'claude 모드: peer-reviewer 설치');

    // 멱등성: 재설치 후 파일 수 동일
    const countFiles = (d) => fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).filter((f) => fs.statSync(path.join(d, f)).isFile()).length : 0;
    const before = countFiles(kiro);
    const r2 = runInstall(['ide', '--workload=python', `--target=${tmp}`]);
    assert.strictEqual(r2.status, 0);
    assert.ok(/Cleaned \d+ previously managed/.test(r2.stdout), '재설치 시 clean 수행');
    assert.strictEqual(countFiles(kiro), before, '멱등: 파일 수 동일');

    // dry-run: 별도 타깃에 쓰기 없어야 함
    const tmp2 = mkTmp();
    try {
      const r3 = runInstall(['ide', '--workload=python', `--target=${tmp2}`, '--dry-run']);
      assert.strictEqual(r3.status, 0);
      assert.ok(!fs.existsSync(path.join(tmp2, '.kiro')), 'dry-run: 파일 미생성');
    } finally {
      fs.rmSync(tmp2, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('e2e: 워크스페이스 설치가 글로벌과 동일한 파일을 상속(dedup)한다', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-home-'));
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-ws-'));
  try {
    const env = { ...process.env, HOME: home };
    const g = spawnSync('node', [path.join(ROOT, 'install.js'), 'cli', '--scope=global', '--workload=core'], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });
    assert.strictEqual(g.status, 0, `global install exit 0 (${g.stderr})`);
    const w = spawnSync('node', [path.join(ROOT, 'install.js'), 'cli', '--scope=workspace', '--workload=core', `--target=${ws}`], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });
    assert.strictEqual(w.status, 0, `workspace install exit 0 (${w.stderr})`);
    assert.match(w.stdout, /Inherited from global \(skipped\): \d+ file/, '글로벌과 동일한 파일은 상속(dedup)되어야 한다');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('버전 비교: compareSemver 는 major.minor.patch 순서로 비교(prerelease 무시)', () => {
  assert.strictEqual(compareSemver('1.0.0', '1.0.0'), 0, '동일');
  assert.strictEqual(compareSemver('0.9.0', '1.0.0'), -1, 'older');
  assert.strictEqual(compareSemver('1.2.0', '1.1.9'), 1, 'minor 우선');
  assert.strictEqual(compareSemver('2.0.0', '1.9.9'), 1, 'major 우선');
  assert.strictEqual(compareSemver('1.0.0-beta', '1.0.0'), 0, 'prerelease 태그 무시');
});

test('e2e: 매니페스트에 sourceVersion 기록 + --status 가 버전/outdated 를 감지', () => {
  const pkgVersion = require(path.join(ROOT, 'package.json')).version;
  const tmp = mkTmp();
  try {
    const r1 = runInstall(['ide', '--workload=core', `--target=${tmp}`]);
    assert.strictEqual(r1.status, 0, `install exit 0 (${r1.stderr})`);
    const mfPath = path.join(tmp, '.kiro', '.harness-manifest.json');
    const m = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    assert.strictEqual(m.sourceVersion, pkgVersion, '매니페스트 sourceVersion === package.json version');

    // --status: 설치 버전 표시 + up to date
    const s1 = runInstall(['--status', '--scope=workspace', `--target=${tmp}`]);
    assert.strictEqual(s1.status, 0);
    assert.ok(s1.stdout.includes(`installed v${pkgVersion}`), 'status 에 설치 버전 표시');
    assert.match(s1.stdout, /up to date/, 'status: up to date');

    // sourceVersion 을 낮춰 재조회 → outdated 감지
    m.sourceVersion = '0.0.1';
    fs.writeFileSync(mfPath, JSON.stringify(m, null, 2));
    const s2 = runInstall(['--status', '--scope=workspace', `--target=${tmp}`]);
    assert.match(s2.stdout, /outdated/, 'status: outdated 감지');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('e2e: 오케스트레이터(kiro-cli) 모델은 정책 천장 티어로 고정되고 effort 안내가 출력된다', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-fm-'));
  try {
    const env = { ...process.env, HOME: home };
    const kiroCli = path.join(home, '.kiro', 'agents', 'kiro-cli.json');
    const manifest = path.join(home, '.kiro', '.harness-manifest.json');
    const { tierIdentifier, effortForRole } = require('../scripts/lib/model-policy');
    const ceiling = tierIdentifier('deep-reasoning');
    const modelOf = () => JSON.parse(fs.readFileSync(kiroCli, 'utf8')).model;
    const run = (extra) => spawnSync('node', [path.join(ROOT, 'install.js'), 'cli', '--scope=global', '--workload=core', ...extra], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });

    const r1 = run([]);
    assert.strictEqual(r1.status, 0, `install exit 0 (${r1.stderr})`);
    assert.strictEqual(modelOf(), ceiling, `오케스트레이터는 천장 티어 모델(${ceiling})`);
    assert.strictEqual(JSON.parse(fs.readFileSync(manifest, 'utf8')).orchestratorModel, ceiling);

    // effort 안내: 실행 가능한 settings 명령을 그대로 보여준다(에이전트 JSON 필드가 아니므로).
    // chat.modelDefaults 는 통째로 교체되므로 세 모델을 한 명령에 담아야 한다.
    assert.match(r1.stdout, /ceiling tier: deep-reasoning/, '천장 티어임을 출력');
    assert.match(r1.stdout, /chat\.modelDefaults/, 'effort 설정 명령을 안내');
    assert.ok(r1.stdout.includes(`"effort":"${effortForRole('kiro-cli')}"`), '권장 effort 값을 안내');
    assert.ok(r1.stdout.includes('"claude-haiku-5.5":{"output_config":{"effort":"medium"}}'), 'Haiku 5.5 는 medium');
    assert.match(r1.stdout, /cross-family/, 'max 위는 옆(cross-family)임을 안내');

    // 제거된 플래그는 거부된다 — 조용히 무시되면 사용자가 잘못된 기대를 갖는다.
    const r2 = run(['--frontier-model=opus5']);
    assert.notStrictEqual(r2.status, 0, '--frontier-model 은 제거되어 거부되어야 한다');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});


test('e2e: --provider=openai는 Sol/Terra/Luna와 GPT 운영 프로필만 설치본에 적용한다', () => {
  const tmp = mkTmp();
  const source = path.join(ROOT, 'agents', 'ide', 'architect.md');
  const before = fs.readFileSync(source, 'utf8');
  try {
    const r = runInstall(['ide', '--workload=core', '--provider=openai', '--review-backend=cross', `--target=${tmp}`]);
    assert.strictEqual(r.status, 0, `install exit 0 (${r.stderr})`);
    const kiro = path.join(tmp, '.kiro');
    const architect = fs.readFileSync(path.join(kiro, 'agents', 'architect.md'), 'utf8');
    const translator = fs.readFileSync(path.join(kiro, 'agents', 'translator-docs.md'), 'utf8');
    const peer = fs.readFileSync(path.join(kiro, 'agents', 'peer-reviewer.md'), 'utf8');
    const cross = fs.readFileSync(path.join(kiro, 'hooks', 'cross-review.sh'), 'utf8');
    const manifest = JSON.parse(fs.readFileSync(path.join(kiro, '.harness-manifest.json'), 'utf8'));

    assert.match(architect, /^model: gpt-5\.6-sol$/m);
    assert.match(translator, /^model: gpt-5\.6-luna$/m);
    assert.match(peer, /For an independent family opinion, prefer Claude Code/);
    assert.match(architect, /context window is 1M, but requests above 272K tokens bill at 2x/);
    assert.match(cross, /^HOST_PROVIDER="openai"$/m);
    assert.strictEqual(manifest.provider, 'openai');
    assert.match(r.stdout, /provider profile: GPT-5\.6/);
    assert.strictEqual(fs.readFileSync(source, 'utf8'), before, '설치가 저장소 소스를 변형하지 않는다');

    // 재설치 멱등성: provider 노트가 중복 주입되지 않고 정확히 1개 유지된다.
    const r2 = runInstall(['ide', '--workload=core', '--provider=openai', '--review-backend=cross', `--target=${tmp}`]);
    assert.strictEqual(r2.status, 0, r2.stderr);
    const architect2 = fs.readFileSync(path.join(kiro, 'agents', 'architect.md'), 'utf8');
    const markers = architect2.split('kiro-harness:provider-profile:start').length - 1;
    assert.strictEqual(markers, 1, '재설치 후에도 provider 노트는 1개');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('e2e: OpenAI CLI 설치는 reasoning.effort 안내를 출력하고 잘못된 provider를 거부한다', () => {
  const tmp = mkTmp();
  try {
    const ok = runInstall(['cli', '--scope=global', '--workload=core', '--provider=openai', `--target=${tmp}`]);
    assert.strictEqual(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /gpt-5\.6-sol/);
    assert.match(ok.stdout, /"reasoning":\{"effort":"high"\}/);
    assert.match(ok.stdout, /SKIP \(--target\): kiro-cli settings chat\.defaultModel gpt-5\.6-sol/, '기본 모델은 오케스트레이터 모델, --target 에서는 실행하지 않는다');
    const agent = JSON.parse(fs.readFileSync(path.join(tmp, 'agents', 'kiro-cli.json'), 'utf8'));
    assert.strictEqual(agent.model, 'gpt-5.6-sol');
    assert.match(agent.prompt, /Batch independent tool reads/);

    const bad = runInstall(['ide', '--provider=bogus', `--target=${tmp}`]);
    assert.notStrictEqual(bad.status, 0);
    assert.match(bad.stderr, /Invalid --provider/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('e2e: --provider=mixed는 작성·조율 역할은 Claude 티어, 리뷰·판정 역할만 GPT-5.6 + 패밀리별 노트', () => {
  const tmp = mkTmp();
  const tmpCross = mkTmp();
  try {
    // 네이티브 리뷰어(*-reviewer)는 --review-backend=kiro 에서만 설치된다.
    const r = runInstall(['cli', '--scope=global', '--workload=core', '--provider=mixed', '--review-backend=kiro', `--target=${tmp}`]);
    assert.strictEqual(r.status, 0, `install exit 0 (${r.stderr})`);
    const read = (n) => JSON.parse(fs.readFileSync(path.join(tmp, 'agents', `${n}.json`), 'utf8'));

    // 작성·조율 역할: anthropic 과 같은 Claude 티어 + Claude 계열 노트(1M 컨텍스트 문구).
    for (const [role, model] of [
      ['kiro-cli', 'claude-opus-5.5'],
      ['architect', 'claude-opus-5.5'],
      ['peer-reviewer', 'claude-opus-5.5'],
      ['refactor-cleaner', 'claude-sonnet-5.5'],
      ['translator-docs', 'claude-haiku-5.5'],
    ]) {
      const a = read(role);
      assert.strictEqual(a.model, model, role);
      assert.match(a.prompt, /1M context window/, `${role} 는 Claude 계열 노트를 받는다`);
    }
    assert.match(read('translator-docs').prompt, /under 100K tokens/, 'Haiku 5.5 요율 노트 유지');

    // 리뷰·판정 역할: 같은 티어의 GPT-5.6 + GPT 계열 노트(272K 요율 경계 문구).
    for (const [role, model] of [['security-reviewer', 'gpt-5.6-sol'], ['code-reviewer', 'gpt-5.6-terra']]) {
      const a = read(role);
      assert.strictEqual(a.model, model, role);
      assert.match(a.prompt, /272K tokens bill at 2x/, `${role} 는 GPT 계열 노트를 받는다`);
      assert.ok(!/1M context window/.test(a.prompt), `${role}: Claude 노트는 붙지 않는다`);
    }

    // cross-review: mixed 가 기록되고, 작성자가 Claude 라 anthropic 과 같은 Codex 우선 분기를 탄다.
    // kiro 가 아닌 백엔드는 네이티브 리뷰어를 빼므로 그 사실을 안내한다.
    const rc = runInstall(['cli', '--scope=global', '--workload=core', '--provider=mixed', '--review-backend=cross', `--target=${tmpCross}`]);
    assert.strictEqual(rc.status, 0, `install exit 0 (${rc.stderr})`);
    const cross = fs.readFileSync(path.join(tmpCross, 'hooks', 'cross-review.sh'), 'utf8');
    assert.match(cross, /^HOST_PROVIDER="mixed"$/m);
    assert.ok(!/"\$HOST_PROVIDER" = "mixed"/.test(cross), 'mixed 전용 분기는 없다');
    const note = /GPT-5\.6 리뷰어\(\*-reviewer\)는 --review-backend kiro 에서만/;
    assert.match(rc.stdout, note, 'cross 백엔드는 GPT 리뷰어 미설치를 안내한다');
    assert.ok(!note.test(r.stdout), 'kiro 백엔드에서는 안내하지 않는다');

    // 매니페스트와 안내 출력: chat.modelDefaults 한 객체에 두 패밀리의 effort 경로가 공존한다.
    const manifest = JSON.parse(fs.readFileSync(path.join(tmp, '.harness-manifest.json'), 'utf8'));
    assert.strictEqual(manifest.provider, 'mixed');
    assert.strictEqual(manifest.orchestratorModel, 'claude-opus-5.5');
    assert.match(r.stdout, /"claude-opus-5\.5":\{"output_config":\{"effort":"high"\}\}/, 'Claude 는 output_config 경로');
    assert.match(r.stdout, /"gpt-5\.6-terra":\{"reasoning":\{"effort":"high"\}\}/, 'GPT 리뷰어는 reasoning 경로');
    assert.ok(!/"claude-fable/.test(r.stdout), 'Fable 은 effort 객체에 넣지 않는다(세션 전용)');
    assert.match(r.stdout, /SKIP \(--target\): kiro-cli settings chat\.defaultModel claude-opus-5\.5/, '기본 모델은 opus-5.5');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.rmSync(tmpCross, { recursive: true, force: true });
  }
});

test('e2e: anthropic CLI 설치 — Haiku 5.5 에이전트만 100K 요율 노트를 받는다', () => {
  const tmp = mkTmp();
  try {
    const r = runInstall(['cli', '--scope=global', '--workload=core', `--target=${tmp}`]);
    assert.strictEqual(r.status, 0, r.stderr);
    const read = (n) => JSON.parse(fs.readFileSync(path.join(tmp, 'agents', `${n}.json`), 'utf8'));
    assert.strictEqual(read('translator-docs').model, 'claude-haiku-5.5');
    assert.match(read('translator-docs').prompt, /under 100K tokens/);
    assert.ok(!/100K tokens/.test(read('kiro-cli').prompt), 'Opus 5.5 오케스트레이터에는 없다');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('retireSkills: 하네스가 넣은 은퇴 스킬만 .harness-retired-*/ 로 옮기고 나머지는 건드리지 않는다', () => {
  const { retireSkills } = require(path.join(ROOT, 'install.js'));
  const root = mkTmp();
  try {
    const mk = (name, fm, base = path.join(root, 'skills')) => {
      fs.mkdirSync(path.join(base, name), { recursive: true });
      fs.writeFileSync(path.join(base, name, 'SKILL.md'), `---\nname: ${name}\n${fm}---\nbody\n`);
    };
    mk('api-design', 'origin: harness\nworkloads: [architecture]\n'); // 옛 하네스 설치본 → 옮긴다
    mk('prompt-optimizer', 'origin: community\nworkloads: [core]\n'); // 하네스가 넣은 커뮤니티 스킬 → 옮긴다
    mk('git-workflow', 'origin: plugin:superpowers\nworkloads: [core]\n'); // 브리지 소유 → 둔다
    mk('archify', 'origin: "plugin:x"\nworkloads: [core]\n'); // 따옴표 친 브리지 origin → 둔다
    mk('blueprint', 'origin: custom\nworkloads: [core]\n'); // 작성 가이드대로 만든 사용자 스킬 → 둔다
    mk('analysis-methodology', 'origin: custom\nworkloads: [python-data]\n'); // custom 이지만 이전 매니페스트가 관리 → 옮긴다
    fs.writeFileSync(path.join(root, '.harness-manifest.json'), JSON.stringify({ managedFiles: ['skills/analysis-methodology/SKILL.md'] }));
    mk('cost-tracking', 'description: hand-made\n'); // workloads 없음 = 사용자 것 → 둔다
    mk('readme-rule', 'origin: harness\nworkloads: [core]\n'); // 은퇴 목록에 없음 → 둔다
    // frontmatter 없이 본문에만 같은 키가 있는 스킬 → 둔다
    fs.mkdirSync(path.join(root, 'skills', 'search-first'), { recursive: true });
    fs.writeFileSync(path.join(root, 'skills', 'search-first', 'SKILL.md'), '# notes\norigin: harness\nworkloads: [core]\n');
    // 다른 도구가 심볼릭 링크로 넣은 스킬 → 링크도 원본도 둔다
    mk('terminal-ops', 'origin: harness\nworkloads: [core]\n', path.join(root, 'elsewhere'));
    fs.symlinkSync(path.join(root, 'elsewhere', 'terminal-ops'), path.join(root, 'skills', 'terminal-ops'));

    const moved = retireSkills(root);
    assert.deepStrictEqual(moved.sort(), ['analysis-methodology', 'api-design', 'prompt-optimizer']);
    assert.ok(!fs.existsSync(path.join(root, 'skills', 'api-design')));
    const backup = fs.readdirSync(root).find((d) => d.startsWith('.harness-retired-'));
    assert.ok(backup && fs.existsSync(path.join(root, backup, 'skills', 'api-design', 'SKILL.md')), '지우지 않고 백업 디렉터리로 옮긴다');
    for (const keep of ['git-workflow', 'archify', 'blueprint', 'cost-tracking', 'readme-rule', 'search-first', 'terminal-ops']) {
      assert.ok(fs.existsSync(path.join(root, 'skills', keep, 'SKILL.md')), `${keep} 는 남는다`);
    }
    assert.ok(fs.lstatSync(path.join(root, 'skills', 'terminal-ops')).isSymbolicLink());
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('RETIRED_SKILLS 는 저장소 스킬과 겹치지 않는다 — 겹치면 설치할 때마다 새 사본을 백업으로 옮긴다', () => {
  const { RETIRED_SKILLS } = require(path.join(ROOT, 'install.js'));
  assert.deepStrictEqual(RETIRED_SKILLS.filter((n) => fs.existsSync(path.join(ROOT, 'skills', n))), []);
});

test('e2e: 은퇴 스킬은 cleanManaged 전에 통째로 옮기고, 은퇴 이름의 외부 설치본은 매니페스트에 있어도 지우지 않는다', () => {
  const tmp = mkTmp();
  try {
    const write = (rel, text) => {
      fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true });
      fs.writeFileSync(path.join(tmp, rel), text);
    };
    write('skills/api-design/SKILL.md', '---\nname: api-design\norigin: harness\nworkloads: [architecture]\n---\nbody\n');
    write('skills/api-design/my-notes.md', 'user notes\n'); // 사용자가 덧붙인 파일 — 순서가 바뀌면 SKILL.md 만 지워지고 이건 남는다
    write('skills/archify/SKILL.md', '---\nname: archify\ndescription: upstream\n---\nbody\n'); // 외부 CLI 로 다시 깐 상위판
    write('.harness-manifest.json', JSON.stringify({ managedFiles: ['skills/api-design/SKILL.md', 'skills/archify/SKILL.md'] }));
    const r = runInstall(['cli', '--scope=global', '--workload=core', `--target=${tmp}`]);
    assert.strictEqual(r.status, 0, r.stderr);
    const backup = fs.readdirSync(tmp).find((d) => d.startsWith('.harness-retired-'));
    assert.ok(backup, r.stdout);
    for (const f of ['SKILL.md', 'my-notes.md']) assert.ok(fs.existsSync(path.join(tmp, backup, 'skills', 'api-design', f)), `${f} 가 백업에 있다`);
    assert.ok(fs.existsSync(path.join(tmp, 'skills', 'archify', 'SKILL.md')), '외부 설치본은 남는다');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('e2e: CLI 글로벌 설치는 chat.defaultModel 을 오케스트레이터 모델로 한 번 설정하고, --target 설치는 kiro-cli 를 부르지 않는다', () => {
  const home = mkTmp();
  try {
    const bin = path.join(home, 'bin');
    const log = path.join(home, 'calls.log');
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'kiro-cli'), `#!/bin/sh\necho "$*" >> "${log}"\n`, { mode: 0o755 });
    const env = { ...process.env, HOME: home, PATH: `${bin}${path.delimiter}${process.env.PATH}` };
    const run = (args) => spawnSync('node', [path.join(ROOT, 'install.js'), ...args], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });
    const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n') : []);

    const r = run(['cli', '--scope=global', '--workload=core', '--provider=mixed']);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(home, '.kiro', 'agents', 'kiro-cli.json')), 'HOME 아래에 설치된다');
    assert.strictEqual(calls().filter((c) => c === 'settings chat.defaultModel claude-opus-5.5').length, 1, calls().join('\n'));

    const before = calls().length;
    const t = run(['cli', '--scope=global', '--workload=core', `--target=${path.join(home, 'preview')}`]);
    assert.strictEqual(t.status, 0, t.stderr);
    assert.strictEqual(calls().length, before, '--target 은 사용자 설정을 바꾸지 않는다');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('e2e: 워크스페이스 설치는 스킬을 패키지 단위로만 글로벌에서 상속한다 — 한 파일만 같아도 빼지 않는다', () => {
  const home = mkTmp();
  const ws = mkTmp();
  try {
    // 글로벌에 fastapi-backend-best-practices 의 참고 파일은 같고 SKILL.md 만 다른 옛 설치본이 있다.
    const g = path.join(home, '.kiro');
    const rel = ['skills/fastapi-backend-best-practices/SKILL.md', 'skills/fastapi-backend-best-practices/testing/factory-pattern.md'];
    fs.mkdirSync(path.join(g, 'skills', 'fastapi-backend-best-practices', 'testing'), { recursive: true });
    fs.writeFileSync(path.join(g, rel[0]), '---\nname: fastapi-backend-best-practices\n---\nold\n');
    fs.copyFileSync(path.join(ROOT, rel[1]), path.join(g, rel[1]));
    fs.writeFileSync(path.join(g, '.harness-manifest.json'), JSON.stringify({ managedFiles: rel }));
    const r = spawnSync('node', [path.join(ROOT, 'install.js'), 'ide', '--workload=python', `--target=${ws}`],
      { cwd: ROOT, encoding: 'utf8', timeout: 60000, env: { ...process.env, HOME: home } });
    assert.strictEqual(r.status, 0, r.stderr);
    for (const f of rel) assert.ok(fs.existsSync(path.join(ws, '.kiro', f)), `${f} 가 워크스페이스에 있다`);
    // 파일 단위 상속이었다면 빠졌을 파일 — 글로벌과 내용이 같다.
    assert.strictEqual(fs.readFileSync(path.join(ws, '.kiro', rel[1]), 'utf8'), fs.readFileSync(path.join(g, rel[1]), 'utf8'));
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('e2e: 글로벌 CLI 설치가 있어도 IDE 워크스페이스에 훅이 부르는 게이트 스크립트가 설치된다', () => {
  const home = mkTmp();
  const ws = mkTmp();
  try {
    const env = { ...process.env, HOME: home };
    const g = spawnSync('node', [path.join(ROOT, 'install.js'), 'cli', '--scope=global', '--workload=core', `--target=${path.join(home, '.kiro')}`],
      { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });
    assert.strictEqual(g.status, 0, g.stderr);
    const r = spawnSync('node', [path.join(ROOT, 'install.js'), 'ide', '--workload=core', `--target=${ws}`],
      { cwd: ROOT, encoding: 'utf8', timeout: 60000, env });
    assert.strictEqual(r.status, 0, r.stderr);
    for (const name of ['pre-write-guard', 'git-pipeline-guard']) {
      const hook = JSON.parse(fs.readFileSync(path.join(ws, '.kiro', 'hooks', `${name}.json`), 'utf8')).hooks[0];
      const script = hook.action.command.replace(/^bash /, '');
      assert.ok(fs.existsSync(path.join(ws, script)), `${name}: ${script} 가 워크스페이스에 있다`);
    }
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('IDE 계획은 스킬을 .kiro/skills/ 디렉터리째 설치한다 — 분할 스킬의 참고 파일까지', () => {
  const sel = selectAssets({ root: ROOT, tier: 'ide', workloads: ['python'], reviewBackend: 'kiro' });
  const plan = tiers.plan('ide', sel, { root: ROOT });
  const dest = plan.ops.map((o) => o.destRel);
  assert.ok(dest.includes('skills/fastapi-backend-best-practices/SKILL.md'));
  assert.ok(dest.includes('skills/fastapi-backend-best-practices/testing/factory-pattern.md'), 'SKILL.md 가 링크하는 참고 파일도 설치된다');
  assert.ok(!dest.some((d) => /^steering\/fastapi-backend-best-practices\.md$/.test(d)), '스킬을 steering 으로 바꾸지 않는다');
});

test('스킬에 딸린 스크립트는 설치하되 로컬 실행 캐시(__pycache__)는 넣지 않는다', () => {
  const dir = mkTmp();
  try {
    fs.mkdirSync(path.join(dir, 'scripts', '__pycache__'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'scripts', 'gate.py'), 'print(1)\n');
    fs.writeFileSync(path.join(dir, 'scripts', '__pycache__', 'gate.cpython-313.pyc'), 'x');
    const files = tiers.walkFiles(dir).map((f) => path.relative(dir, f).split(path.sep).join('/'));
    assert.deepStrictEqual(files, ['scripts/gate.py']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const sel = selectAssets({ root: ROOT, tier: 'cli', scope: 'global', workloads: ['writing'], reviewBackend: 'claude' });
  assert.ok(tiers.plan('cli', sel, { root: ROOT }).ops.some((o) => o.destRel === 'skills/humanize-korean/scripts/verify_gates.py'));
});
