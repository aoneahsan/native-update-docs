---
sidebar_position: 3
title: 公共 API — 队列作业
description: 上传返回带作业 ID 的 202 响应。了解作业生命周期、状态轮询和处理失败后的行为。
keywords: [native-update 异步作业, 202 accepted, 轮询作业状态, ci deploy wait, ota 构建处理]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# 队列作业

上传更新包需要服务器计算哈希、使用应用密钥签名并存储文件。若为此一直保持 HTTP 请求连接，大型更新包在慢速网络上容易超时。因此，公共 API **将每次上传放入队列**，并返回可供轮询的作业。

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 表示已接收，不表示已上线

这是最关键的区别。202 表示服务器已接收您的更新包。构建记录立即创建，状态为 `processing`，**设备不会看到它**；更新检测只提供 `active` 状态的构建。作业变为 `completed` 后，构建才会上线。

因此不要把 202 当成发布成功。请轮询作业状态。

## 轮询作业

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

| 状态 | 含义 | 操作 |
|---|---|---|
| `pending` | 已入队，尚未开始 | 继续轮询 |
| `processing` | 正在签名并存储 | 继续轮询 |
| `completed` | **已上线。**`result` 中包含构建信息 | 停止轮询；成功 |
| `failed` | 重试后仍失败；`error` 说明原因 | 停止轮询；让构建失败 |

大约每 5 秒轮询一次。处理通常远少于一分钟，但工作任务每分钟领取一次作业，因此判断异常前要留出余量。`completed` 和 `failed` 是最终状态，遇到任何一个都应停止。

## 处理失败时

失败的作业会按退避间隔**重试 3 次**（60 秒，然后 300 秒），以便越过短暂的存储故障。如果所有尝试都失败：

- 作业变为 `failed`，`error` 说明原因；
- 构建标记为 `failed`，**永远不会变为 active**，因此有问题的版本不会发送到设备；
- 应用所有者收到邮件。

修复原因后可使用相同版本重新上传；失败的构建不会占住版本号。

## 在 CI 中使用

使用 `--wait`，并依据退出码判断结果：

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` 会一直轮询到作业结束：`completed` 时退出码为 0，`failed` 时为 1。如果不加此选项，命令在服务器接收上传后就退出，失败的发布也可能表现为构建通过。

如果自行实现，请保持同样的流程：

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/com.example.app/builds" | jq -r '.data.job_id')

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

给循环设置超时。作业长期没有结果时，应让流水线失败，不能一直挂起。

## 可见范围

任何有权管理该应用的令牌都能查看其作业，不仅限于创建该作业的令牌。因此轮换或替换令牌不会让正在处理的部署失去可见性。对令牌权限范围外的应用作业，接口与其他越权资源一样返回 404。
