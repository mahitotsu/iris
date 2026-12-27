import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const HOOK = join(import.meta.dirname, '../scripts/context-size.ts');
const dir = mkdtempSync(join(tmpdir(), 'iris-'));
after(() => rmSync(dir, { recursive: true }));

function reply(tokens: number, extra: object = {}, model = 'claude') {
  // 3 種類の入力に分け、足し合わせることも確かめる
  const usage = { input_tokens: 1, cache_creation_input_tokens: 9, cache_read_input_tokens: tokens - 10, output_tokens: 999_999 };
  return JSON.stringify({ type: 'assistant', message: { model, usage }, ...extra });
}

function run(stdin: string, limit?: string) {
  const env = { ...process.env };
  delete env.CLAUDE_PLUGIN_OPTION_LIMIT_TOKENS;
  if (limit !== undefined) env.CLAUDE_PLUGIN_OPTION_LIMIT_TOKENS = limit;
  const result = spawnSync(process.execPath, [HOOK], { input: stdin, env, encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  return result.stdout;
}

function hook(lines: string[], limit?: string): string {
  const path = join(dir, 'transcript.jsonl');
  writeFileSync(path, lines.join('\n') + '\n');
  const out = run(JSON.stringify({ transcript_path: path }), limit);
  if (out === '') return '';
  const { hookEventName, additionalContext } = JSON.parse(out).hookSpecificOutput;
  assert.equal(hookEventName, 'UserPromptSubmit');
  return additionalContext;
}

test('目安ちょうどまでは何も出さない', () => {
  assert.equal(hook([reply(100_000)]), '');
});

test('目安を超えたら、大きさとスキルの名前を知らせる', () => {
  const text = hook([reply(100_001)]);
  assert.match(text, /100,001 トークン/);
  assert.match(text, /iris:switch-session/);
});

test('最後の応答の大きさを使う', () => {
  assert.equal(hook([reply(200_000), reply(50_000)]), '');
});

test('設定した目安を使う', () => {
  assert.match(hook([reply(5_000)], '4000'), /目安は 4,000/);
  assert.equal(hook([reply(150_000)], '200000'), '');
});

test('設定が不正なら既定の目安を使う', () => {
  for (const limit of ['', 'abc', '0', '-1', '${user_config.limit_tokens}']) {
    assert.equal(hook([reply(100_000)], limit), '');
    assert.match(hook([reply(100_001)], limit), /目安は 100,000/);
  }
});

test('サブエージェントと合成の応答を数えない', () => {
  assert.equal(hook([reply(50_000), reply(300_000, { isSidechain: true }), reply(300_000, {}, '<synthetic>')]), '');
  assert.match(hook([reply(150_000), reply(10, { isSidechain: true }), reply(10, {}, '<synthetic>')]), /150,000/);
});

test('最後の応答が末尾から 1 MB より前でも見つける', () => {
  const filler = JSON.stringify({ type: 'user', message: 'あ'.repeat(1_000_000) });
  assert.match(hook([reply(150_000), filler, filler]), /150,000/);
});

test('応答のない会話、読めない記録、壊れた入力では何も出さない', () => {
  assert.equal(hook([JSON.stringify({ type: 'user' })]), '');
  assert.equal(run(JSON.stringify({ transcript_path: join(dir, 'none') })), '');
  assert.equal(run('{'), '');
  assert.equal(run(''), '');
});
