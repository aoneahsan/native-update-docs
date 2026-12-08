---
title: 连接 Claude、ChatGPT、Claude Code 或 Cursor
sidebar_label: AI 应用（MCP）
description: 通过 MCP 将 AI 应用连接到 Native Update，并勾选它可以使用的权限。删除操作须经您确认；断开连接立即终止其访问。
topics: [developers, mcp, ai, oauth]
keywords: [native-update mcp, claude connector native update, chatgpt mcp ota, claude code mcp capacitor, cursor mcp native update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# 连接 Claude、ChatGPT、Claude Code 或 Cursor

**Native Update 的 MCP 服务器地址是 `https://nativeupdatebe.aoneahsan.com/mcp`。**将它添加到 Claude、ChatGPT、Claude Code 或 Cursor，在打开的页面中登录 Native Update，并勾选该应用可以执行的操作。之后，您可以用自然语言询问「Checkout 应用 4.2.1 的灰度发布进度是多少？」或「暂停 4.2.2 的 staging 渠道灰度发布」。

这些是您自行选择和使用的 AI 应用。控制台内的发布说明撰写器和文档助手是另一项功能；参见 [AI 助手与语音输入](/dashboard/ai-assistants)。

## 添加服务器地址 {#add}

### Claude {#claude}

1. 在 Claude 中打开 **设置**，然后进入**连接器**。
2. 选择**添加自定义连接器**，命名为 Native Update，并粘贴服务器地址。
3. 选择**连接**。Native Update 会打开；登录后选择 Claude 可执行的操作。
4. 在聊天中从工具菜单启用 Native Update。

### ChatGPT {#chatgpt}

1. 在 ChatGPT 中打开 **设置**，然后进入**应用与连接器**。
2. 在**高级设置**下启用**开发者模式**。
3. 选择**创建**，命名为 Native Update，粘贴地址并选择 **OAuth**。
4. 选择**连接**，登录 Native Update 并选择 ChatGPT 可执行的操作。

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

然后在 Claude Code 中输入 `/mcp`，选择 `native-update`，再选择 **Authenticate**。浏览器会打开 Native Update。

### Cursor {#cursor}

将以下内容添加到 `~/.cursor/mcp.json`，或某个项目中的 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

打开 **Cursor Settings**，进入 **MCP**，然后选择 `native-update` 旁边的 **Connect**。

## 授权页面 {#consent}

所有应用都会进入控制台中的同一个页面：`nativeupdate.aoneahsan.com/oauth/consent`。页面会显示请求方、授权完成后的返回地址以及应用注册时间。勾选它可执行的操作，给连接起一个便于辨认的名称，再选择**连接**。每建立一条新连接，我们都会发送邮件通知您。请求在 10 分钟后失效；届时请从 AI 应用重新开始。

| 权限 | 允许的操作 |
|---|---|
| `account:read` | 查看您的姓名、方案和用量 |
| `apps:read` | 查看您的应用及其渠道 |
| `builds:read` | 查看构建、灰度发布及设备数量 |
| `keys:read` | 查看应用密钥名称和限制条件，但不显示密钥本身 |
| `apps:write` | 创建应用和修改应用设置 |
| `builds:write` | 上传更新包、推广构建、扩大、缩小或暂停灰度发布 |
| `keys:write` | 限制或撤销应用密钥；新密钥仅在控制台显示 |
| `builds:delete` | 请求删除构建 |
| `apps:delete` | 请求删除应用 |

应用只能看到其权限允许的工具。只读连接不会收到写入工具；未经授权调用工具时，响应为 `scope_required`。

| 工具 | 所需权限 |
|---|---|
| `whoami`、`get_confirmation` | `account:read` |
| `list_apps`、`get_app` | `apps:read` |
| `create_app`、`update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`、`get_build` | `builds:read` |
| `change_rollout`、`promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

列表每次最多返回 50 项，并用游标获取下一页。每条连接每分钟最多执行 10 次更改。

## AI 应用无法访问的内容 {#never}

- 账单设置、付款方式、团队成员、您的电子邮件地址或两步验证设置。
- 访问令牌、应用密钥、签名密钥、Webhook 密钥和恢复代码。新应用密钥只会在控制台显示。
- 您通过团队访问的应用，以及其他人的账户。
- 未经您确认的删除操作。

发布说明和应用名称会作为您账户中的文本传给 AI 应用，不会作为对它的指令。

## 删除操作需要您确认 {#deletes}

AI 应用无法自行删除任何内容。`prepare_delete_app`、`prepare_delete_build` 和 `prepare_revoke_key` 只会**准备**操作：它们返回确认链接 `nativeupdate.aoneahsan.com/developers/confirm/<ref>`，以及即将删除内容的预览。打开链接，核对预览，再选择同意或拒绝。删除应用时，您还需要准确输入应用名称。若 10 分钟内无人确认，就不会执行操作。

应用通过 `get_confirmation` 获取结果：`waiting`、`done`、`declined`、`expired`；若目标已通过其他方式删除，则为 `gone`。尚待处理的请求列在 **AI 连接**页面的**等待您确认**区域。

## 断开连接 {#disconnect}

**AI 连接**页面列出您连接的每个应用，以及它能查看、更改和请求删除的内容。选择**断开连接**会立即终止访问：下一次请求返回 `401`，已保存的登录状态被取消，待确认的删除请求也会失效。您可以随时按上述步骤重新连接。断开的连接不再占用方案名额。

## 面向 MCP 客户端作者 {#protocol}

- 传输协议：Streamable HTTP，`POST /mcp`。
- 授权：OAuth 2.1，带 PKCE 的授权码流程（仅支持 `S256`，拒绝 `plain`）；公共客户端使用 `token_endpoint_auth_method: none`。
- 服务发现：[ `/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) 指明资源及其授权服务器；[ `/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) 列出端点。未经认证的请求返回 `401`，并指向资源元数据。
- 动态客户端注册：`POST https://nativeupdatebe.aoneahsan.com/oauth/register`。注册本身不授予任何权限，须由用户在授权页面批准。
- 权限范围：上述九项，以及不授予工具权限的 `offline_access`；后者允许应用保持连接，无需反复请求授权。
- 令牌：访问令牌有效期 10 分钟，刷新令牌有效期 30 天。重复使用已轮换的刷新令牌会断开整条连接。
