'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const { mergeMcpConfig } = require(path.join(ROOT, 'scripts/lib/mcp-merge'));

const MINE = { command: 'node', args: ['mine.js'], env: { TOKEN: '${MY_TOKEN}' } };

/** 임시 프로젝트에 IDE(또는 CLI) 티어를 설치하는 도우미를 넘긴다. */
function withProject(run) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-mcp-merge-'));
  const mcpPath = path.join(tmp, '.kiro', 'settings', 'mcp.json');
  const manifestPath = path.join(tmp, '.kiro', '.harness-manifest.json');
  const install = (...args) => {
    const r = spawnSync('node', [path.join(ROOT, 'install.js'), ...args, `--target=${tmp}`], {
      cwd: ROOT, encoding: 'utf8', timeout: 60000, env: { ...process.env, HOME: tmp },
    });
    assert.strictEqual(r.status, 0, r.stderr);
    return r.stdout + r.stderr;
  };
  const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
  const writeMcp = (value) => {
    fs.mkdirSync(path.dirname(mcpPath), { recursive: true });
    fs.writeFileSync(mcpPath, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  };
  try {
    run({ mcpPath, manifestPath, install, writeMcp, readMcp: () => readJson(mcpPath), readManifest: () => readJson(manifestPath) });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('merge: 사용자 서버와 다른 최상위 키를 남기고 하네스 서버를 더한다', () => {
  const r = mergeMcpConfig(JSON.stringify({ powers: { a: 1 }, mcpServers: { mine: MINE } }), { fetch: { command: 'uvx' } });
  assert.deepStrictEqual(r.config, { powers: { a: 1 }, mcpServers: { mine: MINE, fetch: { command: 'uvx' } } });
  assert.deepStrictEqual([r.kept, r.conflicts, Object.keys(r.owned)], [['mine'], [], ['fetch']]);
});

test('merge: 손대지 않은 하네스 서버는 갱신·제거하고, 고친 것은 사용자 것으로 둔다', () => {
  const previous = { a: { command: 'v1' }, gone: { command: 'x' }, edited: { command: 'v1' } };
  const now = { a: { command: 'v1' }, gone: { command: 'x' }, edited: { command: 'v1', disabled: true } };
  const r = mergeMcpConfig(JSON.stringify({ mcpServers: now }), { a: { command: 'v2' }, edited: { command: 'v2' } }, previous);
  assert.deepStrictEqual(r.config.mcpServers, { edited: { command: 'v1', disabled: true }, a: { command: 'v2' } });
  assert.deepStrictEqual(r.conflicts, ['edited']);
  assert.deepStrictEqual(r.owned, { a: { command: 'v2' } });
});

test('merge: 읽을 수 없는 내용은 오류로 돌려준다, 빈 파일은 새 파일로 본다', () => {
  for (const bad of ['{ "mcpServers": { // 주석\n } }', '[]', '{"mcpServers": []}', 'null']) {
    assert.ok(mergeMcpConfig(bad, {}).error, bad);
  }
  assert.deepStrictEqual(mergeMcpConfig(' \n', { a: {} }).config, { mcpServers: { a: {} } });
  assert.deepStrictEqual(mergeMcpConfig(null, {}).config, { mcpServers: {} });
});

test('e2e: 처음 설치와 재설치 모두 사용자 서버를 지우지 않는다', () => {
  withProject(({ install, writeMcp, readMcp, readManifest }) => {
    writeMcp({ mcpServers: { mine: MINE } });
    install('ide', '--workload=cloud');
    assert.deepStrictEqual(readMcp().mcpServers.mine, MINE);
    assert.ok(readMcp().mcpServers.cloudwatch, '하네스 서버도 들어간다');
    const manifest = readManifest();
    assert.ok(!manifest.managedFiles.includes('settings/mcp.json'), '통째로 지울 수 있는 관리 파일이 아니다');
    assert.ok(manifest.mcpServers.cloudwatch && !manifest.mcpServers.mine);

    // 설치 뒤에 추가하고 고친 것도 남는다. cloud 를 빼면 하네스 서버만 빠진다.
    const edited = readMcp();
    writeMcp({ mcpServers: { ...edited.mcpServers, later: { url: 'https://example.com/mcp' }, terraform: { ...edited.mcpServers.terraform, disabled: true } } });
    install('ide', '--workload=python');
    const after = readMcp().mcpServers;
    assert.deepStrictEqual(after.mine, MINE);
    assert.ok(after.later && after.terraform.disabled && after.mcpydoc);
    assert.ok(!after.cloudwatch, '선택에서 빠진 하네스 서버는 뺀다');
  });
});

test('e2e: 기록이 없던 옛 설치본에서도 사용자 서버를 남긴다', () => {
  withProject(({ manifestPath, install, writeMcp, readMcp, readManifest }) => {
    install('ide', '--workload=cloud');
    const { mcpServers, ...old } = readManifest();
    fs.writeFileSync(manifestPath, JSON.stringify({ ...old, managedFiles: [...old.managedFiles, 'settings/mcp.json'] }));
    writeMcp({ mcpServers: { ...readMcp().mcpServers, mine: MINE } });
    install('ide', '--workload=cloud');
    assert.deepStrictEqual(readMcp().mcpServers.mine, MINE);
    assert.deepStrictEqual(readManifest().mcpServers, mcpServers, '그대로인 하네스 서버는 다시 하네스 것으로 기록한다');
  });
});

test('e2e: 깨진 mcp.json 은 건드리지 않고 경고한다', () => {
  withProject(({ mcpPath, install, writeMcp }) => {
    const broken = '{ "mcpServers": { "mine": {} }, }';
    writeMcp(broken);
    assert.match(install('ide', '--workload=cloud'), /WARN: .*mcp\.json/);
    assert.strictEqual(fs.readFileSync(mcpPath, 'utf8'), broken);
  });
});

test('e2e: --dry-run 은 mcp.json 을 바꾸지 않고, CLI 티어로 바꾸면 하네스 서버만 뺀다', () => {
  withProject(({ mcpPath, install, writeMcp, readMcp }) => {
    writeMcp({ mcpServers: { mine: MINE } });
    const before = fs.readFileSync(mcpPath, 'utf8');
    install('ide', '--workload=cloud', '--dry-run');
    assert.strictEqual(fs.readFileSync(mcpPath, 'utf8'), before);
    install('ide', '--workload=cloud');
    install('cli', '--scope=workspace', '--workload=cloud');
    assert.deepStrictEqual(readMcp(), { mcpServers: { mine: MINE } });
  });
});
