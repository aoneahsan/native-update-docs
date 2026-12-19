---
sidebar_position: 3
title: App Update — 型
description: native-updateのApp Update APIにあるAppUpdateInfoとOpenAppStoreOptionsのTypeScript型リファレンス。各フィールドの表とペイロード例を掲載します。
keywords: [AppUpdateInfo, OpenAppStoreOptions, native-update型, アプリ内更新の型]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — 型

App Update APIは二つのTypeScriptインターフェースで定義されます。どちらもパッケージのルートからエクスポートされます。

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

[`getAppUpdateInfo()`](./methods.md#getappupdateinfo)の結果です。基盤となるPlay CoreやiTunesの照会APIが特定の条件でしか値を返さないため、多くのフィールドは省略可能です。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `updateAvailable` | `boolean` | はい | ストアに新しいアプリ本体のバージョンがあれば`true`。 |
| `currentVersion` | `string` | はい | プラットフォームが報告する、現在インストールされているアプリ本体のバージョン。 |
| `availableVersion` | `string` | いいえ | AndroidはPlayで利用可能なバージョン**コード**を文字列で返します。iOSは更新がある場合にApp Storeのバージョン文字列を返します。 |
| `updatePriority` | `number` | いいえ | AndroidはPlayの優先度0～5を返します。iOSでは、入れ子の`minimumVersion`をインストール済み版が下回ると5を返すことがあり、それ以外は省略されます。[設定](./config.md)を参照。 |
| `immediateUpdateAllowed` | `boolean` | いいえ | Android：優先度と公開からの経過時間の条件を満たし、`performImmediateUpdate()`を実行できる場合は`true`。iOSとWebでは常に`false`。 |
| `flexibleUpdateAllowed` | `boolean` | いいえ | Android：`startFlexibleUpdate()`が許可される場合は`true`。iOSとWebでは常に`false`。 |
| `clientVersionStalenessDays` | `number` | いいえ | 利用者がインストールしているバージョンが最新版でなくなってからの日数。「アプリがN日遅れています」のような表示に使えます。 |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | いいえ | フレキシブル更新の処理中に設定されます。 |
| `bytesDownloaded` | `number` | いいえ | 進行中のフレキシブル更新で、ダウンロード済みの累計バイト数。 |
| `totalBytesToDownload` | `number` | いいえ | 進行中のフレキシブル更新でダウンロードする総バイト数。 |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### 選択の目安

`AppUpdateInfo`に応じて適切な画面の流れを選ぶ例です。

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';                     // iOS / web fallback
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

---

## `OpenAppStoreOptions`

[`openAppStore()`](./methods.md#openappstore)に渡せる省略可能な引数です。関連アプリのストアページを開く場合など、行き先を指定できます。ネイティブの既定値はプラットフォームごとに異なります。[設定](./config.md)を参照してください。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `appId` | `string` | いいえ | iOSでは数字のApp Store ID（例：`'1234567890'`）、AndroidではJavaのパッケージ名（例：`'com.yourcompany.yourapp'`）を指定します。 |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

二つのストアで別々のIDが必要なら、各プラットフォームで適切な`appId`を渡します。Androidでインストール済みアプリのPlayページを開く場合は省略できます。iOSではInfo.plistの`AppStoreId`か、設定された`storeUrl.ios`から取り出したIDも使えます。

---

<div className="nu-author-card">
型定義は<strong>2026-05-10</strong>時点でプラグインリポジトリの<code>src/definitions.ts</code>と照合済みです。Native Updateチームが文書化しています。
</div>
