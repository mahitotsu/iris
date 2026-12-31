/** UserPromptSubmit フック。会話の大きさを測り、目安を超えたときだけ AI に知らせる。外部には何も送らない。 */
import { readFileSync } from 'node:fs';
import { contextTokens } from './transcript.ts';

const DEFAULT_LIMIT = 100_000;

/** プラグインの設定 limit_tokens。ないか、正の数でなければ既定値にする。 */
function limitTokens(): number {
  const value = Number(process.env.CLAUDE_PLUGIN_OPTION_LIMIT_TOKENS);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_LIMIT;
}

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const tokens = contextTokens(input.transcript_path);
  const limit = limitTokens();
  if (tokens > limit) {
    const additionalContext =
      `この会話は ${tokens.toLocaleString('en-US')} トークンある（目安は ${limit.toLocaleString('en-US')}）。` +
      '今回の依頼に答え終えた時点で作業の区切りなら、スキル iris:switch-session を読み込み、' +
      '新しい会話への切り替えを準備して提案する。ボタンや引き継ぎの文は、依頼への答えをすべて書き終えたあと、最後に出す。' +
      '途中なら何も言わずに続ける。';
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } }));
  }
} catch {
  // 測れなくても、利用者の依頼は止めない
}
