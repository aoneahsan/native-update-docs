---
sidebar_position: 3
title: Flutter
description: 通过 pub.dev 的 native_update 包，为 Flutter 应用提供带签名与回滚的 OTA 资源更新、侧载 Android 构建的 Dart 代码更新，以及 Google Play 应用内更新与评价。
keywords: [flutter ota, flutter 资源更新, flutter code push, flutter dart 代码更新, flutter 应用内更新, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update) 将 Native Update 带入 Flutter 应用，与 Capacitor 插件共用账户、许可和控制台。

**更新内容：**所有安装渠道都能接收应用读取的*资源包*，即图片、JSON 配置、文案等文件的 ZIP。从 1.1.0 起，在 Google Play 之外分发的应用还可接收 Dart 代码更新（[见下文](#dart-code-updates-sideloaded-android-builds)）。通过 Google Play 安装的构建绝不会请求代码补丁。

| 项目 | 要求 |
|---|---|
| 软件包 | `native_update` |
| 版本 | 1.2.0 |
| Android | minSdk 26；完整支持 |
| iOS | 16.0：资源更新、回滚、差量下载、最低版本和应用内评价。Dart 代码更新仍只支持 Android。Flutter 的 iOS 支持在 1.4.0 中，这个版本还没有发布到 pub.dev。 |

## 安装

```yaml
dependencies:
  native_update: ^1.2.0
```

将 Android 应用的 `minSdk` 设为 26 或以上。插件自身会声明 INTERNET 权限。

## 启动

在任何页面读取更新文件之前，于 `main()` 中调用 `init`：

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),       // the app's nu_app_ key
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'), // verifies every bundle
  ));
  runApp(const MyApp());
}
```

每次启动时，首个页面正常运行后调用：

```dart
await NativeUpdate.notifyAppReady();
```

## 读取更新文件

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` 返回更新后的副本；当前包没有该文件时返回 `null`，此时应读取应用自带资源。

## 检测和下载

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info); // used from the next cold start
  case NativeUpdateRequired():
    // ask for a store update
  case UpToDate() || UpdateHeld():
    break;
}
```

改用 `download(info, activation: Activation.now)` 则会立即切换。

## 发布资源包

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Dart 代码更新（侧载 Android 构建） {#dart-code-updates-sideloaded-android-builds}

Play 不允许应用下载代码，因此此功能面向自行分发的应用，例如直接下载 APK、企业部署或测试群组。即使启用了开关，通过 Google Play 安装的构建也不会请求或加载代码补丁。iOS 不支持。

1. 让 `MainActivity` 继承 `NativeUpdateFlutterActivity`；如果需要 `FlutterFragmentActivity`（例如 `local_auth` 要求），则继承 `NativeUpdateFlutterFragmentActivity`。它会在 Flutter 引擎启动前选择要运行的 Dart 代码，因此有问题的补丁不会妨碍应用启动。
2. 在 `android/app/src/main/AndroidManifest.xml` 的 `<application>` 内加入配置：

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. 在 `main()` 中使用 `await NativeUpdate.initFromManifest();` 代替 `init(...)`。应用正常运行后，像资源包更新一样调用 `notifyAppReady()`。

发布新 Dart 代码时，先用与已安装应用相同的 Flutter 版本构建正式 APK，然后运行：

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

其行为如下：

- **每个补丁对应一个引擎。**[`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) 会在 `patch.zip.runtime-keys` 中记录 APK 内 `libflutter.so` 的 SHA-256。服务器只向运行该引擎的设备提供补丁，其余设备收到 `RUNTIME_MISMATCH`。Flutter 升级后应先发布新 APK。
- **完整程序，而非差异包。**补丁包含全部已编译 Dart 代码。安装任何 APK 都会停用它，即使 `versionCode` 和 `versionName` 未变；补丁不会超出其目标 APK 的生命周期。
- **与资源包相同的检查。**引擎启动前验证 SHA-256 和 RSA-SHA256；连续两次启动未调用 `notifyAppReady()` 后回滚；回滚版本不会再次提供给该设备。
- `NativeUpdate.codeUpdatesActive()` 可判断当前 Dart 代码是否来自补丁。

## 最低版本 {#update-floor}

最低版本功能在 1.4.0 中提供，这个版本还没有发布到 pub.dev。下面的代码适用于该版本。

在 Native Update 中为应用设置最低版本。运行更旧版本的设备会先尝试自行更新，再提示使用者；在拦截模式下，它会停在一个全屏拦截界面。在 Android 和 iOS 上的行为相同。

```dart
Future<void> checkFloor(UpdateFloorTrigger trigger) async {
  final floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict == UpdateFloorVerdict.block) {
    showUpdateBlock();
  } else if (floor.verdict == UpdateFloorVerdict.notice && !floor.noticeDismissed) {
    showUpdateNotice(floor.startsLeft);
  }
}

// In the root widget's initState: the first frame of a cold start, then every resume. Never on a timer.
WidgetsBinding.instance.addPostFrameCallback((_) => checkFloor(UpdateFloorTrigger.coldStart));
_lifecycle = AppLifecycleListener(onResume: () => checkFloor(UpdateFloorTrigger.resume));

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

低于最低版本时：

1. 设备先自行更新：Android 上使用 Play 的即时更新，然后准备一个已签名的更新包供下次启动使用。在这次首次运行中，判断结果最多在 10 分钟内为 `wait`（最低版本设置中的首次运行等待时间），因此您的应用暂时不显示任何内容。请在 `floor.waitUntil` 到达时或下次返回应用时再次调用 `NativeUpdate.updateFloorStatus()`；它不会发出请求。
2. 之后的每次冷启动都会显示您的提示以及剩余的启动次数。返回应用不计为一次启动。
3. 到第三次这样的启动时（可设置为 1 到 50 次），设备会向 Native Update 发送一份未达标报告，附带更新日志。在拦截模式下，您的应用从此显示拦截界面；在默认的观察模式下，提示会保留。
4. 达到最低版本的设备会发送一次恢复信号。

提示和拦截界面属于您的应用，使用您的文字：SDK 不绘制任何内容。“立即更新”会打开最低版本设置中的商店链接、其中提供的其他 HTTPS 链接，或本应用自己的 Play 或 App Store 页面。离线时不计启动次数，也不发送报告；设备沿用上次读取到的最低版本。报告包含版本、操作系统、设备型号、网络类型和更新日志，使用 SDK 生成的随机安装 ID，不含任何个人信息。`checkUpdateFloor(trigger, storeUpdate: false)` 或 `otaUpdate: false` 会跳过相应的自行更新步骤。

更多信息：[设置最低版本](/how-to/set-an-update-floor)。

## 提供的保障

- **完整性：**只有 SHA-256 校验和及 RSA-SHA256 签名均验证成功，才会使用更新包；每次冷启动重新检查。
- **安全：**解压时拒绝逃出目标目录的条目（Zip-Slip），以及超出体积限制的内容。
- **回滚：**新包连续两次冷启动未达到 `notifyAppReady()` 时回滚，且不再提供给该设备。
- **新二进制文件：**商店或侧载更新会停用旧构建的包；启用代码更新时，安装任何 APK 都会停用旧包。
- **差量下载（1.2.0+）：**设备当前版本仍保存在服务器时，会下载较小的 `NUDELTA/1` 补丁，用当前包重建新包，再按完整下载的方式验证；出现问题时回退到完整下载。

## Play 应用内更新和评价

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

从 Google Play 之外安装的构建会返回 `PlayUpdateOutcome.notPlayInstall`；应将这些用户引导到您自己的下载页面。
