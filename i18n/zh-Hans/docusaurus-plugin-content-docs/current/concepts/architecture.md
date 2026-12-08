---
sidebar_position: 4
title: 架构
description: 用图解说明 native-update 的 CLI、后端、SDK 运行时、平台原生模块和存储层，以及构建、部署和运行时的数据流。
keywords: [native-update 架构, ota 系统架构, capacitor 实时更新图, native-update 数据流, ota 信任边界]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# 架构

`native-update` 的组件并不多：CLI、SDK、后端和对象存储。但数据会跨越多个信任边界，谁在何时与谁通信也决定了如何排查故障。本页通过四幅图介绍构建、部署、运行时流程及贯穿其中的信任边界。

图表使用 [Mermaid](https://mermaid.js.org/)；本站通过 `@docusaurus/theme-mermaid` 在页面中呈现。

## 组成部分

系统有五个组件，各司其职，边界划分是有意的。

**CLI** 在开发机器和 CI 中运行。它可以在本地打包、签名和验证，再使用管理访问令牌通过后端部署。它不在设备上运行。

**后端**可以是托管 Native Update 服务，或实现同一契约的自有服务器。它管理发布元数据（哪个渠道使用哪个更新包）、认证（设备 API 密钥和控制台登录会话）及分析写入。

**对象存储**保存原始 ZIP。托管服务使用 FilesHub；自有服务器可以使用 S3、R2 等对象存储，或本地磁盘。正常设备下载走短期有效的签名后端路由。托管 FilesHub 对象是公开的，因此一旦直达对象 URL 被披露，就可以绕过该路由读取。

**设备 SDK** 是运行在 Capacitor 应用中的 JavaScript 和原生代码。它调用后端、下载、验证、暂存并应用更新包。TypeScript 层位于 WebView 中的 `src/web.ts`；Android Kotlin 层位于 `android/src/main/java/com/aoneahsan/nativeupdate/*.kt`；iOS Swift 层位于 `ios/Plugin/*.swift`。

**控制台** 是 `website/` 中的 Web 前端，供操作人员上传更新包、管理灰度和查看分析数据。它通过带 Sanctum 认证的 `/api/dashboard/*` 访问同一后端；设备使用带应用 API 密钥的 `/api/v1/*`。

## 构建流程 — 更新包到达设备之前

```mermaid
flowchart LR
    DEV[开发者代码]
    CI[CI 运行器]
    PKG[CLI：bundle create]
    SIGN[CLI：bundle sign]
    VERIFY[CLI：bundle verify]
    SECRETS[(CI 密钥：<br/>私钥)]
    OUT[签名更新包<br/>+ .sig 附属文件<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|验证有效，退出码 0| OUT
```

CI 根据开发者源码构建静态 Web 包（`yarn build`），再执行三项 CLI 操作。`bundle create` 生成 ZIP、元数据和 SHA-256 校验和。`bundle sign` 从 CI 密钥管理器读取私钥并生成 `.sig`；私钥不会进入仓库。`bundle verify` 是额外的发布检查：若仓库中的公钥与密钥存储中的私钥不匹配，它会在发布有问题的包之前使 CI 失败。

此流程产生三个供部署使用的文件：签名 ZIP、`.sig` 附属文件和元数据 JSON。

## 部署流程 — 获授权的发布如何上线更新包

```mermaid
sequenceDiagram
    autonumber
    participant CI as 发布 CLI
    participant BE as 后端 API
    participant DB as 数据库<br/>（builds 表）
    participant OS as 对象存储<br/>（FilesHub/S3/Drive）
    participant DASH as 控制台

    CI->>BE: 管理 API 上传<br/>{签名包、元数据、nu_pat 令牌}
    BE->>BE: 计算哈希并验证元数据
    BE->>OS: 流式写入更新包，<br/>visibility=public
    OS-->>BE: 存储 URL 与 ID
    BE->>DB: INSERT 构建记录<br/>（版本、渠道、存储路径、<br/>校验和、签名、启用状态）
    DB-->>BE: build_id
    BE-->>CI: 已接收上传作业；CLI 等待结果
    Note over DASH: 操作人员打开控制台
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: 构建记录
    BE-->>DASH: 显示构建列表
```

管理上传会计算产物哈希、验证元数据、保存字节并创建构建记录。CLI 使用管理访问令牌，设备的应用 API 密钥不能发布构建。调用方提供签名时，托管后端会记录它，但不会用调用方公钥验证；已安装应用会在启用更新包前验证签名。

这里有两个关键设计。其一，更新产物目前存放为公开 FilesHub 对象。正常设备下载经过短期有效的签名后端路由，路由会认证并记录下载；若 FilesHub 对象直达 URL 泄露，就能绕过该路由。更新包签名保护完整性，不限制谁能读取这些字节。其二，已安装应用在启用前验证签名。调用方未提供签名时，后端可以使用自身配置的密钥签署；但它没有应用编译时使用的公钥，因此无法用该公钥验证调用方签名。

## 运行流程 — 设备启动时发生什么

从启动到用户看到新包，SDK 会执行一系列操作：

```mermaid
sequenceDiagram
    autonumber
    participant APP as 您的应用代码
    participant SDK as native-update SDK
    participant BE as 后端 API
    participant OS as 对象存储
    participant FS as 本地文件系统

    Note over APP,FS: 已安装二进制文件首次启动
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: 读取之前暂存的更新包？
    FS-->>SDK: 无（首次运行）
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: 更新元数据
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET <signed downloadUrl>
    BE->>OS: 读取已存储的更新包
    OS-->>BE: 更新包 ZIP 字节
    BE-->>SDK: 流式传输 ZIP
    SDK->>SDK: 检查 SHA-256（不匹配则拒绝）
    SDK->>SDK: 按要求用应用可信公钥<br/>验证 RSA-SHA256
    SDK->>FS: 验证并保存为 READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: 已验证的更新包
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: 标记为下次冷启动启用
    Note over APP,FS: 应用进程结束；用户再次启动
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: 读取待启用更新包路径
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: 从 /bundles/1.4.0/<br/>加载暂存的 WebView 根目录
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: 将 1.4.0 从 pending 改为 verified
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

这个例子有意把更新包暂存到下次冷启动。首次启动时检测、下载并验证；第二次启动时启用。`notifyAppReady()` 确认新包成功呈现，连续两次冷启动未确认会触发回滚。如需立即应用，可在下载后调用 `applyUpdate(bundle.bundleId)`，当前会话中的应用会重新加载。

## 信任边界

了解不同参与方之间的边界，有助于判断谁能攻破哪些环节。

```mermaid
flowchart TB
    subgraph TRUSTED[您的控制范围]
        DEV[开发者机器]
        CI[CI 运行器<br/>与密钥管理器]
        BE[后端服务器]
        DB[数据库]
    end

    subgraph SEMI[由您运营，但暴露给攻击者]
        OS[对象存储]
    end

    subgraph DEVICE[最终用户设备]
        APP[应用 WebView]
        NATIVE[Capacitor 原生层]
    end

    subgraph HOSTILE[不可信环境]
        NET[网络<br/>ISP、Wi-Fi、强制门户]
    end

    DEV -->|提交代码| CI
    CI -->|签名包与 .sig| BE
    BE -->|写入元数据| DB
    BE -->|保存字节| OS
    BE -->|API 契约| NET
    OS -->|通过签名 URL 传输包| NET
    NET -->|HTTPS 保护的载荷| APP
    APP -->|桥接调用| NATIVE
```

「您的控制范围」与「对外暴露」之间的边界是存储层。公开 FilesHub 对象的 URL 一旦披露，就可直接读取。短期签名后端路由保护正常下载路径；更新包签名使设备能拒绝被修改的字节。这两项控制都不会让已泄露的公开对象 URL 变为私有。

网络与设备之间的边界是 HTTPS，以及可选的证书固定。没有固定时，持有您域名有效 TLS 证书的网络运营者可能执行中间人攻击。启用固定后（见 [SDK 参考 → 安全 → 证书固定](/reference/sdk/security/certificate-pinning)），即使证书由其他受信任 CA 签发，只要不匹配固定哈希，SDK 就拒绝连接。

设备内部 WebView 与 Capacitor 原生层之间以 Capacitor 桥接为界。原生层调用操作系统的存储和网络 API。Android 使用 WorkManager 定时检测可用性，iOS 注册 Background App Refresh。JavaScript 通过插件方法与原生代码通信，因此桥接方法属于应用可信代码的一部分。

## 各组件如何配合版本升级

有两部分独立演进：

**原生 SDK 版本**是最后一次安装的商店二进制文件中编译的插件代码。修改 Kotlin 或 Swift 需要发布新二进制文件。新版 npm 软件包的 JavaScript 可以进入后续 Web 更新包，但必须兼容设备上已安装的原生代码。原生 SDK 修复因此只能通过新二进制版本触及设备。

**后端版本**在自有服务器重新部署时，或托管服务发布新版本时变化。网络契约必须兼顾所有仍在使用的 SDK 版本：后端只能增加字段，不能移除旧版本需要的字段。旧 SDK 不认识的新字段通常无害；旧 SDK 需要却缺失的字段会导致故障。

原则是后端必须支持用户设备上仍活跃的最旧 SDK 版本。多数应用需照顾过去 6–12 个月发布的商店版本；企业应用的升级周期可能长达数年。修改网络契约时请据此规划，详见 [API 契约](/backend/api-contract)。

## 继续阅读

- [OTA 更新如何工作](./how-ota-updates-work.md)：这些图对应的生命周期说明。
- [安全模型](./security-model.md)：此架构防范的威胁。
- [后端 → API 契约](/backend/api-contract)：SDK 与后端之间的准确网络格式。

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
