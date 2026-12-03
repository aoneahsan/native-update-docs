---
sidebar_position: 1
title: Android 向け導入ガイド
description: Android の Capacitor アプリへ native-update を導入するための権限、マニフェスト、WorkManager、Play Core、R8、署名、Play Console の確認事項。
keywords: [native-update Android, Capacitor Android OTA, WorkManager, Play Core アプリ内更新, ProGuard]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Android 向け導入ガイド

`native-update` の Android 実装は Kotlin 製の Capacitor プラグインです。通常の Capacitor ブリッジから使えますが、バックグラウンド更新、ストア経由のアプリ内更新、アプリ内レビューには、ホストアプリ側の設定も必要です。このページでは Android プロジェクトで追加・確認する項目を順に説明します。新しい Capacitor アプリでの初回導入は約 30 分を見込んでください。

作業は SDK と権限、バックグラウンド更新用のマニフェスト、Play Core の依存関係、リリースビルドの R8 と署名に分かれます。

## Capacitor と Android Gradle のバージョン

プラグインの `android/build.gradle` は最小 SDK を 26、コンパイル SDK を 37、AGP を 9.4.1 に設定します。Kotlin は AGP から提供されます。アプリ内更新には Play Core 2.1.0、アプリ内レビューには Play Review 2.0.2 を使います。ホストアプリのターゲット SDK はアプリ側で管理し、現在の Play の要件に合わせてください。

v5 は Capacitor 9 のみをサポートします。ホストアプリやほかのプラグインで Capacitor のメジャー版が混ざると、ビルド時に `Duplicate class` が出ることがあります。`@capacitor/core`、`@capacitor/android`、`@capacitor/cli` のメジャー版を揃えてください。

## 必要な権限

プラグインの `android/src/main/AndroidManifest.xml` は六つの権限を宣言し、ビルド時にホストアプリのマニフェストへ統合されます。Play Console で確認されるため、用途を把握してください。最初の二つは常に必要で、残りの四つはバックグラウンド更新を有効にする場合に使います。

`INTERNET` と `ACCESS_NETWORK_STATE` は、インストール時に利用者への確認なしで許可される通常権限です。前者は HTTPS による更新確認とダウンロード、後者はバックグラウンドワーカーの通信状態確認に使います。

`WAKE_LOCK` は WorkManager のジョブ、`FOREGROUND_SERVICE` は使用時のフォアグラウンドサービスを支えます。Android 13（API 33）以降で更新ありの通知を表示するには `POST_NOTIFICATIONS` が必要です。ワーカーが行うのは更新の有無の確認で、バンドルのダウンロードではありません。`RECEIVE_BOOT_COMPLETED` により、再起動後に WorkManager が予約ジョブを復元できます。

バックグラウンド更新を使わず、フォアグラウンドから `sync()` を呼ぶだけなら、ホストアプリのマニフェストで `tools:node="remove"` を使い、後の四つの権限を取り除けます。取り除いてもフォアグラウンドの確認は動きます。

```xml
<!-- android/app/src/main/AndroidManifest.xml — only if NOT using background updates -->
<uses-permission
    android:name="android.permission.WAKE_LOCK"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.FOREGROUND_SERVICE"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.POST_NOTIFICATIONS"
    tools:node="remove" />
<uses-permission
    android:name="android.permission.RECEIVE_BOOT_COMPLETED"
    tools:node="remove" />
```

`<manifest>` のルートにまだなければ `xmlns:tools="http://schemas.android.com/tools"` を追加してください。

## バックグラウンド更新のマニフェスト設定

バックグラウンド更新を使う場合は、ホストアプリの `<application>` 内に次の二つを記述します。WorkManager のフォアグラウンドサービス契約に関わるため、プラグイン側から自動統合できません。ひな形は `android/manifest-additions.xml` にあります。これらがないと、バックグラウンド更新が `ServiceNotFoundException` で失敗したり、通知の操作ボタンが反応しなかったりします。

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->

<!-- WorkManager foreground service for background updates -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Broadcast receiver for notification action buttons -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

`tools:node="merge"` は、同じサービスをすでに宣言している場合に属性を統合する指定です。`android:exported="false"` は、アプリ外部から呼ばれる必要のない受信者に適しています。この受信者はプラグイン自身のインテントを処理します。

## WorkManager の制約

`enableBackgroundUpdates()` は WorkManager の `PeriodicWorkRequest` を予約します。`BackgroundUpdateConfig` から三つの条件を設定します。

`requireWifi`（既定 `false`）を有効にすると `NetworkType.UNMETERED` を使い、従量制でない接続で確認します。`false` では `NetworkType.CONNECTED` を使い、従量制のモバイル通信も含まれます。現在のワーカーは更新の有無だけを確認し、バンドルはダウンロードしません。従量制通信を避けたい場合は `true` にしてください。

`respectBatteryOptimization`（既定 `true`）は WorkManager の `setRequiresBatteryNotLow(true)` に対応します。電池残量が少ないかどうかは OS が判断し、プラグインは固定の割合を強制しません。

`minimumBatteryLevel` と充電条件は、現在のワーカーでは適用されません。配信の条件として頼らないでください。

Doze Mode と App Standby Buckets によって、利用の少ないアプリのジョブが数時間以上遅れる場合があります。`PeriodicWorkRequest` の最短間隔は 15 分で、これより短い `checkInterval` を指定してもプラグインが下限を適用します。詳細は[バックグラウンド更新の概要](/reference/sdk/background-update/overview)を参照してください。

## Play Core：アプリ内更新とレビュー

プラグインは `android/build.gradle` で Google Play App Update 2.1.0 と Play Review 2.0.2 を使用します。ホストビルド側で版を上書きすることもできます。依存パッケージはプラグインから導入されます。Play が管理するアプリ内更新には Play 経由でインストールしたアプリが必要です。サイドロードした APK には別の更新経路を用意してください。

