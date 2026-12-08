---
sidebar_position: 2
title: 轮换更新包签名密钥
description: 围绕每个已安装应用二进制文件所信任的唯一公钥，规划签名密钥轮换。
keywords: [native-update 密钥轮换, OTA 签名密钥, Capacitor RSA 密钥轮换]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# 轮换更新包签名密钥

每个已安装的应用二进制文件只信任传给 `NativeUpdate.initialize()` 的一个 RSA 公钥，即 `publicKey`。SDK 不接受公钥数组，也不会从更新服务器获取新的信任密钥。每个更新包只有一个签名。**更换签名密钥需要发布新的应用二进制文件。**

## 计划内轮换

1. 在仓库外生成新密钥对：

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. 对仍运行旧二进制文件的设备，继续提供用旧私钥签名的更新包。准备配置了新公钥的二进制文件，并通过应用商店发布。
3. 新二进制文件可用后，用新私钥为其目标设备签名更新包。通过不同的应用、渠道或版本设备群组区分新旧设备，确保每组只收到自己能验证的更新包。发布前，用两个版本的测试设备确认后端的选择规则。
4. 只要旧二进制文件仍在接收 OTA 更新，就要妥善保管旧签名密钥。等旧设备群组不再接收 OTA 更新后再停用它。旧二进制文件无法验证新密钥签名的更新包，必须先升级二进制文件。

不要把新密钥签名的更新包发布到旧二进制文件仍在使用的渠道。SDK 会因签名错误拒绝安装。`min_native_version` 可用于区分符合条件的二进制文件，但仍须在测试环境验证服务器实际的设备群组和渠道选择结果。

## 私钥泄露

立即在后端暂停受影响应用和渠道的 OTA 分发。单纯生成新密钥无法撤销已安装设备的信任：它们仍持有旧公钥。保护更新包存储和上传凭据，准备内置新公钥的二进制文件，并在确认新二进制文件及服务器选择规则后才恢复 OTA。旧二进制文件需要先升级，才能重新获得 OTA 服务。

不要声称控制台的撤销按钮能改变设备的信任关系；它无法更改已经随二进制文件发布的公钥。使用托管后端的控制功能停止分发受影响的更新包，然后检查更新检测端点和真实设备。记录每个二进制版本信任的密钥。

## 验证新旧设备群组

分别用各二进制文件对应的私钥签署测试包，并在本地验证：

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

再用测试渠道和安装了对应二进制文件的设备执行检测、下载和应用。确认旧二进制文件绝不会收到新密钥签名的更新包。参见[在开发环境测试更新包](./test-bundles-locally.md)和[安全概览](/reference/sdk/security/overview)。

## 维护者

本指南由 [Native Update 团队](/about)维护。
