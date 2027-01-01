---
title: AI 開発エージェント向け統合ガイド
description: AI 開発エージェントが native-update を組み込む際に使うクイックリファレンス。
sidebar_position: 9
mdx:
  format: md
---


AI 開発エージェント（Claude Code、Cursor、Copilot など）が Capacitor プロジェクトに native-update を組み込むためのクイックリファレンスです。

## インストール

```bash
yarn add native-update
```

## 主な機能

Native Update には主に五つの機能があります。
1. **ライブ更新（OTA）** — ストアの審査を待たずに JS/HTML/CSS の更新を配信します。
2. **アプリ更新** — Google Play や App Store でのネイティブアプリ更新を管理します。
3. **アプリレビュー** — アプリ内でレビューを依頼します。
4. **バックグラウンド更新** — ネイティブ側で更新の有無を確認し、必要に応じて通知します。
5. **最低バージョン（Update Floor）** — 各プラットフォームが受け入れる最も古いバージョンです。下回るとアプリは自身を更新し、次にお知らせを、ブロックモードでは全画面のブロックを表示します。

## クイックスタート

### 基本設定

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // ダッシュボード発行の UUID。ネイティブのパッケージ ID とは別
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### ライブ更新（OTA）

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### ストアのアプリ更新

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

### アプリレビュー

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### 最低バージョン（第 3 層）

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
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

最低バージョンは、サーバー上でアプリとプラットフォームごとに設定します（`npx native-update floor set <app> --platform android --min-version 1.16.0`）。Web には常に `allow` が返ります。下回った場合、プラグインは Play の即時更新と OTA の確認を自ら実行し、初回は最大 `firstRunWaitMinutes`（10）分待ってから、`startsLeft` とともに `notice` を報告します。数えた起動が `graceStarts`（3）回に達すると、`mode: 'block'` では `block` を報告します。Tauri のウィンドウやブラウザー拡張機能では、`native-update/update-floor` から `createUpdateFloor` を読み込み（Capacitor は読み込みません）、`tauriUpdateStep` / `extensionUpdateStep` と組み合わせます。拡張機能は起動回数の代わりに `extensionGraceDays`（7）日を数えます。通信形式は `docs/protocol/CLIENT-PROTOCOL.md` の第 6 節にあります。

**表示する内容**。`opensLeft` は、ブロックされるまでにアプリをあと何回開けるかです。ブロックしない observe モードでは `null` なので、更新が必要なことだけを伝え、回数は示しません。`startsLeft` は observe モードでも数えられ、最後の 1 回がブロックされる起動です。拡張機能では、`mode` が `block` のときだけ `daysLeft` を示します。

