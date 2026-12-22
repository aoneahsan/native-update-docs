---
sidebar_position: 2
title: React Native
description: native-update-react-nativeを使うReact Native 0.80以降のアプリ向け。署名付きJavaScriptバンドルのOTA更新、ロールバック、Google Playのアプリ内更新とレビューに対応します。
keywords: [React Native OTA, React Native CodePushの代替, React Nativeバンドル更新, Hermes OTA更新, native-update-react-native]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# React Native

`native-update-react-native`は、Capacitorプラグインと同じアカウント、ライセンス、ダッシュボードで、React NativeアプリのJavaScriptバンドルをOTA更新します。

| パッケージ | `native-update-react-native` |
|---|---|
| バージョン | 1.4.0 |
| React Native | 0.80以降、New Architecture（TurboModule） |
| Android | minSdk 26 |
| iOS | 16.0（CocoaPods経由） |

## インストール

```bash
yarn add native-update-react-native
```

SDKはReactの読み込み前にネイティブ側で起動します。そのため、アプリを壊すバンドルでもロールバックできます。Reactホストに現在有効なOTAバンドルを指定します。

```kotlin
// android/app/src/main/java/.../MainApplication.kt
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

iOSではiOS 16が必要です。0.88のテンプレートは15.1から始まるため、`Podfile`の`platform :ios, '16.0'`と、XcodeでアプリターゲットのMinimum Deploymentsの両方を上げてください。`AppDelegate`でSDKを起動し、リリースビルドでは`bundleURL()`から有効なバンドルを返してから、`pod install`を実行します：

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
}
```

## JavaScriptから使う

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

すぐに適用する更新では、`download(info, 'now')`の後に`restart()`を呼び出すと、新しいバンドルでアプリが再起動します。利用者が再起動を予期している場合だけ行ってください。

## バンドルを公開する

通常のリリースビルドと同じ方法でバンドルを作り、Hermesのバイトコードにコンパイルしてからフォルダーを配信します。

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

`--min-native`には、そのバンドルを作成したアプリのバージョンを指定します。JavaScriptバンドルが呼び出せるのは、そのバイナリに含まれるネイティブモジュールだけです。ネイティブコードを追加・変更するリリースはストアから公開してください。

iOSでは`--platform ios --bundle-output out/main.jsbundle`でバンドルを作り、`node_modules/hermes-compiler/hermesc/osx-bin/hermesc`でコンパイルします。Hermesバンドルはビルドしたプラットフォームでしか動かないため、`--platform android`と`--platform ios`のように、それぞれのプラットフォームを指定してデプロイしてください。端末に提供されるのは、そのプラットフォーム用のバンドルか、すべてを対象にデプロイしたバンドルだけです。すでにプラットフォームごとに別のNative Updateアプリを使っている場合も、そのまま動作します。

## 最低バージョン {#update-floor}

Native Update でアプリの最低バージョンを設定します。それより古いバージョンの端末は、まず自身の更新を試し、次に利用者へ知らせ、ブロックモードでは全画面のブロック表示で停止します。

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

最低バージョンを下回ると、次のように動作します。

1. 端末がまず自身を更新します。Android では Play の即時更新を実行し、続いて次回の起動用に署名済みバンドルを用意します。この初回の実行では、判定が最大 10 分間 `'wait'` になります（最低バージョンに設定した初回の待ち時間）。その間、アプリはまだ何も表示しません。`floor.waitUntil` の時刻か、次にアプリへ戻ったときに、もう一度 `NativeUpdate.updateFloorStatus()` を呼び出してください。リクエストは送信されません。
2. その後のコールドスタートごとに、残りの起動回数とともにお知らせを表示します。アプリに戻っただけでは起動として数えません。`restart()` による再起動も数えません（iOS では同じプロセス内で React を再読み込みします）。
3. そのうち 3 回目の起動で（1～50 回の範囲で設定できます）、端末は更新ログを付けたレポートを Native Update へ 1 回送信します。ブロックモードでは、以後アプリがブロック画面を表示します。既定の監視モードでは、お知らせの表示が続きます。
4. 最低バージョンに達した端末は、復帰の通知を 1 回送信します。

お知らせとブロック画面は、アプリ自身の言葉で作るアプリの画面です。SDK は何も描画しません。「今すぐ更新」は、最低バージョンに設定したストアのリンク、そこに設定した別の HTTPS リンク、またはこのアプリの Play か App Store の掲載ページを開きます。オフラインでは起動を数えず、レポートも送信しません。端末は最後に読み取った最低バージョンに従います。レポートには、バージョン、OS、端末のモデル、ネットワークの種類、更新ログが、SDK の作るランダムなインストール ID とともに含まれます。個人情報は含まれません。`checkUpdateFloor(trigger, { storeUpdate: false })` または `{ otaUpdate: false }` を指定すると、自己更新のうち該当する手順を省きます。

詳しくは[最低バージョンを設定する](/how-to/set-an-update-floor)をご覧ください。

## 保証される動作

- **整合性：** SHA-256が一致し、RSA-SHA256署名を検証できたバンドルだけが実行されます。Reactの読み込み前に、コールドスタートごとに両方を再確認します。
- **ロールバック：** 新しいバンドルが2回のコールドスタートの間に`notifyAppReady()`へ到達しなければ、前のバンドルへ戻します。その端末には失敗したバンドルを再提示しません。
- **新しいバイナリ：** ストア更新後は、古いビルド向けのバンドルを使いません。
- **ペイロードの安全性：** サーバーがReact Nativeアプリに提示するのはJavaScriptバンドルだけで、ネイティブアセット一式は提示しません。
- **差分ダウンロード（1.2.0以降）：** 端末の現在のバージョンがサーバーに残っていれば、小さな`NUDELTA/1`パッチをダウンロードして現在のバンドルから新しいものを再構築します。その後、完全なダウンロードと同じ検証を行います。問題があれば完全なダウンロードに切り替わります。

## Playのアプリ内更新とレビュー

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
