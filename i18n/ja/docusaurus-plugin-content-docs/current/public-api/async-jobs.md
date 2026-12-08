---
sidebar_position: 3
title: 公開API — キューに入るジョブ
description: "アップロードはジョブID付きの202を返します。ジョブの状態遷移、一定間隔で問い合わせずに完了を知る方法、処理失敗時の動作を説明します。"
keywords: [Native Updateの非同期ジョブ, 202 Accepted, ジョブ状態のシグナル, CI deploy wait, OTAビルド処理]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# キューに入るジョブ

バンドルのアップロードには、ハッシュ計算、アプリの鍵による署名、保存などの時間がかかります。遅い回線で大きなバンドルを送る間ずっとHTTPリクエストを開いているとタイムアウトするため、公開APIは**すべてのアップロードをキューに入れ**、進行を追うためのジョブを返します。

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

そのため、202を成功したリリースとして扱わず、ジョブの結果を待ってください。

## 読み取ってから待ち受ける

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
  "finished_at": "2026-07-16T09:00:12+00:00",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

| 状態 | 意味 | 操作 |
|---|---|---|
| `pending` | キューに入り、未開始 | 次のシグナルを待つ |
| `processing` | 署名と保存の処理中 | 次のシグナルを待つ |
| `completed` | **公開済み。** `result`にビルドの情報が入る | 停止。成功 |
| `failed` | 再試行後も失敗。`error`に理由が入る | 停止。ビルドを失敗とする |

`live`は、このジョブの変化をサービスがどこで知らせるかを示します。お使いのアカウントに属するSupabase Realtime Broadcastのトピックです。`key`（公開シグナルのトピックだけを開ける公開可能キー）を使って`socket`で`realtime:<topic>`に参加し、参加後にジョブを一度読み取り、`kind: "jobs"`の`signal`が届くたびにもう一度読み取ります。メッセージは「もう一度読んでください」と伝えるだけで、答えはジョブを読み取った結果です。処理は通常1分よりずっと短く終わります。`completed`か`failed`で止めます。どちらも最終状態です。

トークンがジョブを開始したアカウントとは別のアカウントのものである場合や、サーバーがシグナルを送らない場合（Realtimeのないセルフホストのバックエンドなど）は、`live`が`null`になります。その場合は、下のシェルのループのように、間隔を2秒、4秒、最大30秒まで広げながら、上限時間を決めてジョブを読み取ってください。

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

`--wait`はジョブの`live`トピックに参加し、シグナルのたびにジョブを読み直して、`completed`で0、`failed`で1を返します。CIのマシンからソケットに接続できない場合は、同じ10分の上限内で間隔を広げながら読み取ります。付けない場合、アップロードの受付直後にコマンドが終了し、失敗したリリースも成功したビルドに見えてしまいます。

WebSocketのない素のシェルで独自に実装する場合は、間隔を広げながら読み取り、上限時間に達したら打ち切ります。

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

gap=2; deadline=$(( $(date +%s) + 600 ))
while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
  esac
  [ "$(date +%s)" -ge "$deadline" ] && { echo "timed out"; exit 1; }
  sleep "$gap"; gap=$(( gap * 2 > 30 ? 30 : gap * 2 ))
done
```

上限時間は必ず設けてください。いつまでも終わらないジョブでパイプラインを止め続けず、失敗として扱います。

## 表示できる範囲

ジョブを作ったトークンだけでなく、対象アプリを管理できるすべてのトークンからジョブを確認できます。そのため、トークンをローテーション・交換しても、進行中の配信が見えなくなることはありません。権限範囲外のアプリのジョブには、ほかの対象外リソースと同じく404を返します。
