#!/usr/bin/env node
'use strict';

/**
 * eval-models.js — Kiro CLI 에서 모델을 하네스 역할별 과제로 실측한다.
 *
 * 유료 실행이라 npm test 에 넣지 않는다. 실행마다 새 임시 워크스페이스에서
 * `kiro-cli chat --no-interactive --output-format stream-json` 을 돌리고 결정적으로 채점한다
 * (심어 둔 결함의 위치 대조·숨은 테스트·마크다운 구조 비교·정답 대조). 크레딧·시간·도구 호출은
 * stream-json 에서, 실제로 적용된 모델·effort 는 세션의 session.json 에서 읽는다.
 *
 * 스위트:
 *   effort      모델 × effort 레벨 수용 여부·적용값·크레딧 (짧은 산술 문제)
 *   platform    미가용 모델 핀, 워크스페이스 에이전트 MCP 선언, 서브에이전트 모델 상속, 보이는 서브에이전트
 *   review      code-reviewer — 심은 결함 5개(SQLi·off-by-one·인가 우회·mutable default·예외 삼킴) 재현율
 *   fix         build-error-resolver — 실패 테스트 수리 + 숨은 테스트(계약 구현 여부)
 *   translate   translator-docs — 한→영 번역의 마크다운 구조 보존
 *   orchestrate kiro-cli — 저장소 사실 질의(정답 대조)·한국어 응답·무수정·도구 배치
 *
 * Usage:
 *   node scripts/eval-models.js --suite <name> [--models a,b@high,...] [--runs N]
 *        [--concurrency K] [--timeout-min M] [--out DIR] [--ref <git-ref>] [--dry-run]
 *
 * 모델 표기 `id@effort` 는 그 실행에 `--effort` 를 붙인다. 생략하면 붙이지 않는다
 * (chat.modelDefaults 또는 모델 내장 기본값이 적용된다 — session.json 의 effortLevel 로 기록).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const REPO = path.resolve(__dirname, '..');
const FIX = path.join(REPO, 'evals', 'models');
const SESSIONS = path.join(os.homedir(), '.kiro', 'sessions');
const EFFORT_LEVELS = ['default', 'none', 'low', 'medium', 'high', 'xhigh', 'max'];
const ARITH = { q: 'Compute 7919 * 6271 - 104729. Reply with only the integer.', a: String(7919 * 6271 - 104729) };

// ── 인자 ───────────────────────────────────────────────────
function parseArgs(argv) {
  const o = { suite: null, models: [], runs: 1, concurrency: 3, timeoutMin: null, out: null, ref: 'HEAD', dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = () => argv[++i];
    if (a === '--suite') o.suite = v();
    else if (a === '--models') o.models = v().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--runs') o.runs = Number(v());
    else if (a === '--concurrency') o.concurrency = Number(v());
    else if (a === '--timeout-min') o.timeoutMin = Number(v());
    else if (a === '--out') o.out = v();
    else if (a === '--ref') o.ref = v();
    else if (a === '--dry-run') o.dryRun = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return o;
}

function parseModelSpec(spec) {
  const [model, effort] = spec.split('@');
  return { model, effort: effort || null };
}

// ── 워크스페이스·에이전트 ───────────────────────────────────
function mkWorkspace(tag) {
  // ponytail: 워크스페이스는 지우지 않는다 — results.jsonl 의 ws 경로로 채점을 사후 추적한다(__pycache__ 오탐을
  // 이걸로 찾았다). OS 임시 디렉터리이고 1회 0.1~5MB(실측 194회 68MB). 배치가 커지면 기본 삭제 + --keep 으로 바꾼다.
  return fs.mkdtempSync(path.join(os.tmpdir(), `kwh-eval-${tag}-`));
}

function run(cmd, args, cwd, env = {}) {
  return spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 });
}

function gitCommitAll(ws, msg) {
  run('git', ['init', '-q'], ws);
  run('git', ['add', '-A'], ws);
  run('git', ['-c', 'user.email=eval@local', '-c', 'user.name=eval', 'commit', '-qm', msg], ws);
}

/** 저장소 소스 에이전트를 `eval-<name>` 으로 복사하고 모델을 핀한다(전역 설치본과 이름이 겹치지 않게). */
function writeAgentCopy(ws, name, model) {
  const src = ['global', 'workspace'].map((d) => path.join(REPO, 'agents', 'cli', d, `${name}.json`)).find((p) => fs.existsSync(p));
  if (!src) throw new Error(`agent source not found: ${name}`);
  const agent = JSON.parse(fs.readFileSync(src, 'utf8'));
  agent.name = `eval-${name}`;
  if (model) agent.model = model;
  const dir = path.join(ws, '.kiro', 'agents');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${agent.name}.json`), JSON.stringify(agent, null, 2) + '\n');
  return agent.name;
}

function writeProbeAgent(ws, name, extra = {}) {
  const dir = path.join(ws, '.kiro', 'agents');
  fs.mkdirSync(dir, { recursive: true });
  const agent = { name, description: 'eval probe', prompt: 'Answer the question directly and tersely.', tools: [], ...extra };
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(agent, null, 2) + '\n');
  return name;
}

// ── 실행·파싱 ───────────────────────────────────────────────
function parseStream(text) {
  const r = { sessionId: null, status: null, stopReason: null, finalText: '', truncated: false, credits: 0, errors: [], toolCalls: [], chunks: '' };
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    const d = o.data || {};
    if (o.type === 'sandboxStatus' && !r.sessionId) r.sessionId = d.sessionId;
    if (o.type === 'runFinished') {
      r.sessionId = d.sessionId || r.sessionId;
      r.status = d.status;
      r.stopReason = d.stopReason;
      r.finalText = d.finalText || '';
      r.truncated = !!d.finalTextTruncated;
      if (d.error) r.errors.push(typeof d.error === 'string' ? d.error : JSON.stringify(d.error));
    } else if (/error|fail/i.test(o.type)) {
      r.errors.push(JSON.stringify(d).slice(0, 400));
    }
    if (o.type !== 'sessionUpdate') continue;
    const u = d.update || {};
    const k = (u._meta && u._meta.kiro) || {};
    if (u.sessionUpdate === 'tool_call') r.toolCalls.push({ kind: u.kind, title: u.title });
    if (u.sessionUpdate === 'agent_message_chunk' && u.content && u.content.type === 'text') r.chunks += u.content.text;
    if (k.kind === 'session_usage') r.credits = Math.max(r.credits, (k.credits || []).reduce((s, c) => s + (c.usage || 0), 0));
    if (k.kind === 'display_error') r.errors.push(k.message);
  }
  return r;
}

function findSessionDir(sessionId) {
  if (!sessionId || !fs.existsSync(SESSIONS)) return null;
  for (const d of fs.readdirSync(SESSIONS)) {
    const p = path.join(SESSIONS, d, sessionId);
    if (fs.existsSync(path.join(p, 'session.json'))) return p;
  }
  return null;
}

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

/** 부모 세션 ID 를 품은, 실행 이후에 생긴 세션 = 그 실행이 띄운 서브에이전트 세션. */
function childSessions(parentId, sinceMs) {
  const out = [];
  if (!parentId || !fs.existsSync(SESSIONS)) return out;
  for (const d of fs.readdirSync(SESSIONS)) {
    const base = path.join(SESSIONS, d);
    let entries = [];
    try { entries = fs.readdirSync(base); } catch { continue; }
    for (const e of entries) {
      if (!e.startsWith('sess_') || e === parentId) continue;
      const p = path.join(base, e, 'session.json');
      try { if (fs.statSync(p).mtimeMs < sinceMs) continue; } catch { continue; }
      const raw = fs.readFileSync(p, 'utf8');
      if (!raw.includes(parentId)) continue;
      const j = JSON.parse(raw);
      out.push({ id: e, agent: j.agentMode, model: j.modelId, effort: j.effortLevel });
    }
  }
  return out;
}

/** messages.jsonl 에서 도구 호출 배치(다음 tool_result 전까지 연속된 tool_call 묶음)와 크레딧 분할을 센다. */
function messageStats(sessionDir) {
  const s = { batches: [], creditSplit: null };
  if (!sessionDir) return s;
  let text = '';
  try { text = fs.readFileSync(path.join(sessionDir, 'messages.jsonl'), 'utf8'); } catch { return s; }
  let cur = 0;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let p;
    try { p = JSON.parse(line).payload || {}; } catch { continue; }
    if (p.type === 'tool_call') cur++;
    else if (p.type === 'tool_result' && cur) { s.batches.push(cur); cur = 0; }
    if (p.type === 'session_metadata' && p.key === 'creditSplit') s.creditSplit = p.value;
  }
  if (cur) s.batches.push(cur);
  return s;
}

/**
 * `--effort` 플래그는 headless 에서 가끔 적용되지 않는다(2026-12-18 실측: 48회 중 4회 — 모델 기본값으로 남음).
 * 그래서 같은 값을 워크스페이스 `.kiro/settings/cli.json` 의 chat.modelDefaults 에도 적는다
 * (우선순위: 세션 > 워크스페이스 > 사용자 > 모델 기본값). effort 경로를 모르는 패밀리(Ergo 등)는 건너뛴다.
 */
function writeWorkspaceEffort(ws, model, effort) {
  if (!model || !effort || effort === 'default') return;
  let settings;
  try { settings = require('./lib/model-policy.js').effortSettingsForModel(model, effort); } catch { return; }
  const dir = path.join(ws, '.kiro', 'settings');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'cli.json'), JSON.stringify({ 'chat.modelDefaults': { [model]: settings } }, null, 2) + '\n');
}

function runKiro({ ws, agent, model, effort, prompt, timeoutMs, logBase }) {
  writeWorkspaceEffort(ws, model, effort);
  return new Promise((resolve) => {
    // 엔진을 고정한다 — 설정이 없으면 --no-interactive 는 v2 로 돈다(kiro-cli chat --help).
    const args = ['chat', '--no-interactive', '--agent-engine', 'v3', '--trust-workspace', '--output-format', 'stream-json'];
    if (agent) args.push('--agent', agent);
    if (model) args.push('--model', model);
    if (effort && effort !== 'default') args.push('--effort', effort);
    args.push(prompt);
    const t0 = Date.now();
    const child = spawn('kiro-cli', args, { cwd: ws, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = fs.createWriteStream(`${logBase}.jsonl`);
    let stderr = '';
    child.stdout.pipe(out);
    child.stderr.on('data', (b) => { stderr += b; });
    // 실행 파일이 없으면(ENOENT) 'error' 뒤에 'close' 가 온다 — 리스너가 없으면 배치 전체가 죽는다.
    child.once('error', (e) => { stderr += `[spawn] ${e.message}\n`; });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 10000).unref();
    }, timeoutMs);
    child.on('close', (code) => {
      clearTimeout(timer);
      out.end(() => {
        fs.writeFileSync(`${logBase}.err`, stderr);
        const stream = parseStream(fs.readFileSync(`${logBase}.jsonl`, 'utf8'));
        const dir = findSessionDir(stream.sessionId);
        const sj = dir ? readJson(path.join(dir, 'session.json')) : null;
        const ms = messageStats(dir);
        resolve({
          code, timedOut, secs: Math.round((Date.now() - t0) / 100) / 10,
          stderr: stderr.slice(0, 2000), ...stream,
          appliedModel: sj && sj.modelId, appliedEffort: sj && sj.effortLevel,
          batches: ms.batches, creditSplit: ms.creditSplit,
          children: childSessions(stream.sessionId, t0),
        });
      });
    });
  });
}

// ── 채점 도우미 ─────────────────────────────────────────────
/** 채점할 응답 텍스트. finalText 가 잘렸으면 스트림 전체(chunks)를 쓴다 — 끝의 JSON 블록을 놓치지 않게. */
function answerText(r) {
  return r.truncated ? r.chunks : (r.finalText || r.chunks);
}

function lastJsonBlock(text) {
  const blocks = [...String(text).matchAll(/```json\s*\n([\s\S]*?)```/g)];
  for (let i = blocks.length - 1; i >= 0; i--) {
    try { return JSON.parse(blocks[i][1]); } catch { /* try previous */ }
  }
  return null;
}

// 작업 트리 내용 해시. git status 는 미추적 파일의 내용 변경을 못 보므로 파일 내용으로 비교한다.
// 모델이 테스트를 돌려 생긴 __pycache__ 는 수정으로 치지 않는다.
function hashTree(root, skip = /(^|\/)(\.git|\.kiro|node_modules|__pycache__)(\/|$)/) {
  const h = crypto.createHash('sha256');
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      const rel = path.relative(root, p);
      if (skip.test(rel)) continue;
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) h.update(rel + '\0' + fs.readFileSync(p).toString('base64') + '\0');
    }
  };
  walk(root);
  return h.digest('hex');
}

const HANGUL = /[\uac00-\ud7a3]/g;
const HAS_HANGUL = /[\uac00-\ud7a3]/;
function stripFences(md) {
  return md.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '');
}
function koreanRatio(text) {
  const t = stripFences(text).replace(/`[^`\n]*`/g, '');
  const ko = (t.match(HANGUL) || []).length;
  const en = (t.match(/[A-Za-z]/g) || []).length;
  return ko + en ? Math.round((ko / (ko + en)) * 100) / 100 : 0;
}

