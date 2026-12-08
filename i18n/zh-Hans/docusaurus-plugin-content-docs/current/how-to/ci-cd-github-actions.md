---
sidebar_position: 3
title: 在 CI 中准备 OTA 更新包
description: 在 CI 中构建、签名和验证 OTA 更新包，再通过获授权的发布步骤上线。
keywords: [native-update CI, GitHub Actions OTA, Capacitor 更新包签名]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 在 CI 中准备 OTA 更新包

CI 作业可以构建、签署和验证 Web 更新包，而无需在每次提交时发布。发布步骤应明确独立：构建成功不代表更新包能在设备上运行；生产 OTA 发布前应先在测试渠道验证。

本指南使用 GitHub Actions 的术语；其他 CI 运行器也可采用相同步骤。不要把签名私钥、管理令牌或应用 API 密钥放入仓库或构建日志。

## 凭据及其用途

| 凭据 | 使用方 | 用途 |
|---|---|---|
| 签名私钥 | 可信签名作业 | 为更新包 ZIP 签名，绝不随应用发布。 |
| 签名公钥 | 应用构建及验证作业 | 验证 ZIP，并在应用初始化时传入。 |
| `NATIVE_UPDATE_TOKEN` | 发布作业 | 授权 `native-update deploy` 的管理访问。 |
| 应用 API 密钥 | 已安装的应用 | 授权 `/v1/updates/check`，不能用于管理部署。 |

把签名私钥和管理令牌保存在 CI 密钥存储中，并将访问权限限定于发布作业。`bundle verify` 使用的公钥必须与目标应用版本中内置的公钥相同。轮换签名密钥需要发布新的应用二进制文件；参见[轮换签名密钥](./rotate-signing-keys.md)。

## 构建和验证

本地和 CI 使用相同的 CLI 命令。您的 Web 构建目录可能是 `dist/`、`build/` 或 `www/`，请替换为实际目录。

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

将已签名 ZIP 作为受限构建产物保存。验证步骤能发现密钥不匹配或归档发生变化，但不能测试应用运行时行为。

## 发布到测试渠道

签名产物通过本地验证后，持有 `NATIVE_UPDATE_TOKEN` 的发布作业可以上传：

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

安装信任该签名公钥的测试版应用。在设备上明确执行 `checkForUpdate()`、`downloadUpdate()` 和 `applyUpdate()`，待新包呈现后调用 `notifyAppReady()`。确认已安装版本和服务器安装记录。CI 作业成功或 `sync()` 检测成功，都不足以证明安装完成。

## 发布到生产环境

使用明确的发布审批和单独限定作用范围的生产管理令牌。只能构建或推广经过测试渠道设备验证的同一个更新包。为生产环境调用 `deploy` 前，确认目标应用 ID、渠道、版本、最低原生版本、签名密钥和灰度范围。若发现问题包，请通过托管后端控制功能停止继续分发；已安装的设备仍需本地回滚或修复版本。

不要将应用 API 密钥作为管理凭据，也不要把 ZIP POST 到旧示例端点 `/api/v1/bundles/upload`。当前 CLI 的 `deploy` 命令使用管理 API 和 `NATIVE_UPDATE_TOKEN`。

## 相关内容

- [CLI deploy](/reference/cli/deploy)
- [在开发环境测试更新包](./test-bundles-locally.md)
- [回滚有问题的更新包](./roll-back-bundle.md)

## 维护者

本指南由 [Native Update 团队](/about)维护。
