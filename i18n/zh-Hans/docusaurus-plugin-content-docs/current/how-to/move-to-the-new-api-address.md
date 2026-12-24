---
sidebar_position: 9
title: "迁移到新的 API 地址"
description: "Native Update 服务器现在位于 api.nativeupdate.com，旧地址仍会响应。这里说明应用、脚本和 AI 应用中需要修改什么，以及何时修改。"
keywords: [native-update API 地址, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# 迁移到新的 API 地址

2026 年 12 月 24 日，我们的服务器迁移到了 `https://api.nativeupdate.com`。之前的地址 `https://nativeupdatebe.aoneahsan.com` 仍会响应所有请求，所以您去年发布的应用今天照样能收到更新。

我们希望将来能关闭旧地址。只有在整整一个月没有任何人调用它之后才会关闭。如果您还有内容在使用它，控制台会告诉您。

## 哪些需要改，哪些不用改

| 设置位置 | 旧 | 新 |
|---|---|---|
| 应用中的 `serverUrl` | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`（如果您使用了它） | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` 或 `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| 管理 API | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| AI 应用（MCP） | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

应用 ID、API 密钥、访问令牌和签名密钥都保持不变。Webhook 也不变：是我们调用您，签名方式也相同。

## 您的应用

修改 `serverUrl`。如果设置了 `allowedHosts`，请在同一个版本中一起修改，因为更新包会从应用所调用的地址下载。

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

可以随下一个商店版本发布，也可以通过实时更新发送。使用实时更新时，请让它在下次启动时生效，不要在使用过程中生效：`initialize()` 运行之后，配置就会锁定。

没有更新的用户会继续使用旧地址，对他们来说一切照常。

## 脚本和 CLI

如果您从未设置过服务器，更新 `native-update` 即可：CLI 的默认值就是新地址。如果设置过，请修改 `NATIVE_UPDATE_SERVER` 或 `--server`。只要还指向旧地址，CLI 就会在 stderr 输出一行提示，因此您解析的输出不会改变。

## AI 应用

在 Claude、ChatGPT 或 Cursor 中移除 Native Update，然后用新地址重新添加。各应用的步骤见[连接 AI 应用](../developers/assistants.md)。

## 如何确认已经生效？

旧地址的每个响应都带有 `Deprecation` 标头，以及指向新地址同一路径的 `Link`。新地址两者都不会发送。