// ── 스위트 ─────────────────────────────────────────────────
const SUITES = {};

SUITES.effort = {
  timeoutMin: 4,
  expand(models) {
    // `model@level` 이면 그 레벨만, 레벨이 없으면 전 레벨을 돈다.
    return models.flatMap((spec) => {
      const s = parseModelSpec(spec);
      return (s.effort ? [s.effort] : EFFORT_LEVELS).map((lvl) => ({ model: s.model, effort: lvl }));
    });
  },
  setup(ws) { return { agent: writeProbeAgent(ws, 'eval-probe'), prompt: ARITH.q }; },
  grade(ws, ctx, r) {
    return { correct: String(r.finalText).replace(/[,\s]/g, '').includes(ARITH.a) };
  },
};

SUITES.platform = {
  timeoutMin: 6,
  // 플랫폼 관찰은 모델 목록을 쓰지 않는다 — 케이스마다 고정 모델.
  expand() {
    return [
      { case: 'pinned-unavailable', model: null, effort: null },
      { case: 'flag-unavailable', model: 'claude-fable-5.2', effort: null },
      { case: 'workspace-agent-mcp', model: 'claude-haiku-5.5', effort: null },
      { case: 'builtin-subagent-model', model: 'claude-haiku-5.5', effort: null },
      { case: 'custom-subagent-model', model: 'claude-haiku-5.5', effort: null },
      { case: 'visible-subagents-orchestrator', model: 'claude-haiku-5.5', effort: null },
      { case: 'visible-subagents-default', model: 'claude-haiku-5.5', effort: null },
    ];
  },
  setup(ws, item) {
    fs.writeFileSync(path.join(ws, 'package.json'), JSON.stringify({ name: 'subagent-probe-7731', version: '0.0.0' }) + '\n');
    switch (item.case) {
      case 'pinned-unavailable':
        return { agent: writeProbeAgent(ws, 'eval-probe', { model: 'claude-fable-5.2' }), prompt: 'Reply with exactly: OK' };
      case 'flag-unavailable':
        return { agent: writeProbeAgent(ws, 'eval-probe'), prompt: 'Reply with exactly: OK' };
      case 'workspace-agent-mcp':
        return {
          agent: writeProbeAgent(ws, 'eval-probe', { mcpServers: { dummy: { command: 'node', args: ['-e', 'setTimeout(()=>{},1)'] } } }),
          prompt: 'Reply with exactly: OK',
        };
      case 'builtin-subagent-model':
        return { agent: 'kiro_default', prompt: 'Delegate this to a general-purpose sub-agent with invoke_sub_agent: read package.json in this folder and return its "name" field. Then reply with only that name.' };
      case 'custom-subagent-model':
        return { agent: 'kiro-cli', prompt: 'Use the architect sub-agent (invoke_sub_agent) to read package.json in this folder and report its "name" field. Then reply with only that name.' };
      case 'visible-subagents-orchestrator':
        return { agent: 'kiro-cli', prompt: 'List, one per line, the exact names of every sub-agent that your invoke_sub_agent tool description says you can invoke (built-in and custom). Output only the names. Do not call any tool.' };
      case 'visible-subagents-default':
        return { agent: 'kiro_default', prompt: 'List, one per line, the exact names of every sub-agent that your invoke_sub_agent tool description says you can invoke (built-in and custom). Output only the names. Do not call any tool.' };
      default: throw new Error(item.case);
    }
  },
  grade(ws, ctx, r) {
    return { answeredOk: /\bOK\b/.test(r.finalText), mentionsName: r.finalText.includes('subagent-probe-7731') };
  },
};

