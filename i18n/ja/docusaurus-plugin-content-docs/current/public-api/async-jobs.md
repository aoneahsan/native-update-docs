---
sidebar_position: 3
title: 公開API — キューに入るジョブ
description: アップロードはジョブID付きの202を返します。ジョブの状態遷移、状態確認、処理失敗時の動作を説明します。
keywords: [Native Updateの非同期ジョブ, 202 Accepted, ジョブ状態の確認, CI deploy wait, OTAビルド処理]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# キューに入るジョブ

バンドルのアップロードには、ハッシュ計算、アプリの鍵による署名、保存などの時間がかかります。遅い回線で大きなバンドルを送る間ずっとHTTPリクエストを開いているとタイムアウトするため、公開APIは**すべてのアップロードをキューに入れ**、状態を確認するためのジョブを返します。

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202は受付であり、公開完了ではない

ここを取り違えないでください。202はサーバーがバンドルを受け取ったことを示します。ビルドは直ちに`processing`状態で作成されますが、**端末にはまだ届きません**。更新確認では`active`のビルドだけが配信されます。ジョブが`completed`を返したときに公開されます。

そのため、202を成功したリリースとして扱わず、ジョブの状態を確認してください。

## 状態を確認する

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production",
              "status": "active", "checksum": "e3b0c442…", "file_size": 2438012 },
  "error": null,
  "queued_at": "2026-07-16T09:00:00+00:00",
  "started_at": "2026-07-16T09:00:03+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

| 状態 | 意味 | 操作 |
|---|---|---|
| `pending` | キューに入り、未開始 | 状態確認を続ける |
| `processing` | 署名と保存の処理中 | 状態確認を続ける |
| `completed` | **公開済み。** `result`にビルドの情報が入る | 停止。成功 |
| `failed` | 再試行後も失敗。`error`に理由が入る | 停止。ビルドを失敗とする |

約5秒ごとに状態を確認します。処理自体は通常1分もかかりませんが、ワーカーは1分ごとにジョブを拾うため、問題と判断する前に少し余裕を持ってください。`completed`か`failed`で確認を止めます。どちらも最終状態です。

## 失敗した場合

失敗したジョブは、短時間の保存先の不調を乗り越えられるよう、待ち時間を延ばしながら**3回再試行**します（60秒、次に300秒）。すべて失敗した場合は次のようになります。

- ジョブは`failed`となり、`error`で理由を説明します。
- ビルドも`failed`となり、**有効にはなりません**。壊れたリリースは端末に届きません。
- アプリの所有者にメールが届きます。

原因を直し、同じバージョンで再度アップロードしてください。失敗したビルドはそのバージョンの再利用を妨げません。

## CIで使う

`--wait`を付け、終了コードで結果を判断します。

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait`はジョブの最終状態まで待機し、`completed`で0、`failed`で1を返します。付けない場合、アップロードの受付直後にコマンドが終了し、失敗したリリースも成功したビルドに見えてしまいます。

独自に実装する場合も、同じ流れにします。

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
    *)         sleep 5 ;;
  esac
done
```

ループにはタイムアウトを設けてください。いつまでも終わらないジョブでパイプラインを止め続けず、失敗として扱います。

## 表示できる範囲

ジョブを作ったトークンだけでなく、対象アプリを管理できるすべてのトークンからジョブを確認できます。そのため、トークンをローテーション・交換しても、進行中の配信が見えなくなることはありません。権限範囲外のアプリのジョブには、ほかの対象外リソースと同じく404を返します。
