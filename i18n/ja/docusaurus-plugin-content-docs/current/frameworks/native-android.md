---
sidebar_position: 1
title: Androidネイティブ（KotlinとJava）
description: com.aoneahsan:native-update-androidを使うKotlin・JavaのAndroidアプリ向け。署名付きアセットのOTA更新、Google Playのアプリ内更新、アプリ内レビューに対応します。
keywords: [AndroidネイティブOTA, Kotlinアセット更新, Androidアプリ内更新ライブラリ, Playアプリ内レビューKotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# Androidネイティブ（KotlinとJava）

`com.aoneahsan:native-update-android`は、KotlinまたはJavaで書かれたAndroidアプリにNative Updateを導入します。Capacitorプラグインと同じアカウント、ライセンス、ダッシュボードを使います。

**更新できるもの：** アプリが読み込む画像、JSON設定、文言などをZIPにまとめた*アセットバンドル*です。コードは含まれません。Google Playはネイティブアプリによるコードのダウンロードを認めておらず、サーバーもネイティブアプリへコードバンドルを提示しません。コードの変更はストア向けリリースとして公開し、ライブラリのPlayアプリ内更新機能で利用者に案内してください。

| パッケージ | `com.aoneahsan:native-update-android` |
|---|---|
| バージョン | 1.2.0 |
| Android | minSdk 26、API 36を使ってコンパイル、Java 21 |
| 依存パッケージ | kotlinx-coroutines、androidx.activity、Playのapp-updateとreview。HTTPライブラリは不要 |

## インストール

ライブラリはGitHub Packagesにあり、読み取りにもGitHubトークンが必要です。`read:packages`だけを付けたトークンを作り、リポジトリへ入れないでください。`~/.gradle/gradle.properties`または環境変数に保管します。

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.2.0")
}
```

## 起動する

画面が更新ファイルを読み込む前に、`Application.onCreate`で`init`を呼び出します。コールドスタート時の整合性、ロールバック、新しいバイナリの確認もここで行われます。

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,          // the app's nu_app_ key
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY, // verifies every bundle
            ).build(),
        )
    }
}
```

最初の画面が正常に動いたら、起動のたびに呼び出します。

```kotlin
NativeUpdate.notifyAppReady()
```

## 更新されたファイルを読む

APK内のアセットと同じパスをバンドルに置きます。ZIP内の`config/flags.json`が`assets/config/flags.json`を置き換えます。`file()`は更新されたファイルを返し、有効なバンドルに含まれなければ`null`を返します。

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## 更新を確認してダウンロードする

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // used from the next cold start
        is UpdateCheckResult.NativeUpdateRequired -> Unit // ask for a store update
        else -> Unit
    }
}
```

`download(info, Activation.NOW)`を使うと、すぐに切り替わります。既定の`NEXT_START`では、表示中の画面の下にあるファイルは変わりません。Javaからはすべての呼び出しを`@JvmStatic`で利用でき、`checkForUpdateAsync`と`downloadAsync`のコールバックはメインスレッドで実行されます。

## バンドルを公開する

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets`はZIPがファイル一式であることを示します。CapacitorやReact Nativeアプリには提示されず、このライブラリにもウェブバンドルは提示されません。

## 保証される動作

- **整合性：** SHA-256が一致し、公開鍵でRSA-SHA256署名を検証できたバンドルだけを使います。コールドスタートごとに両方を再確認します。署名を無効にできるのはデバッグ可能なビルドだけです。
- **安全性：** 展開時にはフォルダー外へ出る項目（Zip-Slip）や、サイズ上限を超える項目（既定ではダウンロード100 MB、展開後300 MB）を拒否します。
- **ロールバック：** 新しいバンドルが2回のコールドスタートの間に`notifyAppReady()`へ到達しなければ元に戻し、その端末には失敗したバンドルを再提示しません。
- **新しいバイナリ：** ストアまたはサイドロードでの更新後は、古いビルド向けのバンドルを使いません。
- **ディスク：** 正常な起動後には、有効なバンドル、ロールバック先、準備中のダウンロードだけを残します。
- **差分ダウンロード（1.2.0以降）：** 現在のバージョンがサーバーに残っていれば、小さな`NUDELTA/1`パッチから新しいバンドルを再構築し、完全なダウンロードと同じ検証を行います。問題があれば完全なダウンロードに切り替わります。

## Playのアプリ内更新とレビュー

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

提供するのは即時更新フローだけです。柔軟な更新フローではダウンロード完了時にアプリが再起動するためです。Google Play以外からインストールしたビルドには`NOT_PLAY_INSTALL`が返ります。その利用者には独自のダウンロードページを案内してください。

## エラーコード

`NativeUpdateException.code`で`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED`を受け取ります。メッセージにファイルパスやキーは含まれません。
