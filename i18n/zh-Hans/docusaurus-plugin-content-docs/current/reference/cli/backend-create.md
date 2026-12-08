---
sidebar_position: 9
title: backend create — 生成自托管的 Express 更新服务器
description: native-update backend create express 会生成一个小型 Express 服务器：它响应插件的更新检测，为您上传的每个更新包签名，并通过您的 HTTPS 代理把更新包发给设备。
keywords: [native-update backend create, 自托管 OTA 服务器, Capacitor 更新服务器, native-update Express 服务器, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — 生成自托管的 Express 更新服务器

**`native-update backend create express` 会生成一个小型 Node.js 服务器，它响应插件发出的更新检测（`GET /v1/updates/check`），用您的私钥为您上传的每个更新包签名，并把 ZIP 发送给设备。** 它用一个设备密钥服务一个应用，把更新包和 JSON 索引一起保存在磁盘上，并运行在您自己的 HTTPS 反向代理之后。从 5.0.4 起，它与软件包仓库中的 `example-apps/node-express` 是同一份代码；两者一旦不一致，测试就会让软件包构建失败。

它不包含账户、控制台、灰度比例、增量补丁和对象存储。这些功能由托管服务 [Native Update](/backend/overview) 提供。

## 用法

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## 参数与选项

| 参数或选项 | 默认值 | 说明 |
|---|---|---|
| `<type>` | — | `express`，唯一的模板。 |
| `-o, --output <dir>` | `./native-update-backend` | 要写入的目录。如果目录已存在，命令以退出码 `1` 结束，不会覆盖任何内容。 |
| `-h, --help` | — | 显示帮助并退出。 |

## 生成的文件

```
native-update-backend/
├── server.js        # 完整的服务器
├── package.json     # express 5, multer 2, cors, dotenv；npm start
├── .env.example     # 服务器读取的全部设置
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # 安装说明，以及上传和检测命令
```

## 路由

| 路由 | 调用方 | 作用 |
|---|---|---|
| `GET /v1/updates/check?channel=production` | 插件 | 需要 `X-API-Key` 和 `X-Device-ID`，并读取 `X-Current-Version`。只有当渠道中最新的有效更新包比设备上的版本更新时，才会提供它。 |
| `GET /v1/bundles/:id/download` | 插件 | 发送更新包 ZIP。 |
| `POST /api/bundles/upload` | 您，携带 `X-Admin-Key` | 接收一个不超过 100 MB、带语义化版本号的 ZIP，计算其 SHA-256 校验和，并用 RSA-SHA256 对原始字节签名。 |
| `GET /api/bundles` | 您，携带 `X-Admin-Key` | 列出所有上传。 |
| `GET /api/health` | 您的监控 | 返回 `{ "status": "ok" }`。 |

提供更新时的响应包含 `version`、`bundleId`、`downloadUrl`、`checksum`、`signature`、`signatureAlgorithm`（`RSA-SHA256`）、`payloadType`（`web_bundle`）、`size`、`mandatory` 和 `releaseNotes`，这些字段的说明见 [API 契约](/backend/api-contract)。

## 配置

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

填写 `.env`：

| 设置 | 值 |
|---|---|
| `PUBLIC_BASE_URL` | 您的代理的 HTTPS 源地址，例如 `https://updates.example.com`。下载 URL 由它生成。 |
| `API_KEY` | 一个较长的随机值。应用会把它作为 `X-API-Key` 发送。 |
| `ADMIN_KEY` | 另一个不同的较长随机值，用于上传和列表。 |
| `SIGNING_PRIVATE_KEY_FILE` | `keys generate` 写出的 `private-….pem` 文件。 |
| `PORT`、`HOST` | 代理访问该进程的位置，默认是 `3000` 和 `127.0.0.1`。只有当代理运行在另一个容器中时，才设置 `HOST=0.0.0.0`。 |

然后运行 `npm start`。如果缺少必需的值，或者 `PUBLIC_BASE_URL` 不是 HTTPS，服务器会立即停止并指出问题所在。插件拒绝未加密的 HTTP，localhost 也不例外，因此设备始终通过代理访问服务器。

## 上传版本并检测

```bash
npx native-update bundle create ./www --version 1.1.0
# 使用它输出的 "File:" 路径，例如：
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

检测会返回 `available: true` 以及上述字段。已经在 `1.1.0` 的设备，或在其他渠道上的检测，会收到 `available: false`。

## 让应用连接服务器

把对应的公钥放进应用，并配置一次插件。`serverUrl` 就是 `PUBLIC_BASE_URL` 的值，`apiKey` 就是 `API_KEY`：

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## 不提供更新时的响应

| 状态码 | 响应体 | 何时出现 |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | 检测请求没有 `X-API-Key`。 |
| `401` | `{ "code": "API_KEY_INVALID" }` | 检测请求使用了其他密钥。密钥以恒定时间比较。 |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | 检测请求没有 `X-Device-ID`。 |
| `401` | `Invalid or missing X-Admin-Key header` | 上传或列表请求没有管理密钥。 |
| `400` | 原因，例如 `Only ZIP bundles are accepted` | 上传的不是单个 ZIP，或没有语义化版本号。 |
| `413` | `Bundle exceeds the 100 MB limit` | 更新包超过 100 MB。 |
| `404` | `Bundle not found` | 未知的更新包 ID。ID 已知但文件已从磁盘消失时，返回 `Not Found`。 |

## 投入使用之前

- 只运行一个实例。两个进程同时写入 `metadata.json` 可能会丢失一次上传。
- 备份 `bundles/` 和 `metadata.json`。`.gitignore` 会把它们以及 `.env`、`keys/` 排除在 git 之外。
- 私钥只留在服务器上。任何持有私钥的人都能签署您的应用会接受的更新包。
- 所有设备共用同一个 `API_KEY`，而下载 URL 对任何拿到它的人都有效。更大规模部署需要补充的内容见 [Node 和 Express 参考后端](/backend/node-express-minimal)。

## 5.0.4 之前

在 5.0.3 及更早版本中，该命令生成的 Express、Firebase 和 Vercel 起始项目从不响应插件的更新检测，`--with-monitoring` 和 `--with-admin` 还会添加返回虚构数字的路由。5.0.4 用本页介绍的可运行服务器替换了 Express 模板，其余部分已停用：

| 已停用 | 现在的行为 |
|---|---|
| `backend create firebase`、`backend create vercel` | 以退出码 `1` 结束，并引导您使用 `backend create express` 或托管服务。 |
| `--with-monitoring`、`--with-admin` | 只显示一条提示，不做任何更改。 |

## 常见错误

| 消息 | 原因 | 解决方法 |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | 输出目录已存在。 | 换一个 `--output`。 |
| `The firebase template was retired in 5.0.4: …` | 已停用的类型（`firebase` 或 `vercel`）。 | 使用 `express` 或托管服务。 |
| `Unknown backend type "<type>". The one template is express.` | 其他任何类型。 | 使用 `express`。 |
| `Could not write the server: <message>` | 文件系统错误，例如权限被拒绝或磁盘已满。 | 排除原因后重新运行。 |

以上每种情况的退出码都是 `1`，成功时为 `0`。

## 成功时的输出

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
