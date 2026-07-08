# QUERY Method BFF Lab

[RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html) で標準化された HTTP メソッド **`QUERY`** を、分析ダッシュボード BFF における **RLS（Row Level Security）コンテキスト + 複雑な検索条件** の受け渡しユースケースで試す実験プロジェクトです。

Metier ポートフォリオ [Labs](https://metier-profiles.web.app/#labs) 掲載用。

## 背景

データ分析基盤・ダッシュボード開発では、フロントエンド ↔ BFF ↔ バックエンド間で次のような課題がありました。

- **RLS スコープ**（テナント・組織・拠点など）をセッションから解決し、検索 API に渡す
- **ネストしたフィルタ条件**（日付範囲・地域・機種・シリアル番号など）をまとめて送る
- 状態を変えない **読み取り専用** であること
- 可能なら **キャッシュ** も効かせたい

従来は `GET` だと URL 長制限・条件の可視化、`POST /search` だと「検索なのに POST」という意味論のズレが残ります。  
`QUERY` は **「ボディを持てる、安全で冪等な GET」** として、このギャップを埋める選択肢になり得ます。

参考: [新しいHTTPメソッド「QUERY」をHono + Bunで実装してみる（Qiita）](https://qiita.com/maaaashi/items/6eefccb7361f64607865)

## 技術スタック

| 項目           | 内容                                                                          |
| -------------- | ----------------------------------------------------------------------------- |
| ランタイム     | Node.js 22+（Bun でも動作可能）                                               |
| フレームワーク | [Hono](https://hono.dev/)                                                     |
| バリデーション | Zod + @hono/zod-validator                                                     |
| デモ UI        | 静的 HTML / CSS / JS                                                          |
| 本番ホスト     | [Cloudflare Workers](https://query-method-bff.cottony-cashew-f5d.workers.dev) |

## ライブデモ

- **デモ URL:** https://query-method-bff.bissetmm.workers.dev
- **GitHub:** https://github.com/bissetmm/query-method-bff（公開後）

## クイックスタート

```bash
cd query-method-bff
npm install
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開き、フォームから `QUERY` リクエストを送信できます。

## API

### `GET /ping`

ヘルスチェック。

### `OPTIONS /metrics`

エンドポイントが `QUERY` を受け付けるか確認します。

```bash
curl -s -X OPTIONS http://localhost:3000/metrics -i
```

レスポンス例:

```http
HTTP/1.1 204 No Content
Allow: QUERY, OPTIONS
Accept-Query: application/json
```

### `QUERY /metrics`

RLS コンテキストと検索フィルタを JSON ボディで受け取り、集計結果を返します。

```bash
curl -s -X QUERY http://localhost:3000/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "rls": {
      "tenantId": "tenant-a",
      "organizationIds": [1, 2],
      "locationIds": [10, 20]
    },
    "filter": {
      "dateRange": { "start": "2026-06-01", "end": "2026-06-07" },
      "regionIds": [1, 2],
      "assetTypes": ["ATM", "RBW100"],
      "limit": 5
    }
  }'
```

#### リクエストボディ

| フィールド            | 型               | 説明                     |
| --------------------- | ---------------- | ------------------------ |
| `rls.tenantId`        | string           | テナント ID（必須）      |
| `rls.organizationIds` | number[]         | 組織スコープ（任意）     |
| `rls.locationIds`     | number[]         | 拠点スコープ（任意）     |
| `filter.dateRange`    | `{ start, end }` | 日付範囲（任意）         |
| `filter.regionIds`    | number[]         | 地域 ID（任意）          |
| `filter.assetTypes`   | string[]         | 機種（任意）             |
| `filter.serialNumber` | string           | シリアル部分一致（任意） |
| `filter.limit`        | number           | 最大件数 1–100（任意）   |

#### レスポンス

```json
{
  "method": "QUERY",
  "rlsApplied": { "tenantId": "tenant-a", "organizationIds": [1, 2] },
  "summary": {
    "rowCount": 3,
    "totalProcessed": 2940,
    "totalErrors": 25,
    "errorRate": 0.0085
  },
  "rows": [ ... ]
}
```

## ディレクトリ構成

```
query-method-bff/
├── public/           # デモ UI
├── src/
│   ├── data/         # サンプルメトリクス
│   ├── domains/      # RLS 適用・フィルタロジック
│   ├── handlers/     # QUERY / OPTIONS ハンドラ
│   └── index.ts      # エントリポイント
├── package.json
└── README.md
```

## 注意事項

- `QUERY` は 2026 年時点では **Proposed Standard**（RFC 10008）であり、ブラウザ・プロキシ・CDN の対応はこれからです。
- 本番導入前は `POST` との **併用・フォールバック** を検討してください。
- 本デモの RLS はリクエストボディの値でフィルタする **簡略化モデル** です。実際の BFF ではセッション（Redis 等）から RLS を解決し、クライアントから tenantId を直接受け取らない設計が一般的です。

## デプロイ

### Cloudflare Workers（推奨・QUERY 対応）

**Node.js 20 以上が必要です**（Wrangler 4 は Node 14 では `Unexpected token '{'` になります）。

```bash
nvm use          # .nvmrc → Node 22
npm install
npx wrangler login   # 初回のみ
npm run deploy
```

### Firebase Hosting（静的 UI のみ）

`metier-profiles` プロジェクトの `query-method-bff` サイトへ静的ファイルを配信します（API は別途 Workers 等が必要）。

```bash
npm run deploy:firebase
```

### Firebase Cloud Functions

`metier-profiles` プロジェクトは Blaze プランへのアップグレードが必要です。`functions/` に Hono ラッパーを同梱済みです。

## ライセンス

MIT（Metier Labs 実験プロジェクト）