**拡張機能と Tauri のウィンドウ**。[`native-update-client`](https://www.npmjs.com/package/native-update-client)（`/tauri` または `/extension`）をインストールします。適切なタイミングで確認し、表示する内容を渡します。このパッケージから自分で制御する場合は、自分のページを 3 番目の引数に渡します：`extensionUpdateNow(browser.runtime, openUrl, listingUrl)` または `tauriUpdateNow(updater, openUrl, downloadUrl)`。サーバーにストアのリンクがないときに開きます。どちらもなければ、Update Now で開くものがありません。

## API リファレンス

### ライブ更新のメソッド

| メソッド | 説明 | 戻り値 |
|--------|-------------|---------|
| `sync(options?)` | Android と iOS で更新を確認。ダウンロードと適用には明示的なメソッドを使います | `Promise<SyncResult>` |
| `download(options)` | 指定したバージョンをダウンロード | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | バンドルをアプリの使用バンドルに設定。`'now'`（既定）は直ちに切り替え、`'next-start'`（4.4.5 以降）は次回のコールドスタートまで待ちます | `Promise<void>` |
| `reload()` | 現在のバンドルでアプリを再読み込み | `Promise<void>` |
| `reset()` | 元のバンドルに戻す | `Promise<void>` |
| `current()` | 現在のバンドル情報を取得 | `Promise<BundleInfo>` |
| `list()` | ダウンロード済みバンドルを一覧表示 | `Promise<BundleInfo[]>` |
| `delete(options)` | バンドルを削除 | `Promise<void>` |
| `notifyAppReady()` | 更新が安定して動作していることを通知 | `Promise<void>` |
| `getLatest()` | 最新バージョンを確認 | `Promise<LatestVersion>` |
| `setChannel(channel)` | 更新チャネルを切り替え | `Promise<void>` |
| `setUpdateUrl(url)` | 非推奨の無処理メソッド。`reset()` 後に再初期化してください | `Promise<void>` |

### アプリ更新のメソッド

| メソッド | 説明 | 戻り値 |
|--------|-------------|---------|
| `getAppUpdateInfo()` | ストアの更新情報を取得 | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | 即時更新を実行 | `Promise<void>` |
| `startFlexibleUpdate()` | バックグラウンドでダウンロードを開始 | `Promise<void>` |
| `completeFlexibleUpdate()` | ダウンロード済みの更新をインストール | `Promise<void>` |
| `openAppStore(options?)` | ストアのアプリページを開く | `Promise<void>` |

### アプリレビューのメソッド

| メソッド | 説明 | 戻り値 |
|--------|-------------|---------|
| `requestReview()` | アプリ内レビューを依頼 | `Promise<ReviewResult>` |
| `canRequestReview()` | レビューを依頼できるか確認 | `Promise<CanRequestReviewResult>` |

### 最低バージョンのメソッド

| メソッド | 説明 | 戻り値 |
|--------|-------------|---------|
| `checkUpdateFloor({ trigger })` | 最低バージョンを読み取って判定。`trigger` は `cold-start` または `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | 直近の判定（リクエストなし） | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | 次の起動までお知らせを非表示（ブロック画面は対象外） | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | 更新用のストアページを開く | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | 保存した最低バージョンの状態を消去（テスト用） | `Promise<void>` |

## 設定オプション

`configure()` は、機能ごとに任意のセクションを持つ入れ子の `UpdateConfig` を受け取ります。

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // 互換性のためのフィールド。単位はミリ秒で、ネイティブの確認を予約しません
}
```

各セクションの全フィールドは `src/definitions.ts` または[設定ガイド](https://docs.nativeupdate.com/reference/sdk/core/config/)を参照してください。

## イベントリスナー

利用できるイベントは次のとおりです。ペイロードの型は `src/definitions.ts` を参照してください。

| イベント | 発火するタイミング |
|-------|------------|
| `downloadProgress` | OTA バンドルのダウンロードが進むとき（`{ percent, bytesDownloaded, totalBytes, bundleId }`） |
| `updateStateChanged` | OTA バンドルの状態が変わるとき（pending → downloading → ready → active/failed） |
| `backgroundUpdateProgress` | バックグラウンド更新の処理段階が進むとき |
| `backgroundUpdateNotification` | バックグラウンド更新の通知が表示・タップされたとき |
| `appUpdateStateChanged` / `appUpdateProgress` | ネイティブアプリのストア更新状態・進捗が変わるとき |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | ストア更新の各段階で |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | ユーザーがアプリ更新通知を操作したとき |
| `updateFloorChanged` | 最低バージョンの判定が更新されたとき（`UpdateFloorStatus`：`verdict`、`opensLeft`、`startsLeft`、`daysLeft`、`noticeDismissed` など） |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## 更新チャネル

| チャネル | 一般的な用途 |
|---------|-------------|
| `development` | 内部ビルドとテスト用バンドル |
| `staging` | リリース前の検証 |
| `production` | 実際のユーザー |

チャネル名によって自動確認の間隔やインストール方針が決まることはありません。ネイティブアプリ側で `checkForUpdate()`、`downloadUpdate()`、`applyUpdate()` を呼び出すタイミングを決めます。

## バックエンドの要件

簡単に始めるには、[nativeupdate.com](https://nativeupdate.com) のホスト型バックエンドを使います。無料のダッシュボードでアプリを登録し、バンドルをアップロードして `serverUrl` と API キーを取得できます。自分でサーバーを運用する場合は、次の契約を実装する必要があります。詳しくは[サーバー要件](https://docs.nativeupdate.com/backend/overview/)を参照してください。

### GET {serverUrl}/v1/updates/check?channel={channel}

プラグインは `X-API-Key`、`X-Device-ID`、`X-Current-Version`、`X-Platform`（分かる場合は `X-App-Version` も）を送ります。ネイティブビルドはクライアント識別ヘッダー（`X-Android-Package`、`X-Android-Cert-Sha256`/`-Sha1`、`X-Ios-Bundle-Id`）も送ります。詳しくは以下の「API キーをクライアントに制限する」を参照してください。

更新がない場合は `available: false` を含む `200` を返します。更新がある場合も `200` を返し、以下を含めます。

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` はバンドル ZIP を返す HTTPS URL でなければなりません。

最低バージョンでは、同じキーで使う端末向けのルートが三つ加わります。`{"floor": {...}}` または `{"floor": null}` を返す `GET /v1/update-floor?platform=` と、`POST /v1/update-floor/reports`、`/v1/update-floor/recovered` です。これらのないサーバーでは、どのアプリも `allow` のままです。データ形式は `docs/protocol/CLIENT-PROTOCOL.md` の第 6 節にあります。

## API キーをクライアントに制限する

`nu_app_…` API キーはアプリ**内に含めて配布**する設計です。キーを隠すためだけに独自のバックエンドを用意する必要はありません。ダッシュボードの **Apps → API Keys → Restrictions** で、キーを利用できるクライアントを制限できます。

- **Web** — 許可するオリジン。`https://app.example.com` の完全一致、または `https://*.example.com` のワイルドカードを指定します。ブラウザーは `Origin` を送るため Web アプリから更新 API を直接呼べますが、ブラウザー以外のクライアントはこのヘッダーを偽装できます。`/v1/*` の CORS はブラウザーからの呼び出しを許し、キーごとの制限は通常のブラウザー利用を絞りますが、呼び出し元の身元証明にはなりません。
- **Android** — パッケージ名と署名証明書の SHA-256/SHA-1 で許可するアプリを指定します（`keytool -list -printcert`）。アップロード鍵と Play App Signing 証明書の両方を登録してください。
- **iOS** — バンドル識別子で許可するアプリを指定します。

制限の**ない**キーはどこからでも使えます（既定）。制限を満たさないクライアントには `403 { error: { code: "API_KEY_RESTRICTED", … } }` を返します。

ネイティブの更新確認では、プラグインが必要なヘッダーを自動で送ります。**独自の** fetch を使う場合は、先に識別情報を取得してヘッダーに付けます。

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**適用条件と限界:** Android/iOS の制限は **native-update 3.2.0 以降**でビルドしたアプリで有効です。古いビルドは識別情報を送らないため、Android/iOS の制限があると拒否されます。Web の制限はどのバージョンでも使えます。ネイティブの識別ヘッダーは**クライアントによる申告値**です。別サイトでの気軽なキー再利用やクォータの悪用を抑えますが、ヘッダーを再送する攻撃者を防ぐものではありません。ブラウザー内の `Origin` はブラウザーが制御しますが、外部では偽装できます。

## CLI ツール

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

生成したバンドルはダッシュボード、公開管理 API、または以下の `deploy` コマンドでアップロードします。

## 公開管理 API（アクセストークン）

ダッシュボードで行うアプリの作成と設定、API キーの発行と更新、署名鍵の管理、キーストアのバックアップ、バンドルのアップロードと公開、昇格、ロールアウトの調整は HTTP API からも行えます。CI、スクリプト、エージェントからアプリのライフサイクル全体を操作できます。

**トークンは二種類あり、互換性はありません。**

| トークン | 接頭辞 | 使用者 | 保管場所 |
|---|---|---|---|
| アプリ API キー | `nu_app_…` | アプリ内のプラグイン（`/api/v1/updates/check`） | アプリに含めて配布します。クライアント制限を設定してください |
| **アクセストークン** | `nu_pat_…` | **開発者、CI、エージェント**（`/api/public/v1/*`） | **サーバーまたは CI のシークレット専用。ブラウザーやリポジトリには置かないでください** |

アクセストークンはオリジン制限のないユーザー単位のシークレットです。手にした人は、そのトークンの対象アプリを管理できます。パスワードと同様に扱ってください。

**作成方法:** ダッシュボードの **Access Tokens** → *New token* を開きます。管理対象のアプリを選ぶか、**All apps** を有効にして、現在および将来所有するすべてのアプリを対象にします。削除権限（ビルド、アプリ、キー）は必要な場合だけ付与してください。そのページからいつでもトークンをコピーできます。

**アクセストークンはダッシュボード専用で管理します。** トークンの作成、更新、削除を行う API はありません。漏えいしたトークンから別のトークンを発行したり、権限範囲を広げたりはできません。`GET /token` は `all_apps` と対象アプリ一覧を返します。

### 認証

```
Authorization: Bearer nu_pat_…
```

ベース URL: `https://api.nativeupdate.com/api/public/v1`
通信層が `Authorization` を使っている場合は `X-Access-Token: nu_pat_…` も利用できます。

**最初に呼び出してください。** `GET /token` でエージェントは自身の対象と権限を確認でき、アプリ ID を推測する必要がなくなります。

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### エンドポイント

`{app}` には数値 ID またはサーバーが発行した UUID 形式の `app_id` を指定できます。アプリ作成時に渡す `com.example.app` のような逆ドメイン名は `bundle_id` であり、このパスの識別子には使えません。

| メソッド | パス | 内容 |
|---|---|---|
| GET | `/token` | トークンの内容、`all_apps`、管理対象アプリ |
| GET · POST | `/apps` | アプリ一覧・**アプリ作成**（スコープ付きトークンへ自動で紐付け） |
| GET · PATCH · DELETE | `/apps/{app}` | アプリの詳細・編集（名前、プラットフォーム、説明）・削除（`apps.delete` が必要、関連データも削除） |
| GET · POST | `/apps/{app}/api-keys` | 安全なフィールドでのキー一覧・キー発行（`plaintext_key` を一度返す。有効なキーは最大 3 個） |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | キーの詳細・削除（`keys.delete` が必要） |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | 新しいシークレット・平文の再表示（古いキーは 409 `PLAINTEXT_UNAVAILABLE`） |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | オリジン、Android、iOS の制限を設定。空の本文で制限解除 |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | 直ちに無効化・廃止予定にする |
| GET · POST | `/apps/{app}/signing-key` | 公開鍵とフィンガープリント（未設定なら `{configured:false}`）・作成（409 `SIGNING_KEY_EXISTS`） |
| POST | `/apps/{app}/signing-key/rotate` | ローテーション（鍵がなければ 409 `NO_ACTIVE_SIGNING_KEY`） |
| GET · POST · DELETE | `/apps/{app}/keystore` | バックアップのメタデータ・非公開 `.zip`（10 MB 以下）のアップロード・置換・削除 |
| GET | `/apps/{app}/keystore/download` | `.zip` をストリーミング（`application/zip`、公開 URL はなし） |
| GET | `/apps/{app}/builds` | ビルド一覧。`?channel=` と `?status=` で絞り込み |
| GET | `/apps/{app}/builds/{build}` | ビルドの詳細 |
| POST | `/apps/{app}/builds` | **バンドルをアップロード。キューに入り、202 を返す**（`mandatory` に対応） |
| PATCH | `/apps/{app}/builds/{build}` | `status`、`release_notes`、`mandatory` を設定（準備前のビルドを active にすると 422 `BUILD_NOT_READY`） |
| POST | `/apps/{app}/builds/{build}/promote` | 別チャネルにコピー（`target_channel`） |
| PATCH | `/apps/{app}/builds/{build}/rollout` | `rollout_percentage` を設定（0 は新規配信停止）、または `enabled` で一時停止・再開 |
| DELETE | `/apps/{app}/builds/{build}` | 削除。`builds.delete` 権限が必要 |
| GET · PUT | `/apps/{app}/update-floor` | 各プラットフォームの最低バージョンと更新できない端末 · 一つのプラットフォームを設定（`platform` と、`min_version`、`min_version_code`、`mode`、`first_run_wait_minutes`、`grace_starts`、`extension_grace_days`、`store_url` のいずれか。省略すると維持、`null` で消去） |
| GET | `/jobs/{jobId}` | キューに入った処理の状態 |

機械可読の仕様（OpenAPI 3.1）:
<https://docs.nativeupdate.com/openapi/public-api.json>

**エージェント向けの生 Markdown。** 公開 API、AI 統合、変更履歴のページは、フロントマターを除いた `/raw/<name>.md` でも提供され、<https://docs.nativeupdate.com/raw/manifest.json> から見つけられます。HTML をスクレイピングせずに API 実装へ利用できます。

### アップロード: まず 202、公開は処理完了後

バンドルの署名と保存には時間がかかるため、アップロードは**必ずキューに登録**されます。ジョブ ID を受け取り、ジョブが `completed` か `failed` になるまで読み取ってください。ジョブの応答には `live` ブロックがあり、サービスが各変化を知らせる場所を示すので、クライアントは一定間隔で読み取らずに待ち受けられます。

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**エージェントは `completed` を待ってください。** 202 は*受け付けた*ことを示し、*公開済み*ではありません。ジョブが `completed` を返すまでビルドは `processing` のままで、端末には見えません。`failed` なら `error` を読み取ってください。ビルドは公開されず、所有者へメールが送られます。`live` は Supabase Realtime Broadcast のチャネルです。公開可能キー `key` で `realtime:<topic>` に参加し、参加後にジョブを一度読み取り、`kind` が `jobs` の `signal` を受け取るたびにもう一度読み取ります。メッセージは合図にすぎず、答えはジョブを読み取った結果です。別アカウントのトークンや、シグナルを送らないサーバーでは `live` が `null` になります。その場合は間隔を広げながら（2 秒、4 秒…30 秒）読み取ってください。通常、処理は 1 分より短い時間で終わり、`npx native-update jobs status <id> --wait` がこれをすべて代わりに行います。

### 対応する CLI コマンド

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### エラー

エラーはすべて同じ形式を使います。

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| ステータス | コード | 意味 |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | トークンがない、形式が不正、不明、失効済み、期限切れ |
| 403 | `TOKEN_PERMISSION_DENIED` | オプトインの削除権限（`builds.delete` / `apps.delete` / `keys.delete`）がない。`details.required_permission` を参照 |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | 存在しない、**または**トークンの対象外。意図的に区別できません |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | 前提条件が競合するか満たされていません |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | リクエスト内容が拒否されました（バージョンを上げる、枠を空ける、キーストアを ZIP 化するなど） |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | レート制限。毎分 120 件、毎時 30 アップロード、またはキー操作の上限。`Retry-After` を確認 |

**404 は必ずしも「存在しない」を意味しません。** 対象範囲外でも意図的に 404 を返し、API からアプリの存在を探れないようにしています。存在するはずのアプリ ID で 404 が返ったら、アプリがないと判断する前に `GET /token` でトークンの対象一覧を確認してください。

## プラットフォーム別の設定

### Android

プラグインの Gradle 設定には Google Play App Update と Play Review が含まれます。古い `com.google.android.play:core` は追加しないでください。バックグラウンド確認には、統合後の権限と worker 設定を [Android ガイド](https://docs.nativeupdate.com/platforms/android/)で確認してください。

### iOS

ストアへの移動とレビュー依頼にはネイティブ API を使います。バックグラウンド確認にはホストアプリの `BGTaskSchedulerPermittedIdentifiers` と Background fetch 機能が必要です。[iOS ガイド](https://docs.nativeupdate.com/platforms/ios/)を参照してください。

### Web

Web 実装は service worker の登録を確認し、バンドルをダウンロードできます。`applyUpdate()` は検証済みバンドルを記録して現在のページを再読み込みしますが、ネイティブ WebView へファイルを入れたり、サイトの公開済みファイルを置き換えたりしません。Play と App Store の API はそれぞれのネイティブ環境で使います。

## セキュリティ上の推奨事項

1. 更新 URL には**必ず HTTPS を使用**します。
2. RSA 鍵（`RSA-SHA256`、PKCS#1 v1.5）による**署名検証を有効に保ちます**。
3. **チェックサム**でバンドルの整合性を検証します。
4. 本番導入前に**ロールバック**の場面を検証します。
5. 安定して動く更新が自動で戻されないよう、**`notifyAppReady()` を実装**します。

## よく使うパターン

### アプリ起動時に確認する

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### タスクの完了後にレビューを依頼する

```typescript
async function handleTaskComplete() {
  // ユーザーが通常の操作を完了した後に呼び出します。
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## 問題が起きたとき

| 問題 | 対処 |
|-------|----------|
| 更新が適用されない | 更新成功後に `notifyAppReady()` を呼びます |
| 再起動時にロールバックする | 前回の更新でクラッシュした可能性があります。エラーログを確認します |
| ダウンロードに失敗する | ネットワークとサーバーのレスポンス形式を確認します |
| 署名が無効 | 鍵を再生成し、バンドルに再署名します |

## 関連リンク

- [ドキュメント全体](https://docs.nativeupdate.com/)
- [API リファレンス](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [アプリの例](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [CLI リファレンス](https://docs.nativeupdate.com/reference/cli/overview/)
- [セキュリティガイド](https://docs.nativeupdate.com/concepts/security-model/)
