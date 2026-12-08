---
sidebar_position: 1
title: AI 助手与 Speak
description: 控制台内的两个助手：发布说明助手根据您输入或说出的改动起草说明；文档助手根据本站文档回答设置问题并指出来源页面。
keywords: [native-update ai, release notes writer, docs assistant, speak, ota release notes]
last_update:
  date: 2026-10-27
  author: Native Update team
---

# AI 助手与 Speak

控制台侧边栏的**助手**下有两个助手，都可接收文字或语音。如果您想在 Claude、ChatGPT、Claude Code 或 Cursor 中操作 Native Update，请参阅 [AI 应用（MCP）](/developers/assistants)。

## 发布说明助手 {#release-notes-writer}

打开**控制台 → 助手 → 发布说明**。

1. 选择应用和发布版本。助手需要已上传的更新包；如果还没有，页面会指向**上传更新包**。
2. 说明改动内容。您可以输入最多 4,000 个字符，或按 **Speak** 口述。
3. 按**起草发布说明**。草稿包含标题、一行摘要和变更记录；每项标记为*新增*、*变更*、*修复*或*安全*。
4. 修改后保存。草稿成为该发布版本的说明。

助手只会列出您提供的改动，不会编造功能。

## 文档助手 {#docs-assistant}

打开**控制台 → 助手 → 文档助手**，输入或说出设置问题。回答依据本站文档，并注明所用页面。如果文档没有覆盖该问题，助手会说明这一点，不会猜测。

## Speak

Speak 会通过两条路径将语音转成文字：浏览器进行一次识别；服务器再将录音交给语音转文字服务识别一次，且不保留录音。两份文字一同交给助手，便于纠正某条路径误听的词。

## 用量与等级

每次助手回答计入您方案的每月 AI 用量。控制台显示剩余额度和重置日期（每月 1 日）。

| 方案 | 每月回答次数 | 等级 |
|---|---:|---|
| Free | 30 | Spark：快速、节省用量 |
| Pro | 300 | Pulse：推理更细致 |
| Team | 1,000 | Surge：处理更复杂的问题 |

这些是当前数值，由 Native Update 团队按方案设置，可能调整。以您控制台显示的数值为准。

草稿和回答都以排队任务执行；运行期间可在[任务页面](./jobs.md)查看。