レビュー画面を表示するかどうかは Google が決め、実際に表示されたかは分かりません。`requestReview()` の成功はプラットフォーム呼び出しの完了を意味し、利用者が画面を見た証拠ではありません。プラグイン側の制限は[アプリレビューの概要](/reference/sdk/app-review/overview)を参照してください。

開発時は Play Console の内部テストトラックからアプリをインストールして試します。レビューとアプリ更新 API を本番以外のストア経路で確認できます。

## ネットワークセキュリティ設定

更新エンドポイントとバンドル URL には HTTPS が必要です。CLI の `server start` はローカルのバンドル確認用サーバーで、v5 の端末向け更新バックエンドではありません。Android で平文通信の例外を追加しても、v5 の更新確認ルートは生まれず、プラグインが HTTP を受け入れるようにもなりません。端末テストにはホスト型サービス、または [API 契約](/backend/api-contract)を実装した HTTPS サーバーを使ってください。

[証明書ピンニング](/reference/sdk/security/certificate-pinning)を使うと、HTTPS に加えて設定した公開鍵を照合できます。

## ProGuard / R8 の規則

プラグインには `android/proguard-rules.pro` があり、ホストアプリで R8 による縮小を有効にすると適用されます。プラグインの公開クラス（`com.aoneahsan.nativeupdate.**`）、ALPN のためにリフレクションを使う OkHttp の内部クラス、Play Core（`com.google.android.play.**`）、AndroidX Security Crypto（`androidx.security.crypto.**`）を保持します。

必要なクラスが除去されると、次のようなエラーが出ます。

`NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager` — プラグインのクラスが消えています。`getDefaultProguardFile('proguard-android-optimize.txt')` を使用し、ライブラリの consumer rules が取り込まれることと、独自の規則で上書きしていないことを確認してください。

OkHttp や Conscrypt に関する `UnsatisfiedLinkError` — OkHttp のリフレクション対象が除去された可能性があります。統合後の設定に含まれていなければ `-keep class okhttp3.internal.publicsuffix.PublicSuffixDatabase` を追加してください。

Play Core での `NoSuchMethodError` — 必要なメソッドが除去された可能性があります。プラグインの `-keep class com.google.android.play.** { *; }` が統合されていることを確認してください。

リリースビルドの例です。

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## 署名の設定

In-App Update API を使うには、ホストアプリを Google Play App Signing で署名する必要があります。初めて内部テストに AAB をアップロードするときに Play Console で「Use Play App Signing」を有効にします。以後の署名は Play が扱います。

OTA 更新のバンドル署名検証は、Android の APK 署名とは別です。OTA では ZIP に対する RSA-SHA256 署名（`npx native-update bundle sign` で作成）を使い、アプリの `native-update.config.js` に含まれる公開鍵で検証します。[セキュリティ概要](/reference/sdk/security/overview)を参照してください。

## Play Console で注意すること

**申告していない機密権限。** プラグイン側で統合される権限は `INTERNET` や `WAKE_LOCK` などです。しかし、ほかの Capacitor プラグインが、使っていない `CAMERA`、`RECORD_AUDIO`、`ACCESS_FINE_LOCATION` を統合することがあります。アップロード前に `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` を確認してください。機密権限があれば、プライバシーポリシー、データセーフティ、実行時の許可 UI を整える必要があります。

**通知の宣言。** バックグラウンドワーカーは更新の有無を確認するだけで、バンドルのダウンロードも「Downloading update」の常時表示通知も行いません。更新ありの通知を設定した場合は、対象 Android 版に必要な通知権限を宣言し、許可を求めてください。提出前に統合後のマニフェストと実際の通知動作を確認します。

## 画面端とジェスチャー領域

Android 15（API 35）では画面端まで表示するレイアウトとジェスチャーナビゲーションが標準になります。プラグインはシステム通知 UI を使うため、プラグイン自体に画面端の対応は不要です。ホストアプリの UI は WindowInsets を正しく扱ってください。Capacitor 9 の移行ガイドも参照してください。

## Android での動作確認

導入後に次を実行します。

```bash
yarn build                    # Build your web app
npx cap sync android          # Sync into android/
npx cap open android          # Open in Android Studio
```

端末またはエミュレーターで確認してください。

アプリ起動時の `NativeUpdate.sync()` が結果を返すか確認します。更新がなければ `available: false` でも構いません。`adb logcat | grep native-update` でプラグインのログを調べます。ログがなければ、JS からネイティブ側へ到達していない可能性があります。

描画成功後の `NativeUpdate.notifyAppReady()` は、実行中のバンドルを確認します。呼ばずにコールドスタートが繰り返し失敗すると、ロールバックが起きる場合があります。

バックグラウンド更新は、プラグインを初期化して `NativeUpdate.enableBackgroundUpdates(config)` を呼び、`NativeUpdate.triggerBackgroundCheck()` で一回限りのワーカーを直ちにキューへ入れて確認します。返される Promise はキューへの登録を示すため、ワーカーのログや更新あり通知を別途確認してください。OS のスケジュール自体を試す場合は、アプリを通常の方法で離れて端末上の定期ワーカーを観察します。強制停止は定期処理の確認方法として信頼できません。

## 次に読むもの

- [iOS 向け導入ガイド](./ios) — iOS での設定。
- [バックグラウンド更新の設定](/reference/sdk/background-update/config) — 条件の詳細。
- 初回ビルド後、統合済みの `AndroidManifest.xml` にほかのプラグインから予期しない権限が入っていないか確認してください。

## 管理者

[Native Update チーム](/about)が `native-update` とこのページを管理しています。
