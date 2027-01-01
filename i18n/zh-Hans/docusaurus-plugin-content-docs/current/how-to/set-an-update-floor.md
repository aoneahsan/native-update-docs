---
sidebar_position: 4.5
title: "设置最低版本"
description: "设置应用的每个平台仍接受的最低版本。低于该版本时，应用会先自行更新，再显示提示；在拦截模式下，应用会停止使用，直到完成更新。"
keywords: [应用最低版本, capacitor 强制更新, 最低版本, 必需更新界面, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# 设置最低版本

有些设备从不更新。商店更新在等待 Wi-Fi，实时更新一再失败，或者没有人打开商店。最低版本就是为这些设备准备的：应用的每个平台仍接受的最低版本。

它是最后一层。实时更新和 Play 的应用内更新先起作用，最低版本只处理它们没有覆盖到的设备。在您设置之前，应用不会有任何变化。

## 低于最低版本的设备会做什么

| 时间 | 发生的情况 |
|---|---|
| 首次在低于最低版本时启动 | 设备自行更新：Android 上使用 Play 的即时更新，并检查实时更新。设备有 10 分钟来完成；之后您的应用会显示提示。 |
| 之后的每次启动 | 设备会再次尝试，提示会说明还剩几次启动。 |
| 其中的第三次启动 | 设备向您发送一份未达标报告，附带更新日志。在拦截模式下，您的应用还会显示一个全屏界面，上面只有一个按钮：立即更新。 |
| 更新之后 | 设备发送一次恢复信号，其报告显示“已恢复”。 |

返回应用不计为一次启动。只有设备联网时，才会在启动和返回时读取最低版本，从不使用定时器。浏览器扩展按天数而不是启动次数计算，默认 7 天。Web 应用会自行更新，因此永远不会低于最低版本。

## 1. 绘制提示和拦截界面

插件负责判断，您的应用负责绘制。`checkUpdateFloor()` 返回判断结果，界面保留您自己的文字和颜色。

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### 桌面应用和浏览器扩展 {#desktop-and-extensions}

Tauri 应用和浏览器扩展有单独的包：[`native-update-client`](https://www.npmjs.com/package/native-update-client)。它不需要 Capacitor，会在合适的时机读取最低版本，并告诉你该显示什么。

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

Tauri 的设置方法和全部选项见[该包的 README](https://www.npmjs.com/package/native-update-client)。

## 2. 设置最低版本

在控制台中打开应用，然后选择**最低版本** → **设置最低版本**。输入最低版本。版本代码会根据版本号的第二个数字给出建议，因此 `1.16.0` 对应 `16`；如果您的代码采用其他计数方式，请修改它。

请先使用**观察并上报**。此时未达标设备会显示提示并发送日志，不会拦截任何操作。当旧版本必须停用时，再切换到**观察并拦截**。在终端或 CI 中：

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. 查看未达标报告

**未达标设备**列出启动次数用完后仍低于最低版本的设备。每份报告包含该设备最近 50 次更新尝试及其结果、版本、操作系统和设备型号。设备只是一个匿名标签：不会发送姓名、账户或位置。每个应用每天最多给您发送一封邮件。

## 开启拦截模式之前

- 请先发布新版本。如果最低版本高于您的最新版本，设备会停用，却没有可以更新到的版本。
- 拦截模式需要商店页面，因为界面上唯一的按钮会打开它。在 Android 上可以留空：将使用应用的 Play 页面。
- 拦截由您的应用执行，因此它是一种支持工具，而不是安全边界。保护数据的检查请保留在您的服务器上。

## 哪些应用可以使用

| 应用 | 所需条件 |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 或更高版本 |
| Tauri 和浏览器扩展 | `native-update-client` 1.0.0 或更高版本 |
| Flutter、React Native 和原生 iOS | SDK 1.4.0 或更高版本 |
| 原生 Android | SDK 1.3.0 或更高版本 |
| Web | 无需任何条件：Web 应用会自行更新 |

Capacitor 8 应用升级到 `native-update` 5 和 Capacitor 9 后即可使用。

## 相关内容

- [回滚有问题的更新包](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [原生 Android](/frameworks/native-android#update-floor) · [原生 iOS](/frameworks/native-ios#update-floor)

## 维护者

[Native Update 团队](/about)维护 `native-update` 及本页。
