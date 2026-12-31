import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const HOOK = join(import.meta.dirname, '../scripts/show-button.ts');
const SKILL = join(import.meta.dirname, '../skills/switch-session/SKILL.md');
const SIGNAL = '続きを始めるボタンを、このあとに出します。';

function run(stdin: string): string {
  const result = spawnSync(process.execPath, [HOOK], { input: stdin, encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  return result.stdout;
}

const stop = (message: string, active = false) =>
  run(JSON.stringify({ stop_hook_active: active, last_assistant_message: message }));

test('答えが合図の文で終わったら、ボタンを出すよう知らせる', () => {
  const out = JSON.parse(stop(`直しました。\n\n${SIGNAL}\n`));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /mcp__claude-vscode__suggestSession/);
});

test('合図の文がないか、途中にあるだけなら何も出さない', () => {
  assert.equal(stop('直しました。'), '');
  assert.equal(stop(`${SIGNAL}\n\nほかにも直しました。`), '');
});

test('フックで続けたあとの終了では、繰り返さない', () => {
  assert.equal(stop(SIGNAL, true), '');
});

test('壊れた入力や、答えのない入力では何も出さない', () => {
  assert.equal(run('{'), '');
  assert.equal(run('{}'), '');
});

test('手順にある合図の文は、フックの文と同じ', () => {
  assert.ok(readFileSync(SKILL, 'utf8').includes(SIGNAL));
});
