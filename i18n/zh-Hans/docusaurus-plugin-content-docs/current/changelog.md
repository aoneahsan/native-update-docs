---
title: 更新日志
description: native-update 插件的完整发布历史。
sidebar_position: 10
mdx:
  format: md
---

本文件记录项目的重要变更，格式参考 [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)，版本遵循[语义化版本规范](https://semver.org/spec/v2.0.0.html)。

标为“开发草稿”的条目从未发布到 npm。已发布版本的日期以 npm 注册表为准；1.0.6、1.0.7 和 1.4.0 的日期已修正。

## [未发布]

- 桌面应用和浏览器扩展现在有自己的包：[`native-update-client`](https://www.npmjs.com/package/native-update-client)（首个版本 1.0.0，2026-12-31）。`native-update/update-floor` 保持不变。

## [5.3.0] - 2026-12-31

### 新增

- **最低版本状态新增 `opensLeft`**：应用在被阻止之前还能打开几次，可以直接显示。在从不阻止的观察模式下，以及对于扩展，它是 `null`。`startsLeft` 没有变化；它的最后一次启动就是被阻止的那一次，所以直接显示它的应用会多承诺一次。
- **`extensionUpdateNow` 和 `tauriUpdateNow` 可以接收您自己的商店页或下载页**，作为第三个参数。服务器没有商店链接时会打开它。
- **`native-update floor check-policy [folder]`** 检查构建后应用里的 Content-Security-Policy 标签是否允许最低版本检查访问服务器。

### 修复

- 服务器没有商店链接时，扩展的 Update Now 没有任何反应，阻止模式下用户可能无路可走。请把您的商店页作为第三个参数传入。

## [5.2.5] - 2026-12-25

### 变更

- **Native Update 有了自己的域名**。控制台在 `nativeupdate.com`，文档在 `docs.nativeupdate.com`，API 在 `https://api.nativeupdate.com/api`。CLI 默认使用新的 API 地址。
- 用户手里的应用不需要任何改动：旧的 API 地址 `nativeupdatebe.aoneahsan.com` 仍会响应所有调用。请在下一个版本中把 `serverUrl` 改为新地址。
- 让 CLI 使用旧地址时，它会在 stderr 输出一行，写明新地址；stdout 的输出不变。

## [5.2.4] - 2026-12-22

### 变更

- 仅为内部改动：最大的源文件拆分成了较小的文件。公开 API、事件、错误码和原生行为均保持不变。
- Android：AndroidX Core 1.20.0、WorkManager 2.12.0、OkHttp 5.5.1 和 Gson 2.15.0。你的应用无需为此升级 SDK 或 Gradle 版本。

## [5.2.3] - 2026-12-22

### 新增

- **可以直接运行的示例项目。** 一个 Capacitor 应用，以及为它提供更新的 Express 服务器，已在 [native-update-examples](https://github.com/aoneahsan/native-update-examples) 公开。npm 上的仓库链接现在会打开这里。
- README 的许可部分写明了免费方案包含的内容：全部功能、30 个应用和 5,000 名月活跃用户。

### 变更

- 改用 Rollup 5 构建。包的入口和 API 与 5.2.2 相同。

## [5.2.2] - 2026-12-22

### 修复

- **Web：首次访问时 `checkForUpdate()` 不再抛出错误。** 尚未安装任何内容的浏览器会得到结果，而不是错误。
- **插件拒绝的下载 URL 会如实报告为被拒绝，** 并带有自己的错误码，而不是报告为网络故障。
- **Swift Package Manager 可以重新安装插件。** 5.2.0 和 5.2.1 中的 `Package.swift` 指向了我们的示例应用文件夹，现在已重新指向插件。

### 新增

- **`native-update deploy --platform android|ios|all`。** 一个 Native Update 应用现在可以为每个平台保存单独的更新包，这正是 React Native 的 Hermes 包所需要的。默认值仍为 `all`。

### 安全

- 插件背后的服务在 2026-12-20 进行了一轮修复：经隧道传输的 IPv6 Webhook 地址会被拒绝，删除账户和下载密钥库需要近期登录过，其他账户也无法再得知存在哪些应用 ID。您的应用无需任何改动。

## [5.2.1] - 2026-12-19

### 修复

- **iOS：系统重新启动应用后，后台检查仍可运行。** 设置、服务器 URL 和密钥保存在设备上，检查不再需要先运行 Web 代码。请在 AppDelegate 中添加 `NativeUpdateBackgroundTask.register()`。
- **iOS 和 Android：已回滚的版本不会再提供给该设备。** 修正后的构建照常提供。
- **iOS：后台模式是 `fetch`。** 较早的指南写了一个 Apple 并不存在的模式。请检查您的 `Info.plist`。

## [5.2.0] - 2026-12-18

### 新增

- **iOS 实时更新已重建并通过验证**，测试环境为 iPhone 17 模拟器（iOS 26），遵循与 Android 相同的规则。已签名的更新包可以应用并在冷启动后继续生效；活动更新包在首个页面加载之前就已提供，因此不会闪现内置文件。两次未确认的冷启动会触发回滚，完整性校验失败会立即回滚，新的 App Store 构建会停用较旧的更新包，`notifyAppReady()` 会清理活动更新包及其回滚目标以外的所有内容。更新包移至 Application Support，并排除在备份之外；5.1.0 及更早版本的更新包会在首次启动时迁移。
- **Swift Package Manager。** 软件包附带 `Package.swift`，`npx cap add ios` 在 Capacitor 9 上会使用它。CocoaPods（`NativeUpdate.podspec`）仍然可用。
- **隐私清单。** iOS 插件按 App Store Connect 的要求声明其对 UserDefaults 和文件时间戳的使用（`PrivacyInfo.xcprivacy`）。
- **原生 iOS SDK。** `NativeUpdateSDK` 1.4.0 是一个 Swift 软件包，从独立的公开仓库（[aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)）发布，为原生 Swift 应用带来已签名的资源更新、增量补丁和最低版本（`sdk/ios/README.md`）。React Native（`native-update-react-native` 1.4.0）现在基于同一个 Swift 核心支持 iOS。

### 变更

- 在 iOS 上，应用更新后以相同设置调用 `configure()` 会成功返回，而不再拒绝，与 Android 一致，因此新更新包的启动代码可以运行。不同的配置在 `reset()` 之前仍会被拒绝。
- iOS 的 `requestReview()` 使用 `AppStore.requestReview(in:)`，并返回 `shown`/`displayed` 和 `allowed`/`canRequest`，键名与 Android 相同。
- 当应用未在设备所在地区的商店上架时，iOS 的 `getAppUpdateInfo()` 返回 `updateAvailable: false`，而不是失败。`openAppStore()` 只接受数字形式的 App Store ID，并直接打开 `apps.apple.com`。
- 只有当应用的 `Info.plist` 允许该任务 ID 时，iOS 才注册后台检查，因此缺少该条目不再导致应用在启动时崩溃。

### 修复

- iOS 错误现在以正确的 `code` 和 `message` 传到 JavaScript。此前，App Store 更新调用中两者是颠倒的。
- 无法连接服务器时，iOS 的 `getLatest()` 会以 `NETWORK_ERROR` 拒绝，与 Android 一致（ISSUE-14）。

## [5.1.0] - 2026-12-14

### 新增

- 最低版本（更新流程的第 3 层）：应用的每个平台仍接受的最低版本，在服务器上按应用和平台（Android、iOS、桌面端、扩展）设置。`checkUpdateFloor({ trigger })` 在每次冷启动的首次绘制之后以及恢复到前台时读取它，仅在联网时读取，从不使用定时器。低于最低版本时，插件会运行 Play 的即时应用内更新（Android），并通过常规的验证路径检查和应用 OTA 更新，首次运行时最多等待 10 分钟，然后报告 `notice` 以及剩余的启动次数。当更新变为必需时，`observe` 模式保留提示，`block` 模式报告 `block`，应用以全屏界面显示它，界面上只有一个“立即更新”操作。Web 应用始终得到 `allow`。
- `getUpdateFloorStatus()`、`dismissUpdateFloorNotice()`、`updateFloorNow()`、`resetUpdateFloor()` 以及 `updateFloorChanged` 事件。`updateFloorNow()` 打开应用的商店页面（链接属于 Play 或 App Store 时，打开对应的商店应用）。
- 当更新变为必需时，设备会发送一份未达标报告：最近 50 次自更新尝试及其结果代码和耗时、插件、操作系统和设备型号、网络类型、已安装版本和最低版本，以及一个随机安装 ID。更新之后，它会发送一次恢复信号。两者都不包含个人数据。
- `native-update/update-floor`：不依赖 Capacitor 的同一客户端，用于 Tauri 窗口或浏览器扩展，附带 `extensionUpdateNow`、`extensionUpdateStep`、`tauriUpdateNow` 和 `tauriUpdateStep`（扩展按天数计算，默认 7 天，而不是按启动次数）。纯函数 `decideFloor()` 也已导出，供其他运行环境使用。
- `native-update floor get <app>` 和 `native-update floor set <app> --platform <platform>` 通过管理 API 读取和更改应用的最低版本。未提供的设置保持原值；新的最低版本会得到建议的版本代码。
- 最低版本功能需要提供 `/v1/update-floor` 的后端版本。面对较旧的服务器，每次检查都返回 `allow`，因此在设置最低版本之前，应用不会有任何变化。

### 弃用

- native-update 4.x（Capacitor 8）仅在 2027 年 2 月 14 日之前获得安全修复。此后不再发布任何版本；请使用 native-update 5 和 Capacitor 9。

## [5.0.4] - 2026-12-08

### 变更

- `native-update jobs status --wait` 和 `deploy --wait` 改为监听作业，不再按定时器反复询问。托管服务返回的作业信息带有 `live` 字段（Supabase Realtime，账户自己的主题）；CLI 通过 Node 内置的 WebSocket 加入该主题，在加入时和每次收到信号时重新读取作业，并像以前一样在十分钟上限处停止。如果服务器不返回这个字段，或本机连不上该套接字，CLI 会改为间隔读取：间隔从 2 秒开始，每次翻倍，最长 30 秒。
- README 和 AI 集成指南中指向文档的链接都以斜杠结尾，与文档站实际提供的地址一致，因此不会再经过重定向。
- `native-update monitor` 只读取一次自托管后端的 `/api/stats` 就退出，不再每五秒重新读取。如果服务器没有这个路由，会显示一条提示，引导您改用控制台。
- `example-apps/node-express` 中的参考服务器默认监听 `127.0.0.1`，除非 `HOST` 另有设置（以前它监听所有网络接口，日志却写着回环地址）。它以恒定时间比较密钥：缺少密钥时返回 401 `MISSING_API_KEY`，密钥不符时返回 401 `API_KEY_INVALID`，缺少 `X-Device-ID` 时返回 400 `MISSING_DEVICE_ID`。它返回的更新信息带有 `payloadType: web_bundle`。被拒绝的上传或格式错误的请求体会得到各自的状态码和说明，而不是笼统的 `Invalid upload`；磁盘上缺失的更新包文件返回 404。

### 修复

- `native-update backend create express` 生成的服务器现在能够启动，并能响应插件的更新检测。在 5.0.3 及更早的版本中，生成的 `server.js` 会导入该命令从未写出的文件，所以 `node server.js` 会因 `ERR_MODULE_NOT_FOUND` 而停止，它的路由返回的也是编造的数据。现在该命令会写出 `example-apps/node-express` 中的参考服务器，连同它的 `package.json`、`.env.example`、`.gitignore` 和 README；两份副本不一致时，`yarn test` 会失败（ISSUE-33）。

### 移除

- `backend create firebase` 和 `backend create vercel`：这两个模板都无法响应插件的更新检测。现在两者都会以退出码 1 停止，并引导您使用 `backend create express` 或托管服务。`--with-monitoring` 和 `--with-admin` 只打印一条提示，不做任何改动；它们原先添加的路由返回的是编造的数字。

- `dist/esm/web.js` 及其类型文件：一份没有任何代码导入的闲置 Web 实现副本。已注册的 Web 实现没有变化。

## [5.0.3] - 2026-12-03

### 修复

- Android 应用可设置 `nativeUpdateNotificationsEnabled=false`，在构建前台 OTA、应用更新和应用内评价功能时排除通知实现及其 Manifest 权限。在此模式下，后台更新调用会报告需要启用通知支持；默认构建仍保留后台通知。

## [5.0.2] - 2026-12-03

### 修复

- CLI 创建更新包、部署目录以及生成 Flutter 补丁时，改用流式 ZIP 写入器，移除了存在漏洞的 `archiver` 依赖链。压缩包保留空目录和 Unicode 文件名，并拒绝符号链接。

## [5.0.1] - 2026-12-03

### 修复

- Android 现在读取应用内打包的 Capacitor `plugins.NativeUpdate` 配置。随后调用 `initialize()` 时，同名字段以 JavaScript 传入值为准；原生配置不完整时则等待 JavaScript 调用。
- Play 灵活更新下载完成后会发出 `appUpdateReady`。只有用户确认重启、应用调用 `completeFlexibleUpdate()` 时才开始安装。该调用会检查更新是否已下载，并报告安装失败。
- 参考文档区分实际发出的错误码与为兼容保留的六个值，并按已发布源码修正许可、版本历史和示例。

## [5.0.0] - 2026-12-01

### 变更

- 要求 Capacitor 9 同级依赖，并使用其当前官方插件构建。公开 JavaScript API、已签名 OTA 格式、CLI 协议和服务器契约保持不变。
- Android 插件升级到 AGP 9.4.1、Gradle 9.8.2、编译 SDK 37 和最低 SDK 26。Kotlin 由 AGP 提供；AndroidX Core 改用 `androidx.core:core` 1.19.1；仍包含 R8 消费者规则。
- iOS 插件部署目标设为 16，并将 CocoaPods Capacitor 依赖限定为主版本 9。
- 同一插件以 `native-update-capacitor` 名称发布 5.0.0。宿主应用迁移步骤见 `docs/MIGRATION.md`。

## [4.4.7] - 2026-12-04

### 修复

- Capacitor 8 插件的对等依赖现在保持在 8.x 系列。全新 npm 安装 4.4.x CLI 时，不会再选中 Capacitor 9 插件并在命令启动前失败（ISSUE-31）。

## [4.4.6] - 2026-11-21

### 变更

- README 新增“Available on”表格，列出 Native Update 已发布的 npm、网站与控制台、文档，并链接到获取页面；AI 集成指南的链接也已同步。无代码变更；随包将 `SDK_VERSION` 更新至 4.4.6。

## [4.4.5] - 2026-11-20

### 新增

- `set()` 支持 `applyOn: 'next-start'`：更新包先暂存，下次冷启动再加载，不会在用户执行任务时打断并重新加载。当前进程调用的 `notifyAppReady()` 不会再确认尚未运行的暂存包；首次实际启动才确认，连续两次未确认仍会回滚。默认值仍为 `'now'`。已于 2026-11-20 在 Growthify Android 设备验证：首次启动暂存且不重载，第二次启动运行并确认。
- iOS 的 `next-start` 不影响当前 WebView。iOS 冷启动恢复已应用更新包仍需在 Mac 设备上验证。

## [4.4.4] - 2026-11-20

### 修复

- **`deploy --ota-tag` 和 `ota-tag` 现会读取正确的 `versionName`**（ISSUE-20）。此前 CLI 取 `android/app/build.gradle` 中任意位置的首个 `versionName "…"`，因此注释（如 ClearHire 历史记录中的 `versionName "1.12.0"`）或错误消息字符串会导致错误的 `--min-native` 和标签版本。现在只读取行首、注释外的 `versionName` 语句；若使用 `versionName appVersionName`，会继续读取 `appVersionName = "3.30.0"`；只接受纯 `x.y.z` 格式。

## [4.4.3] - 2026-11-20

### 变更

- Android 使用 `NUDELTA/1` 补丁重建更新包而非完整下载时，会记录 `NativeUpdate: Built <bundle> from a <n>-byte patch`。已在真机连接线上服务器验证：326 KB 更新包使用 33 KB 和 77 KB 补丁。没有该日志则表示使用了完整下载。
- React Capacitor 示例现在会在 `configure()` 后调用 `notifyAppReady()`；此前遗漏导致每个更新包在启动两次后回滚。

## [4.4.2] - 2026-11-20

### 变更

- **`deploy --ota-tag` 和 `ota-tag` 会自行选择标签版本**。若 `package.json` 版本不高于原生 `versionName`（来自 `android/app/build.gradle` 或 `--native-version`），标签会从原生版本的下一个补丁版本开始。例如网页版本为 1.1.11、原生版本为 1.3.0 的应用将发布 `1.3.1-nu1`，也就是下次商店版本需要携带的版本。4.4.1 会拒绝这种情况。明确传入的 `--version` 若不高于原生版本，仍会被拒绝。

### 服务器（标记 `2026.11.20.3`）

- 上传接口接受最长 50 字符的 OTA 标签（如 `1.16.1-nu2`）；此前 4.4.1 的 `--ota-tag` 上传会收到 422。渠道当前版本通过 `version_compare` 选择，因此商店版本会排在其自身 OTA 标签之后。控制台上传表单也支持标签。

## [4.4.1] - 2026-11-20

引入 OTA 版本标签：网页修复可以 `<version>-nu<N>` 格式无线发布，例如 `1.16.1-nu2`，让应用表明当前运行的是 OTA 版本，且仍需后续商店版本。

### 新增

- **CLI `deploy --ota-tag nu`** 以 `<package.json version>-nu<N>` 发布。N 统计该渠道在同一版本上已有的 OTA 构建，版本变化后从 1 重新开始。`--min-native` 现在默认使用 `android/app/build.gradle` 中的 `versionName`，避免将依赖新插件的网页代码下发给旧原生安装包。不高于该 `versionName` 的版本会被拒绝并提示提高补丁版本：运行 1.16.0 的设备不会收到 `1.16.0-nu1`，因为标签排序低于其基础版本。
- **CLI `deploy --dry-run`** 只输出版本、渠道和最低原生版本，不上传文件。
- **CLI `ota-tag`** 只输出下一个标签，供本地签名脚本在 `bundle create` 时写入相同版本。
- 导出 **`compareVersions`**，供应用按插件统一的版本顺序自行比较版本。

### 修复

- **统一版本顺序**（`src/core/version-order.ts`、Android `VersionOrder.kt`）。JavaScript 曾按文本比较预发布标签，导致 `1.16.1-nu10` 排在 `1.16.1-nu9` 之前，`checkForUpdate()` 因而认为第十个 OTA 构建不是更新。若干辅助方法按点分割 `1.16.1-nu1` 并把 `1-nu1` 误读为 0。Android 忽略标签，冷启动后待切换的 `-nu2` 可能被误判为不高于运行中的 `-nu1` 并清理。服务器 PHP 的 `version_compare` 原本排序正确，无须修改。

## [4.4.0] - 2026-11-20

为 Flutter 应用加入 Dart 代码更新。Capacitor 插件本身未变；此版本包含 Flutter SDK 1.1.0（pub.dev 上的 `native_update`）所需 CLI 和协议。

### 新增

- **CLI `bundle flutter-patch <release.apk>`** 从正式版 APK 生成 Dart 代码补丁（`lib/<abi>/libapp.so`），并在旁边写入对应引擎标识 `.runtime-keys`，即 APK 中 `libflutter.so` 的 SHA-256。
- **CLI `deploy --payload-type dart_aot`** 上传补丁。`--runtime-keys` 可覆盖引擎列表；默认读取相邻的 `.runtime-keys` 文件。

### 服务器（标记 `2026.11.20.1`）

- 构建可以使用 `dart_aot` 类型。只有请求代码更新、且运行匹配引擎的 Flutter 应用会收到它；引擎不匹配时返回 `RUNTIME_MISMATCH`，其他 SDK 不会收到该类型。

### 真机与线上服务器验证

- 补丁在下次冷启动加载；若连续两次启动没有确认，会回滚且不再下发（`ROLLED_BACK`）。错误引擎标识和伪造签名均被拒绝。安装新 APK 后，即使版本字段未变，旧补丁也会被搁置。

## [4.3.0] - 2026-11-19

更新协议开始识别发起请求的 SDK，为共用许可证和后端的原生 Android、Flutter 与 React Native SDK 奠定基础（`docs/protocol/CLIENT-PROTOCOL.md`）。

### 新增

- Web、Android 和 iOS 每次更新检查都会发送 `X-Client-Sdk: capacitor` 和 `X-Sdk-Version`；服务器据此只下发插件可运行的构建。
- 更新检查响应新增 `payloadType`（服务器字段；Capacitor 应用只会收到 `web_bundle`）。
- CLI `deploy --payload-type <web_bundle|assets>`，默认 `web_bundle`；管理 API 上传新增相应 `payload_type` 字段（OpenAPI 1.2.0）。

### 服务器

- 构建带有 `payload_type`。`assets` 不会下发给 Capacitor 或 React Native，网页更新包也不会下发给原生 Android、Flutter 或 iOS SDK（`PAYLOAD_NOT_SUPPORTED`）。缺少新请求头的旧客户端按 Capacitor 处理，因此现有应用仍能收到网页更新包。
- 设备记录保存报告的 SDK 及其版本。

## [4.2.4] - 2026-11-19

在真机发现并验证的 Android 原生修复。由于修改位于原生代码，使用方需要发布新的商店或侧载安装包；OTA 更新包无法携带这些修复。

### 修复

- **未填写 `maxBundleSize` 时，扁平 `configure({ config })` 无法启动 Android OTA**。可选字段原先通过缺键即抛异常的 org.json getter 读取，导致配置失败。现已对所有可选字段安全处理 null（ISSUE-14）。
- **更新检查失败被当作“无更新”**。原生检查现在记录失败原因，`checkForUpdate()` 与 Web 一样拒绝并返回 `NETWORK_ERROR`。
- **Android 的 `applyUpdate()` 找不到已下载更新包。**`list()` 原来将更新包作为字符串返回；现已恢复数组，避免无法应用及重复下载（ISSUE-15）。
- **已应用更新包再次调用自身的 `configure()` 时被锁定拒绝**。重复且相同的配置现在可以成功；更改配置仍须先 `reset()`（ISSUE-16）。
- **每次冷启动都会丢失已应用更新包**。更新包路径现在保存在 Capacitor 会恢复的位置；商店升级后，绑定旧原生安装包的更新包会退役（ISSUE-17）。
- **旧更新包一直留在设备**。健康启动后只保留当前包、回滚目标及较新的暂存下载；`delete({ keepVersions })` 不会移除当前包或回滚目标（ISSUE-18）。
- **应用内评价结果增加类型化字段**：Android 和 iOS 使用 `displayed` 与 `canRequest`；`shown` 和 `allowed` 作为兼容字段再保留一个次版本（ISSUE-11）。

## [4.2.3] - 2026-11-16

### 变更

- 发布 CLI 改用 `commander` 15，命令和选项不变。
- 使用 Node 26.13.1 LTS 上的 Rollup 4.68 重建更新包，并将依赖升级到最新稳定版。API 不变；包及 CLI 仍要求 Node 24.16 或更新版本。

## [4.2.2] - 2026-11-04

### 修复

- **每个应用中出现“Capacitor plugin App already registered”**。构建产物曾内联 `@capacitor/app` 和 `@capacitor/device`，使插件在宿主应用已有副本之外再次注册。现在将所有 `@capacitor/*` 包设为外部依赖，并把 `@capacitor/app`、`@capacitor/device` 声明为可选同级依赖。API 不变。

### 变更

- CLI 改用 `ora` 10（Node 22 门槛，低于此包自身要求），依赖升级到最新稳定版。

## [4.2.1] - 2026-10-30

### 修复

- **启用 R8 的 Android 正式版构建**。插件通过 `consumerProguardFiles` 向使用它的应用提供 R8 规则，因此启用 `minifyEnabled true` 的正式版无须自行添加规则。此前缺少 Google Play services 类路径的应用会因 Play Core 评价库引用 `com.google.android.gms.common.annotation.NoNullnessRewrite` 而构建失败。可移除宿主应用为此添加的 `-dontwarn`。API 不变。

## [4.2.0] - 2026-10-26

### 新增

- **更新检查中的账单暂停标志**。托管服务在开发者账户超出套餐额度且超过宽限期时，即使应用有较新版本，也会暂停交付。`checkForUpdate()` 和 `getLatest()` 会返回 `held: true`、被暂停的 `version` / `latestVersion` 及 `heldMessage`。`available` 保持 `false`，因此不会下载；应用可向用户显示 `heldMessage`。适用于 Web、Android 和 iOS；不发送这些字段的服务器不受影响。

## [4.1.2] - 2026-10-26

### 变更

- **许可证**。从此版本起，包以 Native Update License 发布（见 `LICENSE`）：可在您开发的应用中免费安装使用，可连接 Native Update 账户或实现文档契约的自建服务器，但不可单独再分发。4.1.2 之前版本仍遵循其发布时的 MIT 许可证。Native Update 是托管服务，不是开源项目。
- README 和 AI 集成指南不再描述可自行部署的 Laravel 后端。支持的后端是托管服务，或实现契约的自建服务器。无代码或 API 变更。

## [4.1.1] - 2026-10-21

### 变更

- 更新所支持的 Capacitor 8、CLI、构建、lint 和测试依赖，不改变插件公开 API。TypeScript 保持在整个产品线安全使用的 6.0 版本。
- 更新捆绑 CLI 的 Chalk 和 Express 依赖；从候选 tarball 验证 ESM、CommonJS 入口及安装后的 CLI 帮助命令。

## [4.1.0] - 2026-09-05

### 修复

- **本地签名的更新包终于可以上传（ISSUE-08）**。虽然数据库中已有 `builds.signature`、模型会暴露它、`/v1/updates/check` 也会返回它，但上传验证不接受签名，存储路径也不会从输入写入签名。因此 `native-update bundle sign` 生成的分离式 `.sig` 无法送到服务器，每个构建都以 `signature: null` 保存，配置了 `requireSignature: true` 的应用会在**设备端**拒绝下载，表面上像没有更新。现在控制台和公共端的 `POST /apps/{app}/builds` 都接受可选 `signature`，保存后通过更新检查返回。

### 新增

- CLI 增加 `native-update deploy --signature <file>`，并**自动读取 `bundle sign` 写入的相邻 `.sig` 文件**。文档中的本地签名流程现在可以完整运行，无须另学一个参数。
- `bundle sign` 在 `.sig` 中记录 `bundleSha256`；若该校验和与待上传更新包不符，`deploy` 会**拒绝**上传。服务器没有调用方公钥，无法自行检测这种不匹配；若无此防护，过期 `.sig` 可能发布被所有设备拒绝的版本。

### 说明

- 调用方提供的签名**优先于服务器端签名**，绝不会被静默替换。若用服务器密钥重新签署用户更新包，服务器端检查虽正常，设备端却会验证失败。
- 服务器有意**不验证**调用方签名，因为不持有对应公钥。验证在设备上用编译进原生安装包的公钥执行，失败时会拒绝更新。

## [4.0.2] - 2026-08-06

### 修复

- 更新检查不再下发语义化版本不高于设备当前版本的有效更新包；公开 TypeScript 辅助方法也实施同一规则，作为纵深防护。
- 运行原生安装包自带网页资源时，`current()` 会报告 Android 原生 `versionName`，避免新安装的商店版本被误认为 1.0.0 并遭到降级。

### 需要部署后端

- 部署更新检查的防降级逻辑，并确认 `/api/version` 返回 `2026.08.06.2`。

## [4.0.1] - 2026-08-05

### 修复

- 从已发布 tarball 中排除嵌套 Yarn 安装状态，并明确规范化的 `bin` 与仓库元数据。运行时代码与 4.0.0 相同。

## [4.0.0] - 2026-08-05

### 新增

- **真实差量交付**。标准后端从最近三个兼容的有效构建生成确定性的 `NUDELTA/1` 复制/字面量补丁；只存储小于完整目标压缩包 85% 的补丁，并在现有更新检查响应中提供。Web、Android 和 iOS 都验证补丁校验和、来源包校验和、操作边界、目标大小及最终目标校验和；任何失败都会回退到已签名的完整更新包。
- 为插件、网站、Laravel 后端、Android、iOS、CLI、示例、依赖审计、发布包检查及无 source map 策略启用 GitHub Actions 门禁。
- 增加有针对性的 TypeScript 差量测试及 Laravel 重建/签名下载测试；后端测试现有 426 项通过、1,253 次断言，Android 插件测试 83 项。

### 变更

- 要求 Capacitor 8、Node.js 24.16 及以上、Java 21、Android API 26 及以上、Android 编译/目标 SDK 36、Gradle 8.14.5，并更新 monorepo 各单元依赖。
- 传输协议及所有验证器统一使用 `RSA-SHA256`（SHA-256 的 RSASSA-PKCS1-v1_5），与后端签名器一致；删除不实的 RSA-PSS/ECDSA 回退说明。
- 初始化后配置不可变。`setUpdateUrl()` 保留为已弃用且不起作用的方法；若要修改锁定配置，必须先 `reset()`，再重新调用 `initialize()` / `configure()`。
- Android 敏感配置改用不可导出的 Android Keystore AES-256-GCM 密钥，不再使用已弃用的 EncryptedSharedPreferences；iOS Keychain 条目只保留在当前设备。
- 可恢复的 API 密钥和访问令牌的查看端点只接受 POST，并实施频率限制、审计及 no-store 响应头。替换密钥库时先验证 ZIP 结构并上传新的私有对象，再删除旧对象。

### 修复

- 修复原生桥接返回值和参数结构漂移、遗漏的 iOS 桥接方法、初始化调用重复完成、无法工作的后台辅助实例、虚假的工作任务响应、下载取消跟踪、启动时删除已签名 ZIP，以及 HTTPS、主机和路径检查不一致。
- PayPal 订阅套餐变更改用供应商支持的 revise 操作。
- 已发布示例及营销代码片段现使用真实包名、v4 配置结构、已签名清单字段、支持差量更新的下载辅助方法及 Capacitor 8 API。

### 需要部署后端

- 应用 `2026_08_05_000001_create_delta_patches_table.php`，重建 Laravel 缓存，必要时重启 PHP-FPM 以刷新 OPcache，并确认 `/api/version` 返回 `2026.08.05.1`。

## [3.4.2] - 2026-07-25

### 修复

- 🔴 **所有使用方的 Android 正式版构建失败。**`android/build.gradle` 调用 `getDefaultProguardFile('proguard-android.txt')`，而当前 Android Gradle Plugin 会拒绝此文件，因为其中包含 `-dontoptimize`。该调用在**配置阶段**执行，因此使用方的 `./gradlew :app:processReleaseManifest` 和 `bundleRelease` 在评估 `:native-update` 时就失败，**即使 `minifyEnabled false`**。现改用其他 Capacitor 插件也使用的 `proguard-android-optimize.txt`。使用方可移除本地 Yarn `patch:` 修复。

### 变更

- **README 按标准包文档模式重写**，并将 `Readme.md` 重命名为 `README.md`。原文件的 24 个章节没有标题锚点和目录，包含内部 `## Current State` 审计段落，还使用 `./LICENSE`、`./CONTRIBUTING.md`、`./docs/deployment/…` 等相对链接，在 npm 仓库之外渲染时会失效。现增加限制、更新日志和关键词章节，所有链接改为经核验的绝对地址。
- 增加 `funding`，缩短 `description` 以匹配 README 的一句话承诺。
- 删除 `.npmignore`。它与实际优先的 `files` 允许列表并存，且将 `files` 明确包含的 `CHANGELOG.md` 列为忽略。移除前已验证：有无该文件的打包结果都是相同的 136 个文件。

## [3.4.1] - 2026-07-25

### 修复

- 🔴 **`require('native-update')` 曾返回空对象**。所有 CommonJS 使用方都得到 `{}`，没有报错；ESM 则得到全部 28 个导出。`package.json` 声明 `"type": "module"`，使 Node 将**所有 `.js` 文件视为 ESM**，但 CommonJS 产物名为 `dist/plugin.cjs.js`，导致真正的 CommonJS 输出（`exports.X = …`）被当作 ES 模块加载，没有具名导出。产物现改为 `dist/plugin.cjs`，扩展名可强制 CommonJS；`main` 和 `exports["."].require` 同步修改。已对同一目录中仅扩展名不同、字节完全相同的文件验证：`.cjs` 导出 28 项，`.cjs.js` 导出 0 项。`dist/plugin.esm.js` 不受影响。
- **`repository` 错指向文档站，而非 Git 远程地址**，导致 `npm repo` 和 npm 仓库的 Repository 链接无法打开源码。现设为 `git+https://github.com/aoneahsan/native-update.git`，并明确 `"type": "git"`。
- **`cli/CLAUDE.md` 和 `cli/AGENTS.md` 被打进 tarball**。它们是内部代理指导文件，不应随公开包发布。`files` 中的 `"cli/"` 曾将其一并收录；现通过 `!**/CLAUDE.md` 与 `!**/AGENTS.md` 排除。tarball 从 138 个文件降为 136 个，真正的产物均保留。

ESM 使用方的运行时行为没有变化。

## [3.4.0] - 2026-07-23

### 新增

- **公共管理 API 覆盖完整应用生命周期**。除了构建，`/api/public/v1` 现在还可创建、编辑和删除**应用**；管理应用的 **API 密钥**（列出、创建、轮换、查看、限制、撤销、标记退役、删除；密钥明文仅在创建、轮换和查看时显示）；管理**签名密钥**（查看公钥与指纹、创建、轮换；私钥不离开服务器）；保存私有**密钥库备份**（上传和下载最大 10 MB 的 `.zip`，仅通过 API 流式返回，没有公开 URL）。CI 或代理不经控制台即可从头配置并管理应用。机器可读规范：<https://docs.nativeupdate.com/openapi/public-api.json>（现为 v1.1.0）；`/raw/manifest.json` 索引去除 frontmatter 的 `/raw/*.md` 镜像。
- **`all_apps` 令牌范围**。访问令牌可以覆盖您拥有的**全部应用**，包括现有及未来创建的应用，而不再限于固定选择列表。用仅限定部分应用的令牌创建新应用时，新应用会自动附加到该令牌。`GET /token` 报告 `all_apps`。
- **新增两项可选删除权限**。除 `builds.delete` 外，令牌可获授 `apps.delete` 和 `keys.delete`，默认均关闭。没有对应权限就删除应用或密钥，会返回 `403 TOKEN_PERMISSION_DENIED`。访问令牌仍**只能在控制台管理**，API 不能创建、轮换或删除令牌。
- **构建控制**：上传和编辑支持 `mandatory` 标志；`BUILD_NOT_READY` 阻止上传任务完成前强制设为 `active`；发布比例之外还可用 `enabled` 暂停或恢复，百分比 `0` 会停止下发。
- **新增 CLI 命令**覆盖上述功能：`apps create|show|update|delete`、`apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`、`apps signing show|create|rotate` 和 `apps keystore upload|info|download|delete`。与 `deploy` 一样使用 `NATIVE_UPDATE_TOKEN` 认证。

### 后端

- 需要部署新的公共端应用 CRUD、API 密钥、签名密钥及密钥库备份控制器和路由；应用密钥库备份与 `all_apps` 令牌标志迁移；重新运行权限种子，以加入 `apps.delete` 和 `keys.delete`。423 项 PHPUnit 测试通过。

## [3.3.1] - 2026-07-16

### 变更

- README 现在说明 3.3.0 增加的公共管理 API、`deploy` 和发布控制 CLI 命令。CI 和代理用户首先看到 npm 包主页，因此需要在那里介绍这项功能。

### 修复

- 控制台访问令牌表单曾在 `<p>` 中渲染块级 `<Badge>`，浏览器自动结束段落，造成无效 DOM。实际运行页面时发现；类型检查、lint 和构建均未发现。

## [3.3.0] - 2026-07-16

### 新增

- **公共管理 API 可通过 HTTP 管理应用和发布**。控制台操作（列出应用、上传更新包、发布、跨渠道推广、调整发布比例、删除）现可通过 `https://api.nativeupdate.com/api/public/v1` 供 CI、脚本和代理使用。机器可读规范：<https://docs.nativeupdate.com/openapi/public-api.json>。
- **访问令牌**是用户级凭据（`nu_pat_…`），在控制台**访问令牌**页面创建：
  - **限定应用范围**。选择令牌可管理的应用；其他资源不可访问。范围外返回 404 而非 403，防止探测他人应用。
  - **权限分离**。每个令牌默认拥有 `manage`（读取、上传、发布、推广、调整发布比例）。**`builds.delete` 是默认关闭的可选权限**，因此泄露的 CI 令牌可以发布，但无法抹除历史。
  - **可恢复**。可随时从控制台复制或轮换令牌；旧密钥立即失效。策略与应用 API 密钥一致。
  - 与认证应用内插件的 `nu_app_…` 密钥不同，两者不能互换。公共端特意不发送 CORS 响应头：访问令牌不受来源限制，只能放在 CI 密钥管理器，不能放入浏览器。
- **上传排队并返回可查询任务。**`POST /apps/{app}/builds` 返回 **202** 和 `{job_id, status_url}`。202 表示已接受，尚未上线。设备只会接收 `active` 构建；`GET /jobs/{jobId}` 报告 `completed` 之前，该版本不可见。失败时任务返回 `error`，构建不会上线，并通知所有者。
- **新增 CLI 命令**，没有新增依赖：
  - `native-update deploy <webDirOrZip> --app <app> [--wait]`：必要时先压缩目录，再上传；带 `--wait` 时等待上线，失败会以非零状态退出，使 CI 流水线失败。
  - `native-update token info`、`apps list`、`builds list|promote|rollout|status|delete`、`jobs status`。
  - 建议用 `NATIVE_UPDATE_TOKEN` 认证；`--token` 参数可能泄露到 Shell 历史和 CI 日志。自建后端可设置 `NATIVE_UPDATE_SERVER`。

### 变更

- 更新包上传逻辑（重复版本和版本递增保护、同步和队列存储路径、零复制推广）移入共享 `BuildUploadService`，避免控制台与公共 API 行为分叉。控制台行为不变。

### 后端

- 需要部署两项迁移（`access_tokens` 与 `access_token_app`，以及 `api_jobs`），并重新运行 `RolesPermissionsSeeder`，加入 `access-tokens.manage` 权限。

## [3.2.0] - 2026-07-14

### 新增

- **API 密钥客户端限制：`nu_app_…` 可直接随应用发布，无须自建代理**。控制台“应用 → API 密钥 → 限制”现在可以按客户端锁定密钥：
  - **Web**：允许精确来源 `https://app.example.com` 或 `https://*.example.com` 通配符，并检查浏览器 `Origin` 请求头。公开更新 API（`/v1/updates/check`、分析、签名下载）现在可从浏览器直接调用；该端允许 CORS，真正的门禁是每个密钥的检查，而非 CORS。
  - **Android**：按包名及签名证书 SHA-256/SHA-1 允许指定应用。
  - **iOS**：按 Bundle ID 允许指定应用。

  没有限制的密钥仍可从任意位置使用，保持向后兼容。不符合限制的客户端收到 `403 API_KEY_RESTRICTED`，响应不泄露允许列表。
- **`LiveUpdate.getAppIdentity()`** 返回应用的客户端身份：Android 为 applicationId 和签名证书 SHA-256/SHA-1，iOS 为 Bundle ID，Web 为 `{ platform: 'web' }`。自行发起更新检查时，可据此附加 `X-Android-*` / `X-Ios-*` 请求头；插件原生更新检查会自动附加。

### 说明

- Android/iOS 限制要求应用使用 **native-update 3.2.0 或更新版本**构建。旧版不发送身份请求头，会被 Android/iOS 限制阻止；Web 限制适用于任意版本。
- 原生身份请求头由**客户端自行声明**，类似 Google API 密钥的应用限制：可阻止跨站或随意复用密钥及滥用额度，但无法抵挡手动重放请求头的攻击者。只有浏览器中的 Web `Origin` 检查由浏览器强制执行。

## [3.1.5] - 2026-07-14

### 变更

- npm 的 `repository` 链接现在指向公开文档站 `https://docs.nativeupdate.com`，不再指向普通用户访问时返回 404 的私有源码仓库。此版本仅修改元数据，插件代码、API 和运行时行为均不变。

## [3.1.4] - 2026-07-14

### 修复

- **CLI `bundle create --version <v>` 现在可用**。长参数 `--version` 过去被根命令的 `-V, --version` 吞掉，因为 commander 默认可在命令行任意位置解析根选项。因此 `native-update bundle create ./dist --version 1.2.0` 会输出 CLI 版本并退出，而不创建更新包。程序和各级父命令现在启用 `enablePositionalOptions()`，使子命令后的参数进入对应末级命令。短参数 `-v` 和根命令 `native-update --version` 不变。
- **CLI `bundle create` 不再因导入 `archiver` 崩溃。**`archiver` v8 是仅有具名导出、没有默认导出的 ESM；旧代码 `import archiver from 'archiver'` 加载时就会抛错。现迁移到 v8 API（`import { ZipArchive }` 和 `new ZipArchive({ zlib: { level: 9 } })`），`.pipe()`、`.directory()` 和 `.finalize()` 流程不变。

## [3.1.3] - 2026-07-14

### 修复

- **【严重】原生 Android/iOS 更新检查现使用真实传输契约**。此前两个原生层都访问无效的 `{serverUrl}/check`，且不发送认证请求头，因此面对托管后端时，设备上的 `sync()`、`getLatest()` 和后台检查会永远静默报告“已是最新”。现在请求 `GET {serverUrl}/v1/updates/check?channel=…`，携带 `X-API-Key`、`X-Device-ID`（每次安装稳定、现会创建并保存的 UUID）、`X-Current-Version`（当前更新包版本；Android 曾硬编码为 1.0.0）、`X-Platform` 和 `X-App-Version`（原生安装包版本），并解析 v3 响应的 `version`、`downloadUrl`、`checksum`、`signature`、`size`、`mandatory`、`releaseNotes`。
- **扁平的 `initialize(PluginInitConfig)` 现在也会配置原生层**。此前原生 `configure` / `initialize` 只接受 `{ config: {...} }` 包装结构，直接拒绝扁平结构，导致 `serverUrl` 和 `apiKey` 到不了 Android/iOS。现在两种结构及嵌套 `UpdateConfig` 都可接受，并会规范化。
- **`configure({ liveUpdate })` 终于可传 API 密钥**。新增 `LiveUpdateConfig.apiKey`，并映射到配置管理器及原生层。
- **Web `getLatest()` 已实现**。原先固定返回 `{available:false}` 的占位实现，现委托给共享 `/v1/updates/check` 实现。
- **将 `@capacitor/filesystem` 和 `@capacitor/preferences` 声明为同级依赖**。Web 路径会静态导入两者，但它们此前只是开发依赖，使使用方在运行时遇到模块解析错误，安装时却没有提示。
- **旧式密钥报错提供可执行建议。**`INVALID_API_KEY_FORMAT` 现提示在控制台创建 `nu_app_…` 密钥。

### 新增

- **控制台 API 密钥管理**（后端及应用详情页）：创建（每个应用最多 3 个有效密钥）、轮换（原位置替换，旧值立即失效）、删除、随时复制查看。现在密钥除查找哈希外也会静态加密保存；此版本之前创建的密钥无法查看明文，只能轮换。生命周期操作按应用通过数据库审计记录限流：创建每小时 1 次、每个密钥每小时轮换 1 次，并按操作限制 30 天内 10 次、180 天内 20 次；429 响应提供重试时间。配置页现提供包含应用真实 Bundle ID、API 密钥及标准后端 URL 的可复制代码片段。

### 变更

- **统一记录 `serverUrl` 规则：**`https://api.nativeupdate.com/api`，插件自行附加 `/v1/updates/check`。修复网站 AI 文档中错误的 `…/api/updates` 示例，以及 MIGRATION.md 中过期的 `api.nativeupdate.com` 主机名。
- **node-express 示例改用真实契约**：`X-API-Key` 认证、实际字段名、上传时 SHA-256 校验和及 SemVer 比较；此前使用虚构的旧结构。
- **标准文档迁移至 [docs.nativeupdate.com](https://docs.nativeupdate.com)**：使用 GitHub Pages 托管的 Docusaurus，每次推送由 CI 部署。README 和包内链接均指向新站；旧 `nativeupdate.com/docs/*` 会 301 跳转到对应页面，保留已发布链接。
- **缩小 npm tarball。**`files[]` 现在只发布选定文档（`docs/CHANGELOG.md`、`docs/MIGRATION.md`、`docs/server-requirements.md`、`docs/KNOWN_LIMITATIONS.md`），不再包含整棵 `docs/`；文件数从 321 降至 134，内部计划材料不再随 npm 包发布。
- **文档整合并纠错**。删除仓库中重复的用户指南（快速开始、功能指南、api/、getting-started/、guides/、examples），以文档站为准。保留的文档已修正为真实 API：嵌套 `configure` 配置、`SyncResult.status`、`canRequestReview().canRequest`、真实事件名、真实 `/v1/updates/check` 契约及正确后端主机。
- React Capacitor 示例的 `capacitor.config.ts` 删除不起作用的配置键和过期的 `analytics: { provider: 'firebase' }` 块；Firebase 已在 v3.0.0 从 SDK 移除。

## [3.1.2] - 2026-07-14

### 修复

- **npm README 全面更新并消除矛盾**。删除错误的“yarn workspace / workspace:*”及“含 Firebase 后端的 3 个示例”说法（实际是两个示例应用，示例使用 Yarn `portal:` 协议）；将旧的“What You Need to Build”脚手架章节改为准确的“What Ships in This Package”；将 `startImmediateUpdate` 改为 `performImmediateUpdate`；Live Update 示例改为真实的 `SyncResult.status` 加 `getLatest()` 流程；将要求修正为 Capacitor 8.x、后端主机为 `api.nativeupdate.com`。
- **AI-INTEGRATION-GUIDE.md 与真实 API 对齐。**`configure()` 使用嵌套 `UpdateConfig`，`SyncResult.status` 是枚举，`download({url, version, checksum})`、`canRequestReview().canRequest`、事件名和 `/v1/updates/check` 契约均已修正；删除虚构的 `GET /api/check`、不存在的 `bundle upload` 命令，以及旧的 `play:core` Gradle 指令（插件已捆绑 Play App Update 和 Play Review）。
- **网站文档查看器不再把 SPA 外壳渲染成 Markdown**。托管重写会对不存在的文件返回 `200 text/html`；查看器现在拒绝 HTML 响应，继续查找真实文件。因此 `/docs/AI-INTEGRATION-GUIDE` 能正确显示，“查看原始 Markdown”始终指向存在的 `.md` URL。

### 变更

- **版本号唯一来源为根目录 `package.json`**。CLI 已读取该文件；网站现在在构建时将版本填入 `__APP_VERSION__`、JSON-LD `softwareVersion`、`humans.txt` 和 `llms-full.txt`（使用 `{{PKG_VERSION}}` 占位符）。`cli/package.json` 不再单独记录版本；文件中不再硬编码版本号。
- **网站 `package-docs` 副本每次构建都从仓库根目录同步**（`yarn sync:package-docs`，只刷新已有文件，不新发布内部文档），解决公开副本长期停留在 v2.0.0 内容的问题。

## [3.1.1] - 2026-07-13

### 修复

- **更新检查统一到一份传输契约实现**。新文件 `src/core/update-check.ts` 实现 `/v1/updates/check`；`plugin.ts`、版本管理器和后台调度器的 Live Update 回退路径均使用它。后两者此前访问后端不存在的 `/check` 和 `/updates/latest`，无法连接托管后端成功检查。

### 变更

- **原生应用商店版本端点明确标为扩展点**。原生 App Update 模块使用的 `/app-version` 端点现在于 JSDoc 和文档中标明是自建后端扩展点，不是托管后端路由。公开 API 不变。

## [3.1.0] - 2026-07-02

### 新增

- **`package.json` 导出映射**。提供现代条件导出 `types` / `import` / `require`，同时透传 `./dist/*` 和 `./cli/*` 通配路径，确保已有深层导入仍可解析。保留旧的 `main`、`module`、`types`、`unpkg` 字段。
- **`website/.env.production`**。生产构建现在始终内嵌生产后端 URL；开发 `.env` 可以安全指向 localhost。
- **复合索引 `builds(app_id, channel, status, created_at)`**。覆盖更新检查查询的排序，避免最繁忙查询使用 filesort。

### 变更

- **后端更新检查关键路径**。每次请求的两项数据库写入（设备活动与分析事件）改为响应发送后执行（`dispatch(...)->afterResponse()`）；最新构建查询缓存 45 秒，并通过模型事件失效。发布比例按设备分桶，仍不缓存。
- **`analytics:cleanup` 也会清理 `analytics_events`**，每批 5,000 行；此前只清理设备活动，事件表会无限增长。
- **Web `validateUpdate()` 复用已下载字节**。紧接 `download()` 验证时不再重新下载并计算哈希。
- **首页动画引擎延迟加载**（LazyMotion），将约 44 KB framer-motion 从首屏关键路径移走。
- **Firebase Hosting 配置整合到仓库根目录**，对带哈希资源使用长期不可变缓存，对 HTML 使用重新验证。
- 关闭 CORS `supports_credentials`；Bearer 令牌认证不需要带凭据的 CORS。

### 移除

- 从 `website/.env` 删除 9 个已停用的 Firebase 时代环境键，从 `src/web.ts` 删除 10 行注释调试代码，并删除 2 个框架脚手架测试文件。

### 修复

- 修正文档漂移：后端使用 Laravel 13 而非 11；测试套件使用 PHPUnit 而非 Pest；标准后端主机为 `api.nativeupdate.com`。

## [3.0.1] - 2026-05-11

### 新增

- **文档站**。与营销站同时发布新的 Docusaurus 公开文档站，共 58 页：SDK 参考 23 页、CLI 参考 9 页、后端设置 5 页、平台指南 3 页、教程 2 页、操作指南 6 页、概念 6 页、入门 2 页及关于/简介页，覆盖 Diátaxis 全部类型。位于相邻 `native-update-docs/` 仓库，部署到 `docs.nativeupdate.com` 的 Firebase Hosting。还提供发现文件：`robots.txt`（允许 30 余种 AI 爬虫）、`llms.txt`、`llms-full.txt`、`humans.txt`、`.well-known/security.txt`、`sitemap-index.json`、`sitemap.xml`，并为每页添加 WebSite、SoftwareApplication、Organization 三个 JSON-LD 区块，便于 AI 搜索引用。
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`**。十部分自检安全清单，涵盖依赖管理、认证、授权、CORS/CSRF、更新包完整性、文件安全、数据处理、运维安全、移动平台接入、9 条具体攻击路径及最终检查。
- **`docs/PERFORMANCE.md` 和 `tools/bench/`**。为 SHA-256 校验和及 RSA-SHA256 签名热点路径提供 Vitest 微基准脚手架、校准目标与性能回归调查流程。
- **CI 示例更新包工作流。**`.github/workflows/example-bundle.yml` 从 `example-apps/react-capacitor` 构建、签名 OTA 更新包，并附加到每个 GitHub Release；每周还运行一次，以发现漂移。
- **示例应用功能卡片。**`example-apps/react-capacitor/src/App.tsx` 除已有 Live Update 外，还演示 App Update（`getAppUpdateInfo` + `openAppStore`）、App Review（`canRequestReview` + `requestReview`）和 Background Update（使用 `allowMeteredConnection` 与 `nextCheckTime` 的开关），每项功能一个分区。

### 修复

- **`website/src/pages/ExamplesPage.tsx`**。删除过期的第三张示例卡片；它曾宣传 v3.0.0 已删除的 `example-apps/firebase-backend`，源码链接返回 404，“Firestore manifests”说明也与网站的 v3 架构规则矛盾。

### 文档

- **`docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`** 记录生产就绪审计第 9 批检查：3 项后续事项（过期 MDX 文档镜像、首页缺少截图/演示区、DocsPage 文件过大）及 7 个经确认健康的界面。
- **`docs/MARKETING_WEBSITE_TRACKER.md`** 标记为已被取代，并链接到新的发现文档。
- **`example-apps/react-capacitor/README.md`** 说明选择 React 18 而非 19 的原因：插件与 React 版本无关，示例固定 React 18 以便更广泛读者阅读。

### 已完成

- 2026-05-08 启动的**生产就绪审计（10 批）** 于 2026-05-11 完成。权威跟踪文件为 `docs/tracking/production-readiness-audit-tracker.json`。接下来进入 7 天冷却期，最早可于 2026-05-18 重跑。

## 3.0.0 开发草稿（未发布）— 2026-05-04

### 移除（破坏性变更）

- **Firestore 后端**。移除 `backendType: 'firestore'` 和 `firestore: { … }` 配置。插件现在通过 HTTP 与单一后端通信，即 Native Update 托管 SaaS 或 `backend/` 中的 Laravel 参考实现。使用 Firestore 路径的应用必须改用 `serverUrl` 加 `apiKey`；见 [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md)。
- **`src/firestore/` 模块**。移除 `FirestoreClient`、`ManifestReader`、`firestore.rules`、`firestore.indexes.json`、模式类型及公开导出 `FirestoreConfig`。
- **`example-apps/firebase-backend/`**。移除独立的 Firebase Cloud Functions 示例；`example-apps/node-express/` 作为 `/v1/updates/check` 契约的 HTTP 参考实现。

### 变更

- 将发布比例、设备信息和更新检查类型移至 `src/types/rollout.ts`，并从包根目录重新导出。`FirestoreTimestamp` 替换为 `RolloutTimestamp`（`number | string | Date`），并提供 `toEpochMs()` 辅助方法。
- 网站认证服务不再镜像 Firestore 用户资料。Laravel 的 `ValidateFirebaseToken` 中间件在每次认证请求中已从验证过的令牌声明新增或更新用户记录，客户端镜像因此多余。

## [2.0.0] - 2026-04-18

### 原生端（Android 与 iOS）

- **启动时重新验证更新包**。每次冷启动，插件重新计算当前 OTA 包哈希并与安装时保存的校验和比较。若宿主应用配置公钥且更新包带有签名，还会重新验证签名。发现不匹配会立即回滚到上一已知正常的更新包，并发出 `status: 'ROLLBACK'` 的 `updateStateChanged`。此举修复 Root/越狱设备上的磁盘篡改风险。
- **崩溃循环自动回滚**。激活更新包时标记待验证；每次在 `notifyAppReady()` 前冷启动都会增加失败计数。两次启动失败后自动回滚至先前更新包，以捕获应用来不及报告成功就崩溃的更新包。
- 更新包元数据现在与校验和一起保存签名，因此启动时重新验证无须读取清单或重新下载。
- **iOS ZIP 路径穿越与 ZIP 炸弹防护**。解压前逐项检查压缩包条目，拒绝符号链接、绝对路径、解析后超出目标目录的路径，并将解压后总大小限制为 500 MB。恶意更新包不再能覆盖沙盒外文件或耗尽设备空间。当时 Android 尚未在插件内解压更新包；将来加入时须使用相同验证。
- **安全存储始终开启**。Android 只通过基于 Keystore 的 `EncryptedSharedPreferences` 保存密钥；iOS 只通过 Keychain 保存。移除 `secureStorage: false` 关闭选项，传入也会被忽略。Web 端的 `initialize()` 配置在写入 `localStorage` 前会剔除 `apiKey`、顶层及 `liveUpdate.publicKey`、`security.publicKey`，减少脚本遭攻破或缓存过期时暴露凭据的风险。宿主应用每次 `initialize()` 都须重新提供 apiKey/publicKey。
- **Android 后台重试有上限且使用退避**。周期性、一次性和通知操作三个入队路径都传入 `setBackoffCriteria(EXPONENTIAL, 30s)`。工作任务每次运行最多重试 5 次，持续故障的服务器不再引发紧密重试耗电；失败运行的总时间预算约为 15 分钟，之后等待下次计划任务。
- **iOS 后台任务诊断**。现在将 `BGTaskScheduler.submit` 错误分类为 `.notPermitted`、`.tooManyPendingTaskRequests`、`.unavailable`，并记录可执行的说明。`.notPermitted` 通常表示宿主应用 `Info.plist` 缺少调度标识符，此前只会静默失败。重新提交前会取消以前的待处理请求，避开部分 iOS 版本的“已调度”边界情况。宿主应用自己的 Info.plist 必须声明 `BGTaskSchedulerPermittedIdentifiers`，包含 `com.aoneahsan.nativeupdate.background`；框架 plist 不会传递给应用安装包。

### 安全性（破坏性变更）

- **签名验证失败即拒绝**。宿主应用只要配置 `publicKey`、`requireSignature` 或 `enableSignatureValidation`，缺少签名就会抛错，而非静默通过。此前剥离清单签名字段可能绕过全部完整性检查。
- **校验和验证失败即拒绝。**`verifyChecksum(data, '')` 现在抛错。每个 OTA 更新包清单都必须包含 SHA-256 校验和；缺失时按篡改处理。
- **跨重新安装保留版本单调递增约束**。插件按渠道在 Preferences 中记录已应用的最高版本，即使当前更新包状态被清空，也拒绝应用更旧的更新包，以封堵降级攻击路径。
- **`setUpdateUrl()` 已弃用，运行时调用不起作用**。更新服务器 URL 在 `initialize()` 时固定；运行时修改曾是 XSS 攻击路径，受攻击的 WebView 可以将更新指向恶意主机。切换服务器须重新调用 `initialize()`。
- **从 `UpdateOptions` 移除 `allowDowngrade`**。降级属于调试或恢复操作，不应作为生产选项标志。
- **从公开 API 移除 `enableEncryption`、`encryptionKey`、`encryptionSalt`**。更新包加密只接入了 Web 路径，从未在 Android 或 iOS 实现；该选项提供了错误的安全保证。历史版本当时建议使用签名（RSA-PSS/ECDSA）与 HTTPS；当前签名算法以较新版本说明为准。

### 后端（native-update/backend）

- API 密钥校验和改用定时安全的 `hash_equals` 比较，避免暴力猜测短后缀时泄露逐字节响应时间。
- 更新包下载会额外断言 `build->app_id === authenticated app->id`，作为签名 URL 之外的纵深防护。
- 设备标识在写入 `analytics_events` 和 `device_activities` 前，经 Eloquent mutator 以 `APP_KEY` 为密钥进行 HMAC-SHA256 哈希；普通数据库访问者难以从记录关联回具体设备。
- 构建上传时，除非使用明确的回滚流程，否则拒绝不高于渠道当前版本的版本，防止线上渠道意外或恶意降级。
- 增加无需认证的 `GET /api/health`，供 Hostinger 运行状况探测。
- `/api/v1/*` 增加路由级 `throttle:600,15`，在中间件按密钥限流之外提供纵深防护。
- **签名更新包 URL 的签名载荷包含校验和与 app_id**；`BundleController::download` 在流式返回前再次与 `Build` 记录核对。若对应构建已归档，重放 URL 会返回 403，不再提供旧包。
- **签名 URL 有效期从 5 分钟延长至 30 分钟**，可通过 `NATIVE_UPDATE_DOWNLOAD_TTL_MIN` 配置；较慢的移动网络曾使 5 分钟有效期在下载中途耗尽。
- **更新包下载通过 Laravel 流式传输**，不重定向到下层存储 URL，以将认证、限流和审计集中到一个入口。此处记录的是当时版本行为；后续对象可见性请以当前安全文档为准。
- `SigningKey::getPrivateKey()` 现在按请求缓存解密结果；`rotate()` 与 `revoke()` 清空缓存，防止长时间运行的工作进程继续使用旧密钥。

### 优化

- **断点续传正确性。**`resumeDownload()` 记录服务器是否真的返回 HTTP 206 Partial Content，并据此决定拼接已有前缀或丢弃此前数据。过去 CDN 不支持 Range、退回 HTTP 200 完整响应时，会重复写入前缀并静默损坏更新包。
- **下载重试加入随机抖动的指数退避。**`downloadWithRetry` 每次间隔增加 ±25% 随机变化，避免 CDN 故障或服务器重启后大量客户端同步重试、压垮正在恢复的服务器。
- **默认自动清理**。成功应用更新包后，插件保留最近 3 个包（当前包与最近两个），删除其余包。若宿主应用需要旧版“永久保留所有包”行为，可明确设置 `cleanupOldBundles: false`。

### 付款（破坏性变更）

- **移除 Stripe 与 Cashier，改用 PayPal（`srmklive/paypal`）**。新 `SubscriptionController` 提供 `subscribe → activate → cancel / resume / changePlan` 流程及 PayPal 审批 URL。Webhook 端点从 `/api/webhooks/stripe` 移到 `/api/webhooks/paypal`；新 `PayPalWebhookController` 使用 PayPal 的 `verifyWebHook` API 验证传输。
- 新迁移 `2026_04_18_000001_add_paypal_provider_to_subscriptions` 在 `subscriptions`、`subscription_items` 和 `users` 中引入不依赖特定供应商的字段（`provider`、`provider_subscription_id`、`provider_status`、`provider_plan_id`）。旧 `stripe_*` 字段在一个版本内保持可空，以便回滚。
- `.env.example` 用 `PAYPAL_MODE`、`PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`、`PAYPAL_PLAN_PRO`、`PAYPAL_PLAN_ENTERPRISE`、`PAYPAL_WEBHOOK_ID` 替换 `STRIPE_*`。
- `User` 模型移除 Cashier 的 `Billable` trait，并增加适配新模式的 `activeSubscription()` 辅助方法。

### 迁移

- 依赖 `UpdateOptions.allowDowngrade: true` 的应用将无法应用更旧更新包。请移除标志，将回滚作为单独流程。
- 向 `initialize()` 或 `configure()` 传入 `enableEncryption`、`encryptionKey`、`encryptionSalt` 的应用会发现这些字段被静默丢弃。完整性应依靠签名和校验和验证。
- 运行时调用 `setUpdateUrl()` 会收到弃用警告，但不起作用。请在 `initialize()` 时传入 `serverUrl`。

## [1.4.9] - 2026-03-11

### 新增

- 通过 `backendType: 'firestore'` 从 Firestore 读取更新清单。
- 支持通过 `apiKeys/{apiKey}/manifests/{channel}` 安全查询清单。
- 提供 `website + Firestore + Google Drive` 的具体免费后端实现指南。

### 变更

- 网站控制台发布流程改为使用 Google Drive 上传资源并通过 Firestore 发布清单。
- 网站控制台配置与文档改为推荐 Firestore，而非旧的 `/api/updates` 路径。
- 包配置类型暴露 Firestore 配置，供生产应用集成。

### 修复

- 清单发布会把完整清单结构写入安全与兼容两条 Firestore 路径。
- Google Drive 资源上传会保留 ZIP 更新包及生成清单的正确文件名。

## [1.4.5] - 2026-02-25

### 变更

- 所有依赖更新到当时的最新版本。
- 全部验证套件通过：81 项测试、0 条 lint 警告。
- Android Gradle 构建已验证，`assembleDebug` 成功。
- 网站与 Firebase Functions 构建已验证。
- 确认达到发布准备状态。

### 维护

- 包更新：Capacitor 8.x、TypeScript 5.9.3、Vitest 4.0.18、ESLint 9.39.2。
- Node.js 运行环境要求：>=24.13.0。

## [1.0.7] - 2025-08-15

### 修复

- **严重 Android 构建问题**：将 Google Play 应用更新库依赖固定为明确的 2.1.0，而非变量；通过在 Gradle 插件中固定版本解决 `kotlinVersion` 解析问题；为所有 Google Play Services 依赖指定版本，防止解析错误；增加 `variables.gradle` 改善变量管理；使用方无须手动干预。

### 变更

- 包版本更新至 1.0.7；在 Android `build.gradle` 中固定关键依赖版本，避免解析失败。

## [1.0.6] - 2025-08-15

### 修复

- **Android 构建问题**：将 Google Play 应用更新库版本从不存在的 18.2.0 改为正确的 2.1.0；在 buildscript 的 ext 块中正确声明 `kotlinVersion`，修复 MissingPropertyException；补充缺失的 Kotlin 标准库依赖；调整 `build.gradle` 结构，确保变量作用域正确。

### 文档修复

- 所有 API 方法引用与 TypeScript 定义对齐。
- 修正文档中的方法签名和参数。
- 事件名称与当时定义的四个事件一致：`downloadProgress`、`updateStateChanged`、`backgroundUpdateProgress`、`backgroundUpdateNotification`。
- 移除对不存在方法的引用，并修复失效文档链接。

### Android 配置

- `kotlinVersion`：1.9.22，当时的稳定版本。
- `playAppUpdateVersion`：2.1.0，正确的 Google Play 版本。
- `playReviewVersion`：2.0.1。
- 所有依赖改用正确的版本变量。

## [1.4.0] - 2026-01-19

### 新增

- 实现具有严格类型的完整 TypeScript 代码、模块化插件核心、全面错误处理、安全验证框架、更新包管理、带重试的下载管理、版本管理、配置管理、多级别日志、缓存管理、后台更新及插件初始化系统。

### 变更

- 从基于类的架构迁移至函数式架构；改进类型定义与接口、通过输入验证增强安全性，并改善错误消息及代码。

### 修复

- 移除循环依赖，修复 TypeScript 编译问题；在 tsconfig 中正确排除测试文件；用 Logger 替换 `console.log`。

## 0.0.2 开发草稿（未发布）

### 新增

- 为所有功能提供全面文档；加入更新包签名和安全工具、GitHub Actions CI/CD 流水线、更新服务器示例、TypeScript 严格模式及 ESLint v9 扁平配置支持。

### 修复

- 修复更新流程中的安全漏洞、TypeScript 编译错误，并加入路径穿越防护。

### 安全性

- 所有更新下载强制使用 HTTPS；加入 RSA 签名验证、校验和验证及证书固定支持。

## 0.0.1 开发草稿（未发布）

### 新增

- 首次发布 Capacitor Native Update 插件。
- **Live Update / OTA**：更新包下载与管理；立即、后台、手动等更新策略；差量更新；失败后自动回滚；生产、预发布和开发渠道；端到端加密与签名验证；通过 SHA-256/512 校验和检查完整性。
- **原生应用更新**：检查应用商店版本；Android 立即与灵活更新流程；直接跳转应用商店；版本比较与更新优先级。
- **应用评价**：通过原生 API 请求应用内评价；按可配置条件智能触发；遵守平台额度的频率限制。
- **安全功能**：默认强制 HTTPS；证书固定；公钥签名验证；输入验证与清理；通过平台密钥库安全存储。
- **平台支持**：Swift 实现的 iOS、Kotlin 实现的 Android，以及 Web 回退实现。
- 完整 TypeScript 定义、演示全部功能的示例应用及广泛文档（API 参考、安全指南、迁移指南、功能概览）。

### 安全性

- 默认对所有更新操作强制 HTTPS；每次更新包下载都要求校验和验证；实现路径穿越防护；为敏感配置增加安全存储。

### 已知问题

- ESLint 配置需更新以兼容 v9；证书固定需要手动配置证书；差量更新需要服务器端实现。