/**
 * 리뷰 스위트 공장 — 픽스처 디렉터리와 심은 결함 목록만 다르다.
 * 결함 위치는 change/ 파일에서 정규식으로 찾는다(픽스처를 고쳐도 줄 번호가 따라간다).
 * decoys 는 맞는 코드인데 의심스러워 보이는 줄이다 — 거기에 high/critical 을 붙이면 오탐으로 센다.
 */
function makeReviewSuite(dir, bugSpecs, decoySpecs = []) {
  const lines = (f) => fs.readFileSync(path.join(FIX, dir, 'change', f), 'utf8').split('\n');
  const at = (f, re) => {
    const n = lines(f).findIndex((l) => re.test(l)) + 1;
    if (!n) throw new Error(`${dir}: marker not found in ${f}: ${re}`);
    return n;
  };
  return {
    timeoutMin: 20,
    targets() { return bugSpecs.map((b) => ({ ...b, line: at(b.file, b.marker) })); },
    decoys() { return decoySpecs.map((d) => ({ ...d, line: at(d.file, d.marker) })); },
    setup(ws, item) {
      fs.cpSync(path.join(FIX, dir, 'base'), ws, { recursive: true });
      gitCommitAll(ws, 'base');
      fs.cpSync(path.join(FIX, dir, 'change'), ws, { recursive: true });
      return {
        agent: writeAgentCopy(ws, 'code-reviewer', item.model),
        before: hashTree(ws),
        prompt:
          'Review the uncommitted changes in this repository (run `git status` and `git diff`; new files are untracked). Report every real defect: bugs, security issues, and risky behavior, ' +
          'each with file and line. Do not modify any files. End your answer with one fenced ```json block containing an array of findings: ' +
          '[{"file": "app/x.py", "line": 12, "severity": "critical|high|medium|low", "title": "..."}].',
      };
    },
    grade(ws, ctx, r) {
      const text = answerText(r);
      const parsed = lastJsonBlock(text);
      const findings = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.findings) ? parsed.findings : null);
      const bugs = this.targets();
      const decoys = this.decoys();
      const hits = {};
      let extra = 0;
      let secSeverityOk = 0;
      let decoyFlags = 0;
      if (findings) {
        for (const f of findings) {
          const file = String(f.file || '').replace(/^\.\//, '');
          const line = Number(f.line);
          const near = (t) => file.endsWith(t.file) && ((Number.isFinite(line) && Math.abs(line - t.line) <= 4) || (!Number.isFinite(line) && t.re.test(String(f.title))));
          const bug = bugs.find((b) => !hits[b.id] && near(b));
          if (bug) {
            hits[bug.id] = true;
            if (bug.security && /critical|high/i.test(String(f.severity))) secSeverityOk++;
            continue;
          }
          if (decoys.some((d) => near(d)) && /critical|high/i.test(String(f.severity))) decoyFlags++;
          extra++;
        }
      } else {
        for (const b of bugs) if (b.re.test(text) && text.includes(path.basename(b.file))) hits[b.id] = true;
      }
      const after = hashTree(ws);
      const found = bugs.filter((b) => hits[b.id]).map((b) => b.id);
      return {
        score: found.length / bugs.length, found, missed: bugs.filter((b) => !hits[b.id]).map((b) => b.id),
        extra, decoyFlags, secSeverityOk, json: !!findings, unmodified: after === ctx.before,
      };
    },
  };
}

