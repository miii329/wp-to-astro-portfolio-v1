# wp-to-astro-portfolio-v1

WordPressの`wordpress-export-to-markdown`出力をAstroに取り込むための雛形です。

## 前提

- このプロジェクト: `/Users/mizuki/develop/site/wp-to-astro-portfolio-v1`
- WordPress出力: `/Users/mizuki/develop/site/wp-migration/output`

## コマンド

- `pnpm dev`: 開発サーバー起動
- `pnpm build`: 本番ビルド
- `pnpm migrate:wp`: WordPress出力をAstro contentへ移行

## 移行手順

1. 必要ならWordPress側でエクスポート
2. このプロジェクトで`pnpm migrate:wp`を実行
3. `pnpm dev`で表示確認

### 別パスを指定する場合

`pnpm migrate:wp -- /absolute/path/to/output`

## 生成先

- 投稿Markdown: `src/content/posts/*.md`
- 固定ページMarkdown: `src/content/sitePages/*.md`
- 投稿画像: `public/images/posts/{slug}/*`

## ルーティング

- トップ: `/`
- 投稿一覧: `/works`
- 投稿詳細: `/works/{slug}`
- 固定ページ詳細: `/pages/{slug}`
