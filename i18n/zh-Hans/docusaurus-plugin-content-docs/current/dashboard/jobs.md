---
sidebar_position: 2
title: 任务页面
description: 更新包处理、发布说明草稿和文档助手回答都作为任务执行；任务页面显示状态、尝试次数和错误。
keywords: [native-update jobs, bundle processing status, queued upload, ota upload failed]
last_update:
  date: 2026-10-27
  author: Native Update team
---

# 任务页面

打开**控制台 → 任务**。耗时操作在后台任务中执行，页面无需一直等待请求完成。这里会显示三类任务：

- **更新包处理：** 对上传的更新包计算校验和、处理签名与差分补丁。
- **发布说明草稿：** [发布说明助手](./ai-assistants.md#release-notes-writer)生成的一次草稿。
- **文档助手回答：** [文档助手](./ai-assistants.md#docs-assistant)处理的一个问题。

每一行显示状态（排队、运行中、成功或失败）、尝试次数，以及关联发布的链接。页面顶部可按状态筛选。

失败的任务会在该行说明原因。处理失败的更新包不会上线；设备只会收到处理成功的发布版本。

CI 也能通过公共 API 读取这些任务，参见[异步任务](../public-api/async-jobs.md)。
