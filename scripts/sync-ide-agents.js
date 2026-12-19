#!/usr/bin/env node
'use strict';
/**
 * sync-ide-agents.js — IDE 에이전트(.md) frontmatter 의 tools·permissions 를 CLI 판(JSON)과 맞춘다.
 *
 * IDE 1.0 과 CLI V3 는 같은 에이전트 설정 형식이다(kiro.dev/docs/custom-agents/configuration-reference).
 * 그런데 IDE 판에는 permissions 가 없어 CLI 의 deny(rm -rf, force push, -auto-approve …)가 IDE 에서 적용되지 않았고,
 * 리뷰어는 shell 이 없어 프롬프트가 시키는 검사를 돌리지 못했다. 권한의 단일 출처는 CLI JSON 이다.
 *
 * - tools: CLI tools ∪ 기존 IDE tools (`knowledge` 는 CLI 전용 도구라 뺀다)
 * - permissions: CLI permissions.rules 그대로(JSON 흐름 표기 — YAML 의 부분집합이라 그대로 읽힌다)
 * - includeMcpJson: CLI 에 mcpServers 가 있는 에이전트는 IDE 에서 워크스페이스 mcp.json(프록시 포함)을 쓴다
 * - 본문(시스템 프롬프트)은 건드리지 않는다. IDE 판이 없으면 CLI 프롬프트로 새로 만든다.
 *
 *   node scripts/sync-ide-agents.js          # 적용
 *   node scripts/sync-ide-agents.js --check  # 어긋난 파일만 보고(종료 코드 1)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IDE = path.join(ROOT, 'agents', 'ide');
const CLI_DIRS = ['global', 'workspace'].map((d) => path.join(ROOT, 'agents', 'cli', d));
const CLI_ONLY_AGENTS = new Set(['kiro-cli']); // IDE 는 자체 메인 에이전트를 쓴다
const CLI_ONLY_TOOLS = new Set(['knowledge']);
const MANAGED_KEYS = ['tools', 'includeMcpJson', 'permissions'];

function cliAgents() {
  const out = [];
  for (const d of CLI_DIRS) {
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort()) {
      const name = f.replace(/\.json$/, '');
      if (!CLI_ONLY_AGENTS.has(name)) out.push({ name, json: JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) });
    }
  }
  return out;
}

/** frontmatter 를 최상위 키 단위 블록으로 나눈다(들여쓴 줄은 앞 키에 붙는다). */
function splitFrontmatter(raw) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(raw);
  if (!m) return null;
  const blocks = [];
  for (const line of m[1].split('\n')) {
    const k = /^([A-Za-z_]+)\s*:/.exec(line);
    if (k) blocks.push({ key: k[1], lines: [line] });
    else if (blocks.length) blocks[blocks.length - 1].lines.push(line);
  }
  return { blocks, body: raw.slice(m[0].length) };
}

function managedBlocks(cli, ideTools) {
  const tools = [...new Set([...(cli.tools || []).filter((t) => !CLI_ONLY_TOOLS.has(t)), ...ideTools])];
  const blocks = [{ key: 'tools', lines: [`tools: ${JSON.stringify(tools).replace(/","/g, '", "')}`] }];
  if (cli.mcpServers && Object.keys(cli.mcpServers).length) blocks.push({ key: 'includeMcpJson', lines: ['includeMcpJson: true'] });
  const rules = (cli.permissions && cli.permissions.rules) || [];
  if (rules.length) {
    const json = JSON.stringify({ rules }, null, 2).split('\n');
    blocks.push({ key: 'permissions', lines: [`permissions: ${json[0]}`, ...json.slice(1).map((l) => `  ${l}`)] });
  }
  return blocks;
}

function render(fmBlocks, body) {
  return `---\n${fmBlocks.flatMap((b) => b.lines).join('\n')}\n---\n${body}`;
}

function sync({ check = false } = {}) {
  const drift = [];
  for (const { name, json } of cliAgents()) {
    const file = path.join(IDE, `${name}.md`);
    let next;
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const fm = splitFrontmatter(raw);
      if (!fm) throw new Error(`${name}.md: frontmatter 없음`);
      const toolsBlock = fm.blocks.find((b) => b.key === 'tools');
      const ideTools = toolsBlock ? JSON.parse(toolsBlock.lines.join(' ').replace(/^tools:\s*/, '')) : [];
      const kept = fm.blocks.filter((b) => !MANAGED_KEYS.includes(b.key));
      next = render([...kept, ...managedBlocks(json, ideTools)], fm.body);
      if (next === raw) continue;
    } else {
      const head = [
        { key: 'name', lines: [`name: ${name}`] },
        { key: 'description', lines: [`description: ${json.description}`] },
        ...(json.model ? [{ key: 'model', lines: [`model: ${json.model}`] }] : []),
      ];
      next = render([...head, ...managedBlocks(json, [])], `\n${json.prompt.trim()}\n`);
    }
    drift.push(name);
    if (!check) fs.writeFileSync(file, next);
  }
  return drift;
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const drift = sync({ check });
  if (check) {
    if (drift.length) { console.error(`IDE 에이전트가 CLI 판과 어긋남: ${drift.join(', ')}\n  node scripts/sync-ide-agents.js 로 맞춘다`); process.exit(1); }
    console.log('IDE agents in sync');
  } else {
    console.log(drift.length ? `updated ${drift.length}: ${drift.join(', ')}` : 'IDE agents already in sync');
  }
}

module.exports = { sync, splitFrontmatter, CLI_ONLY_TOOLS };
