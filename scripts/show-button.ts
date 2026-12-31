/** Stop フック。答えの最後に合図の文があるときだけ、ボタンを出すよう AI に知らせる。外部には何も送らない。 */
import { readFileSync } from 'node:fs';

/** skills/switch-session/SKILL.md に同じ文がある。変えるときは両方を直す。 */
const SIGNAL = '続きを始めるボタンを、このあとに出します。';

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  // stop_hook_active は、このフックで続けたあとの終了。繰り返さない
  if (!input.stop_hook_active && input.last_assistant_message.trimEnd().endsWith(SIGNAL)) {
    const reason =
      '答えは利用者に届いた。直前の答えの内容まで含めて引き継ぎの文を仕上げ、' +
      'ツール mcp__claude-vscode__suggestSession を 1 回だけ呼ぶ。' +
      '呼んだあとは「続きは、上のボタンから始められます。」の 1 文だけを書いて終える。報告や要約を繰り返さない。';
    console.log(JSON.stringify({ decision: 'block', reason }));
  }
} catch {
  // 読めなくても、会話の終了は止めない
}
