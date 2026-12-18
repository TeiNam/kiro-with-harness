'use strict';
// humanize-korean 이식판: SKILL.md 가 가리키는 파일이 있고, 설치되는 스킬 배치 그대로 상위 스크립트가 돈다.
// (스크립트는 상위 im-not-ai 의 바이트 동일 사본 — 경로 해석은 scripts/ 의 부모에서 references/ 를 찾는다.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SKILL = path.join(__dirname, '..', 'skills', 'humanize-korean');
const has = (bin) => spawnSync(bin, ['--version'], { encoding: 'utf8' }).status === 0;
const py = has('uv') ? ['uv', ['run', '--no-project']] : has('python3') ? ['python3', []] : null;

test('SKILL.md 가 링크한 references/·scripts/ 파일이 모두 있다', () => {
  const md = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  const refs = [...md.matchAll(/\]\(((?:references|scripts)\/[^)#]*)\)/g)].map((m) => m[1]);
  const scripts = [...md.matchAll(/\$SKILL_ROOT\/scripts\/([\w.]+\.py)/g)].map((m) => `scripts/${m[1]}`);
  const missing = [...new Set([...refs, ...scripts])].filter((r) => !fs.existsSync(path.join(SKILL, r)));
  assert.deepStrictEqual(missing, []);
});

test('스킬 배치에서 정량 shim 이 route_hint 를 내고, 게이트가 통째로 바뀐 윤문을 중단(exit 2)시킨다', { skip: !py && 'uv·python3 없음' }, () => {
  const run = fs.mkdtempSync(path.join(os.tmpdir(), 'kh-humanize-'));
  try {
    const call = (script, args) => spawnSync(py[0], [...py[1], path.join(SKILL, 'scripts', script), ...args],
      { encoding: 'utf8', timeout: 60000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }); // 저장소에 __pycache__ 를 남기지 않는다
    fs.writeFileSync(path.join(run, '01_input.txt'), '결론적으로, 우리는 이러한 변화에 대해 적극적으로 대응할 필요가 있다.\n');
    const shim = call('prepare_monolith_input.py', ['--run-dir', run, '--genre', 'column']);
    assert.strictEqual(shim.status, 0, shim.stderr);
    assert.match(JSON.parse(fs.readFileSync(path.join(run, '00_metrics.json'), 'utf8')).route_hint, /^(light|standard|heavy)$/);
    fs.writeFileSync(path.join(run, 'final.md'), '어제 시장에 가서 사과 세 개와 배 두 개를 샀더니 주인이 덤으로 귤을 줬다.\n');
    const gate = call('verify_gates.py', ['--before', path.join(run, '01_input.txt'), '--after', path.join(run, 'final.md'), '--genre', 'column']);
    assert.strictEqual(gate.status, 2, gate.stdout + gate.stderr);
  } finally {
    fs.rmSync(run, { recursive: true, force: true });
  }
});
