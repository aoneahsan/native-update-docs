---
sidebar_position: 3
title: Flutter
description: pub.devのnative_updateパッケージを使うFlutterアプリ向け。署名付きアセットのOTA更新とロールバック、サイドロードしたAndroidビルドのDartコード更新、Google Playのアプリ内更新とレビューに対応します。
keywords: [Flutter OTA, Flutterアセット更新, Flutterコードプッシュ, Flutter Dartコード更新, Flutterアプリ内更新, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update)を使うと、Capacitorプラグインと同じアカウント、ライセンス、ダッシュボードでFlutterアプリを更新できます。

**更新できるもの：** すべてのインストールで、アプリが読み込む画像、JSON設定、文言などをZIPにまとめた*アセットバンドル*です。1.1.0以降は、Google Play以外で配布するアプリのDartコードも更新できます（[後述](#dart-code-updates-sideloaded-android-builds)）。Google Playからインストールしたビルドはコード更新を要求しません。

| パッケージ | `native_update` |
|---|---|
| バージョン | 1.2.0 |
| Android | minSdk 26。全面的に対応 |
| iOS | 16.0。アセット更新、ロールバック、差分ダウンロード、最低バージョン、アプリ内レビューに対応。Dartコードの更新はAndroidのみです。Flutter の iOS 対応は 1.4.0 に入っていますが、まだ pub.dev には公開されていません。 |

## インストール

```yaml
dependencies:
  native_update: ^1.2.0
```

Androidアプリの`minSdk`を26以上に設定してください。INTERNET権限はプラグイン自身が宣言します。

## 起動する

更新されたファイルを画面が読み込む前に、`main()`で`init`を呼び出します。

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

最初の画面が正常に動いたら、起動のたびに呼び出します。

```dart
await NativeUpdate.notifyAppReady();
```

## 更新されたファイルを読む

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()`は更新されたファイルを返します。有効なバンドルにそのファイルがなければ`null`を返すため、その場合はアプリに組み込まれたアセットを使います。

## 更新を確認してダウンロードする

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

`download(info, activation: Activation.now)`を使うと、すぐに切り替わります。

## バンドルを公開する

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Dartコード更新（サイドロードしたAndroidビルド） {#dart-code-updates-sideloaded-android-builds}

Playではアプリがコードをダウンロードすることを認めていません。そのため、直接ダウンロードするAPK、企業内配信、テストグループなど、自分で配布するアプリに限ります。Google Playからインストールしたビルドは、設定がオンでもコードパッチを要求・読み込みません。iOSも対象外です。

1. `MainActivity`を`NativeUpdateFlutterActivity`から継承させます。`local_auth`などで`FlutterFragmentActivity`が必要なら`NativeUpdateFlutterFragmentActivity`を使います。Flutterエンジンの起動前に実行するDartコードを選ぶため、不正なパッチによってアプリが起動できなくなることを防げます。
2. `android/app/src/main/AndroidManifest.xml`の`<application>`内に設定を置きます。

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. `main()`では`init(...)`の代わりに`await NativeUpdate.initFromManifest();`を呼び出します。アセットバンドルと同じく、アプリが起動したら`notifyAppReady()`を呼び出します。

新しいDartコードを配信するには、インストール済みアプリと同じFlutterバージョンでリリースAPKをビルドしてから実行します。

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

動作の要点は次のとおりです。

- **パッチごとに1つのエンジン。** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md)はAPKの`libflutter.so`のSHA-256を`patch.zip.runtime-keys`へ記録します。サーバーは同じエンジンを使う端末だけにパッチを提示し、ほかには`RUNTIME_MISMATCH`を返します。Flutterのアップグレード後は先に新しいAPKを公開してください。
- **差分ではなくプログラム全体。** パッチにはコンパイル済みDartコードがすべて含まれます。どのAPKのインストールでも、`versionCode`と`versionName`が同じ場合も、以前のパッチは使われなくなります。パッチは元になったAPKより長く残りません。
- **アセットバンドルと同じ検証。** エンジン起動前にSHA-256とRSA-SHA256を検証し、`notifyAppReady()`が呼ばれない起動が2回続くと戻します。失敗したバージョンをその端末に再提示しません。
- `NativeUpdate.codeUpdatesActive()`で、現在実行中のDartコードがパッチ由来かどうかを確認できます。

## 最低バージョン {#update-floor}

最低バージョンの機能は 1.4.0 に入っていますが、まだ pub.dev には公開されていません。以下のコードはそのバージョン用です。

Native Update でアプリの最低バージョンを設定します。それより古いバージョンの端末は、まず自身の更新を試し、次に利用者へ知らせ、ブロックモードでは全画面のブロック表示で停止します。Android でも iOS でも同じように動作します。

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

最低バージョンを下回ると、次のように動作します。

1. 端末がまず自身を更新します。Android では Play の即時更新を実行し、続いて次回の起動用に署名済みバンドルを用意します。この初回の実行では、判定が最大 10 分間 `wait` になります（最低バージョンに設定した初回の待ち時間）。その間、アプリはまだ何も表示しません。`floor.waitUntil` の時刻か、次にアプリへ戻ったときに、もう一度 `NativeUpdate.updateFloorStatus()` を呼び出してください。リクエストは送信されません。
2. その後のコールドスタートごとに、残りの起動回数とともにお知らせを表示します。アプリに戻っただけでは起動として数えません。
3. そのうち 3 回目の起動で（1～50 回の範囲で設定できます）、端末は更新ログを付けたレポートを Native Update へ 1 回送信します。ブロックモードでは、以後アプリがブロック画面を表示します。既定の監視モードでは、お知らせの表示が続きます。
4. 最低バージョンに達した端末は、復帰の通知を 1 回送信します。

お知らせとブロック画面は、アプリ自身の言葉で作るアプリの画面です。SDK は何も描画しません。「今すぐ更新」は、最低バージョンに設定したストアのリンク、そこに設定した別の HTTPS リンク、またはこのアプリの Play か App Store の掲載ページを開きます。オフラインでは起動を数えず、レポートも送信しません。端末は最後に読み取った最低バージョンに従います。レポートには、バージョン、OS、端末のモデル、ネットワークの種類、更新ログが、SDK の作るランダムなインストール ID とともに含まれます。個人情報は含まれません。`checkUpdateFloor(trigger, storeUpdate: false)` または `otaUpdate: false` を指定すると、自己更新のうち該当する手順を省きます。

詳しくは[最低バージョンを設定する](/how-to/set-an-update-floor)をご覧ください。

## 保証される動作

- **整合性：** SHA-256が一致し、RSA-SHA256署名を検証できたバンドルだけを使います。コールドスタートごとに両方を再確認します。
- **安全性：** 展開時には、フォルダー外へ出る項目（Zip-Slip）とサイズ上限を超える項目を拒否します。
- **ロールバック：** 新しいバンドルが2回のコールドスタートの間に`notifyAppReady()`へ到達しなければ元に戻し、その端末には失敗したバンドルを再提示しません。
- **新しいバイナリ：** ストアまたはサイドロードでの更新後は、古いビルド向けのバンドルを使いません。コード更新がオンなら、どのAPKのインストールでも以前のバンドルを退けます。
- **差分ダウンロード（1.2.0以降）：** 現在のバージョンがサーバーに残っていれば、小さな`NUDELTA/1`パッチから新しいバンドルを再構築し、完全なダウンロードと同じ検証を行います。問題があれば完全なダウンロードに切り替わります。

## Playのアプリ内更新とレビュー

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Google Play以外からインストールしたビルドには`PlayUpdateOutcome.notPlayInstall`が返ります。その利用者には独自のダウンロードページを案内してください。
