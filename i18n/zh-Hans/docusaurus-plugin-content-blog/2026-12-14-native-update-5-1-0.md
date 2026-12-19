---
slug: native-update-5-1-0
title: Native Update 5.1.0
description: "Native Update 5.1.0 发布说明：最低版本，即应用的每个平台仍接受的最低版本，附带提示、未达标报告和拦截模式。"
date: 2026-12-14
mdx:
  format: md
---

Native Update 5.1.0 于 2026 年 12 月 14 日发布到 npm。完整版本历史见[更新记录](/changelog)。

<!-- truncate -->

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
