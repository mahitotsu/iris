import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

const FIRST_SPAN = 1 << 20;

/** 会話の記録（JSONL）から、最後の応答で読み込んだトークン数を返す。なければ 0。末尾から範囲を広げて探す。 */
export function contextTokens(path: string): number {
  const fd = openSync(path, 'r');
  try {
    const total = fstatSync(fd).size;
    for (let span = FIRST_SPAN; ; span *= 4) {
      const start = Math.max(0, total - span);
      const buffer = Buffer.alloc(total - start);
      const read = readSync(fd, buffer, 0, buffer.length, start);
      const lines = buffer.toString('utf8', 0, read).split('\n');
      for (const line of lines.reverse()) {
        const tokens = tokensOf(line);
        if (tokens !== undefined) return tokens;
      }
      if (start === 0) return 0;
    }
  } finally {
    closeSync(fd);
  }
}

/** 本体の応答の行ならトークン数を返す。サブエージェントと、Claude Code が合成した応答は数えない。 */
function tokensOf(line: string): number | undefined {
  if (!line.includes('"usage"')) return undefined;
  let entry: any;
  try {
    entry = JSON.parse(line);
  } catch {
    return undefined; // 範囲の先頭で切れた行
  }
  if (entry?.type !== 'assistant' || entry.isSidechain || entry.message?.model === '<synthetic>') return undefined;
  const usage = entry.message?.usage ?? {};
  return (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
}
