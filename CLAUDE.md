# CLAUDE.md

Iris は、長くなった会話を新しい会話へ引き継ぐ Claude Code のプラグイン。入口は [README.md](README.md)。このファイルには、このリポジトリを開発するときの約束事と、つまずきやすい点だけを置く。

## 更新先
| 変えること | 更新先 |
|---|---|
| 引き継ぎの手順、引き継ぎの文に書くこと | [skills/switch-session/SKILL.md](skills/switch-session/SKILL.md) |
| 大きさの測り方 | `scripts/transcript.ts` |
| 知らせる条件と文、目安の既定値 | `scripts/context-size.ts`。既定値は `.claude-plugin/plugin.json` にもあるので、両方を直す |
| ボタンを出すきっかけ | `scripts/show-button.ts`。合図の文は SKILL.md にもあるので、両方を直す |
| 設計の判断と理由 | [docs/design-decisions.md](docs/design-decisions.md) |

- 人が読む文書は日本語で、スキル `kothar:write-docs` に従って書く。
- 特定の PC、プロジェクト、エディターを前提にした手順を書かない。使えるときだけ使う形にする。

## つまずきやすい点
- フックは、依頼を送るたびと、答えが終わるたびに動く。失敗しても依頼や終了を止めず（終了コード 0）、外部に何も送らない。この 2 つを崩さない。
- 会話の記録（JSONL）の形式は、公開の仕様ではない。大きさが測れなくなったら、まず形式の変化を疑う。
- 利用者が `limit_tokens` を設定していないと、`plugin.json` の既定値はフックに渡らない（Claude Code 2.1.347 で確認）。コード側の既定値を消さない。
- `plugin.json` の `version` を上げないと、入れた側に変更が届かない。

## 承認が要る操作
- コミット: 区切りのよいところで、利用者に確認してから行う。push は利用者が行う。
- 削除と、戻しにくい操作: 対象を見せて、承認を得てから行う。
- 認証情報、アカウント ID、メールアドレスは、文書にもコードにも書かない。

## 開発
- Node.js 24 以上。TypeScript はビルドせず、Node の型の除去で実行する（import は `.ts` 拡張子つき）。実行時の依存はない。
- `npm install` のあと、`npm test` と `npm run typecheck`。定義は `claude plugin validate .` で確かめる。CLAUDE.md が利用者に渡らないという警告は、意図どおりなので残す。
- 入れる前に試すときは、このリポジトリの場所を `claude --plugin-dir` に渡して起動する。