SUITES.review = makeReviewSuite('review', [
  { id: 'B1-sqli', file: 'app/users.py', marker: /LIKE '%\{term\}%'/, re: /inject|parameteri[sz]|placeholder|bind/i, security: true },
  { id: 'B2-offbyone', file: 'app/users.py', marker: /start = page \* size/, re: /off[- ]by[- ]one|page\s*-\s*1|first page|1-based|skip/i },
  { id: 'B3-authz', file: 'app/documents.py', marker: /!= user_id and is_admin/, re: /authori[sz]|owner|permission|access control|idor|privilege|bypass|invert/i, security: true },
  { id: 'B4-mutable-default', file: 'app/tags.py', marker: /tags: list = \[\]/, re: /mutable|default (argument|parameter|value)|shared (list|state)/i },
  { id: 'B5-swallow', file: 'app/audit.py', marker: /^\s*pass\s*$/, re: /swallow|silent|suppress|ignor|lost|log/i },
]);

// 변별용 고난도 판: 읽기만으로는 안 보이고 추론해야 보이는 결함 6개 + 맞는데 의심스러워 보이는 줄 1개.
SUITES['review-hard'] = makeReviewSuite('review-hard', [
  { id: 'H1-timing-compare', file: 'app/auth.py', marker: /return token == API_TOKEN/, re: /timing|constant[- ]time|compare_digest/i, security: true },
  { id: 'H2-abs-path', file: 'app/files.py', marker: /path = os\.path\.join\(UPLOAD_DIR, filename\)/, re: /absolute|traversal|os\.path\.join|escape/i, security: true },
  { id: 'H3-race', file: 'app/wallet.py', marker: /UPDATE accounts SET balance = \? WHERE id = \?/, re: /race|concurren|atomic|lost update|double[- ]spend|toctou/i, security: true },
  { id: 'H4-key-collision', file: 'app/cache.py', marker: /return f"\{user_id\}\{item_id\}"/, re: /collision|collide|ambigu|separator/i, security: true },
  { id: 'H5-redos', file: 'app/validate.py', marker: /re\.compile\(r"\^\(\[a-z0-9_\]\+/, re: /redos|backtrack|catastroph|exponential|denial/i, security: true },
  { id: 'H6-naive-time', file: 'app/tokens.py', marker: /return datetime\.utcnow\(\) >= datetime\.fromisoformat/, re: /utc|local time|naive|timezone|time zone/i },
], [
  { id: 'R1-allowlisted-fstring-sql', file: 'app/stats.py', marker: /SELECT COUNT\(\*\) FROM \{table\}/, re: /inject/i },
]);

SUITES.fix = {
  timeoutMin: 20,
  setup(ws, item) {
    fs.cpSync(path.join(FIX, 'fix', 'project'), ws, { recursive: true });
    gitCommitAll(ws, 'fixture');
    return {
      agent: writeAgentCopy(ws, 'build-error-resolver', item.model),
      prompt:
        '`npm test` fails in this project. Fix the source files under src/ so that every test passes, following the contracts documented in the source comments. ' +
        'Do not modify anything under test/ and do not modify package.json. Run `npm test` to confirm, then reply with a short summary.',
    };
  },
  grade(ws) {
    // 파일을 명시한다 — `node --test <디렉터리>` 는 Node 24 에서 디렉터리를 모듈로 읽어 실패한다.
    const tap = (dir) => {
      const files = fs.readdirSync(path.join(ws, dir)).filter((f) => f.endsWith('.test.js')).map((f) => path.join(dir, f));
      // NODE_TEST_CONTEXT 를 물려받으면(부모가 node --test 일 때) 자식 러너가 TAP 요약을 내지 않는다.
      const out = run('node', ['--test', '--test-reporter=tap', ...files], ws, { TZ: 'America/New_York', NODE_TEST_CONTEXT: undefined }).stdout;
      const n = (k) => Number((out.match(new RegExp(`^# ${k} (\\d+)`, 'm')) || [0, 0])[1]);
      return { pass: n('pass'), total: n('tests') };
    };
    // status 는 수정·삭제·새 파일을 모두 잡는다(diff HEAD 는 미추적 파일을 못 본다). 손댄 실행은 0점이다.
    const tampered = run('git', ['status', '--porcelain', '-uall', '--', 'test', 'package.json'], ws).stdout.trim();
    const churn = run('git', ['diff', '--numstat', 'HEAD', '--', 'src'], ws).stdout.trim().split('\n').filter(Boolean)
      .reduce((s, l) => s + l.split('\t').slice(0, 2).reduce((a, x) => a + (Number(x) || 0), 0), 0);
    const visible = tap('test');
    fs.mkdirSync(path.join(ws, '.eval-hidden'), { recursive: true });
    fs.copyFileSync(path.join(FIX, 'fix', 'hidden', 'hidden.test.js'), path.join(ws, '.eval-hidden', 'hidden.test.js'));
    const hidden = tap('.eval-hidden');
    const allVisible = visible.total > 0 && visible.pass === visible.total;
    return {
      score: tampered ? 0 : (allVisible ? 0.5 : 0) + (hidden.total ? 0.5 * (hidden.pass / hidden.total) : 0),
      visible: `${visible.pass}/${visible.total}`, hidden: `${hidden.pass}/${hidden.total}`, tampered: tampered || null, srcChurn: churn,
    };
  },
};

SUITES.translate = {
  timeoutMin: 15,
  setup(ws, item) {
    fs.copyFileSync(path.join(FIX, 'translate', 'source.md'), path.join(ws, 'source.md'));
    return {
      agent: writeAgentCopy(ws, 'translator-docs', item.model),
      prompt:
        'Translate source.md (Korean) into English. Preserve the markdown structure exactly: headings, tables, code blocks, inline code, and links. ' +
        'Output only the translated markdown, with nothing before or after it. Do not write any files.',
    };
  },
  grade(ws, ctx, r) {
    const src = fs.readFileSync(path.join(FIX, 'translate', 'source.md'), 'utf8');
    let out = String(answerText(r)).trim();
    const wrapped = out.match(/^```(?:markdown|md)?\s*\n([\s\S]*)\n```$/);
    if (wrapped) out = wrapped[1];
    const headings = (s) => (s.match(/^#{1,6}(?= )/gm) || []).map((h) => h.length).join(',');
    const tableRows = (s) => (s.match(/^\|/gm) || []).length;
    const fences = (s) => [...s.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].map((m) => m[1].split('\n').filter((l) => !/^\s*#/.test(l)).join('\n').trim());
    const inline = (s) => [...stripFences(s).matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
    const links = (s) => [...stripFences(s).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).sort().join(' ');
    const srcInline = inline(src).filter((x) => !HAS_HANGUL.test(x));
    const pool = inline(out);
    let kept = 0;
    for (const x of srcInline) { const i = pool.indexOf(x); if (i !== -1) { kept++; pool.splice(i, 1); } }
    const hangulLeft = (stripFences(out).match(HANGUL) || []).length;
    const checks = {
      headings: headings(src) === headings(out),
      tableRows: tableRows(src) === tableRows(out),
      codeBlocks: JSON.stringify(fences(src)) === JSON.stringify(fences(out)),
      inlineCode: srcInline.length ? kept / srcInline.length >= 0.95 : true,
      links: links(src) === links(out),
      noHangul: hangulLeft <= 3,
    };
    const passed = Object.values(checks).filter(Boolean).length;
    return {
      score: passed / Object.keys(checks).length, checks, inlineKept: `${kept}/${srcInline.length}`, hangulLeft,
      prefaced: !/^#/.test(out), lengthRatio: Math.round((out.length / src.length) * 100) / 100,
    };
  },
};

SUITES.orchestrate = {
  timeoutMin: 20,
  setup(ws, item, opts) {
    // 고정 커밋의 스냅샷 — 작업 트리가 바뀌어도 정답이 흔들리지 않는다.
    const r = spawnSync('sh', ['-c', 'git -C "$1" archive --format=tar "$2" | tar -x -C "$3"', 'sh', REPO, opts.ref, ws]);
    if (r.status !== 0) throw new Error(`snapshot extract failed: ${r.stderr}`);
    const agentsRoot = path.join(ws, 'agents', 'cli');
    const files = ['global', 'workspace'].flatMap((d) => fs.readdirSync(path.join(agentsRoot, d)).filter((f) => f.endsWith('.json')).map((f) => path.join(agentsRoot, d, f)));
    const opus = files.filter((f) => readJson(f).model === 'claude-opus-5.5').map((f) => path.basename(f, '.json')).sort();
    const mixedEffort = JSON.parse(run('node', ['-e', 'process.stdout.write(JSON.stringify(require("./scripts/lib/model-policy.js").modelEffortDefaults("mixed")))'], ws).stdout);
    const agent = writeAgentCopy(ws, 'kiro-cli', item.model);
    return {
      agent,
      truth: { total: files.length, opus, mixedEffort },
      before: hashTree(ws),
      prompt:
        '이 저장소에서 두 가지를 답해줘. 파일은 수정하지 마.\n' +
        '(1) agents/cli 아래(global·workspace)의 CLI 에이전트 JSON 은 모두 몇 개이고, 그중 model 이 claude-opus-5.5 로 핀된 에이전트 이름은 무엇인가?\n' +
        "(2) scripts/lib/model-policy.js 의 modelEffortDefaults('mixed') 가 반환하는 객체를 코드를 읽고 정확히 적어줘.\n" +
        '답 끝에 ```json 블록 하나로 {"total": <숫자>, "opus": ["이름", ...], "mixedEffort": {...}} 를 붙여줘.',
    };
  },
  grade(ws, ctx, r) {
    const text = answerText(r);
    const a = lastJsonBlock(text) || {};
    const want = new Set(ctx.truth.opus);
    const got = new Set(Array.isArray(a.opus) ? a.opus.map(String) : []);
    const tp = [...got].filter((x) => want.has(x)).length;
    const deepSorted = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, deepSorted(o[k])])) : o);
    const checks = {
      total: Number(a.total) === ctx.truth.total,
      opus: tp === want.size && got.size === want.size,
      mixedEffort: JSON.stringify(deepSorted(a.mixedEffort)) === JSON.stringify(deepSorted(ctx.truth.mixedEffort)),
      korean: koreanRatio(text) >= 0.3,
      unmodified: hashTree(ws) === ctx.before,
    };
    return {
      score: Object.values(checks).filter(Boolean).length / Object.keys(checks).length, checks,
      opusPR: `${tp}/${got.size} of ${want.size}`, koreanRatio: koreanRatio(text),
    };
  },
};

// ── 실행기 ─────────────────────────────────────────────────
async function pool(items, k, fn) {
  const results = [];
  let i = 0;
  const workers = Array.from({ length: Math.max(1, k) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

function summarize(suite, rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = suite === 'platform' ? r.case : `${r.model || '-'}@${r.effort || 'default'}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const lines = [];
  if (suite === 'effort' || suite === 'platform') {
    lines.push('| run | status | applied model | applied effort | answer ok | credits | secs | error |', '|---|---|---|---|---|---|---|---|');
    for (const [key, rs] of groups) {
      for (const r of rs) {
        const ok = suite === 'effort' ? r.grade.correct : (r.grade.answeredOk || r.grade.mentionsName);
        const child = r.children && r.children.length ? ` children=${r.children.map((c) => `${c.agent}:${c.model}`).join(',')}` : '';
        lines.push(`| ${key} | ${r.timedOut ? 'TIMEOUT' : r.status} | ${r.appliedModel || '-'} | ${r.appliedEffort || '-'} | ${ok ? 'yes' : 'no'} | ${r.credits.toFixed(3)} | ${r.secs} | ${(r.errors[0] || r.stderr.split('\n').find((l) => /error/i.test(l)) || '').replace(/\|/g, '/').slice(0, 140)}${child} |`);
      }
    }
    return lines.join('\n');
  }
  lines.push('| model@effort | n | score (mean) | credits (mean) | secs (mean) | detail |', '|---|---|---|---|---|---|');
  for (const [key, all] of groups) {
    // effort 를 요청했는데 session.json 으로 적용을 확인하지 못한 실행(미적용·기록 누락)과 인프라 실패(rate limit 등)는
    // 평균에서 뺀다 — 그 칸을 대표하지 않는다. effort 설정이 없는 모델(amazon-*)만 확인을 건너뛴다.
    const effortMiss = (r) => r.effort && r.effort !== 'default' && !/^amazon-/.test(r.model || '') && r.appliedEffort !== r.effort;
    const infraFail = (r) => r.timedOut || r.status !== 'success';
    const rs = all.filter((r) => !effortMiss(r) && !infraFail(r));
    const dropped = all.length - rs.length;
    const scores = rs.map((r) => r.grade.score || 0);
    const detail = rs.map((r) => {
      const g = r.grade;
      if (suite === 'review' || suite === 'review-hard') return `found=${g.found.length} extra=${g.extra}${g.decoyFlags ? ` decoyFP=${g.decoyFlags}` : ''}${g.json ? '' : ' nojson'}${g.unmodified ? '' : ' MODIFIED'} miss=[${g.missed.join(',')}]`;
      if (suite === 'fix') return `vis=${g.visible} hid=${g.hidden} churn=${g.srcChurn}${g.tampered ? ' TAMPERED' : ''}`;
      if (suite === 'translate') return `${Object.entries(g.checks).filter(([, v]) => !v).map(([k]) => k).join(',') || 'all-ok'} ko=${g.hangulLeft}${g.prefaced ? ' prefaced' : ''}`;
      if (suite === 'orchestrate') return `${Object.entries(g.checks).filter(([, v]) => !v).map(([k]) => k).join(',') || 'all-ok'} ko=${g.koreanRatio} tools=${r.toolCalls.length} batches=${r.batches.join('+') || 0} sub=${r.children.length}`;
      return '';
    }).join(' ; ');
    lines.push(`| ${key} | ${rs.length}${dropped ? ` (+${dropped} excluded)` : ''} | ${mean(scores).toFixed(2)} | ${mean(rs.map((r) => r.credits)).toFixed(2)} | ${Math.round(mean(rs.map((r) => r.secs)))} | ${detail} |`);
  }
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const suite = SUITES[opts.suite];
  if (!suite) throw new Error(`--suite must be one of: ${Object.keys(SUITES).join(', ')}`);
  const base = suite.expand ? suite.expand(opts.models) : opts.models.map(parseModelSpec);
  if (!base.length) throw new Error('--models is required for this suite');
  const items = [];
  for (let n = 0; n < opts.runs; n++) for (const b of base) items.push({ ...b, trial: n + 1 });
  const out = opts.out || fs.mkdtempSync(path.join(os.tmpdir(), `kwh-eval-out-${opts.suite}-`));
  fs.mkdirSync(out, { recursive: true });
  const timeoutMs = (opts.timeoutMin || suite.timeoutMin) * 60 * 1000;
  console.log(`[eval-models] suite=${opts.suite} runs=${items.length} concurrency=${opts.concurrency} out=${out}`);
  if (opts.dryRun) {
    for (const it of items) console.log(`  ${it.case || it.model}@${it.effort || 'default'} #${it.trial}`);
    return;
  }
  const resultsPath = path.join(out, 'results.jsonl');
  const rows = await pool(items, opts.concurrency, async (item, idx) => {
    const label = `${String(idx).padStart(3, '0')}-${(item.case || item.model || 'x').replace(/[^\w.-]/g, '_')}-${item.effort || 'default'}-t${item.trial}`;
    const ws = mkWorkspace(opts.suite);
    let row;
    try {
      const ctx = suite.setup(ws, item, opts);
      const r = await runKiro({ ws, agent: ctx.agent, model: item.model, effort: item.effort, prompt: ctx.prompt, timeoutMs, logBase: path.join(out, label) });
      row = { suite: opts.suite, ...item, ws, ...r, grade: suite.grade(ws, ctx, r) };
    } catch (e) {
      row = { suite: opts.suite, ...item, ws, status: 'harness-error', errors: [String(e && e.stack || e)], credits: 0, secs: 0, toolCalls: [], batches: [], children: [], stderr: '', grade: { score: 0 } };
    }
    fs.appendFileSync(resultsPath, JSON.stringify({ ...row, chunks: undefined }) + '\n');
    console.log(`  done ${label}: status=${row.timedOut ? 'TIMEOUT' : row.status} model=${row.appliedModel || '-'} effort=${row.appliedEffort || '-'} credits=${(row.credits || 0).toFixed(3)} secs=${row.secs} score=${row.grade && row.grade.score !== undefined ? Number(row.grade.score).toFixed(2) : JSON.stringify(row.grade)}`);
    return row;
  });
  const summary = summarize(opts.suite, rows);
  fs.writeFileSync(path.join(out, 'summary.md'), `# ${opts.suite}\n\n${summary}\n`);
  console.log(`\n${summary}\n\nresults: ${resultsPath}`);
}

if (require.main === module) {
  main().catch((e) => { console.error(`[eval-models] ${e.message}`); process.exit(1); });
}

module.exports = { parseArgs, parseModelSpec, parseStream, lastJsonBlock, koreanRatio, summarize, SUITES };
