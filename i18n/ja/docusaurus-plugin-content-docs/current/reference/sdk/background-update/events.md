---
sidebar_position: 4
title: バックグラウンド更新 — イベント
description: スケジュールされた確認の終了時や、更新通知の表示・操作時に発行されるイベントを説明します。
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, native-update バックグラウンドイベント]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# バックグラウンド更新 — イベント

ネイティブのバックグラウンドワーカーは、更新の有無だけを確認します。Live Update バンドルのダウンロード、ステージング、適用は行いません。ここで説明するイベントはネイティブコードからの通知ですが、JavaScript のリスナーが動くのはアプリの WebView とブリッジが起動している間だけです。アプリを閉じていてもワーカーは実行されるため、**バックグラウンド処理の結果をイベントリスナーだけに頼って記録しないでください。** アプリを開いたときに再確認します。

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

型には `checking`、`downloading`、`installing` がありますが、現在の Android と iOS のバックグラウンドワーカーが発行するのは、最終状態の `completed` または `failed` だけです。そのイベントには `percent: 100` が含まれますが、ダウンロードの進捗率ではありません。

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

診断が必要な場合は、アプリの実行中に購読します。

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

ワーカーは WebView が起動していないときにも実行できます。以前の起動時に登録したリスナーが、閉じたアプリ内で再生成されることはありません。すぐに結果が必要ならフォアグラウンドで `checkForUpdate()` を使います。スケジュールされた処理では、ネイティブ通知を利用し、アプリ復帰時に状態を調べてください。

## `backgroundUpdateNotification`

ネイティブの通知管理は、更新ありの通知を表示すると `shown` を発行します。アプリのブリッジが動いている場合は、通知の操作によって `tapped` または `dismissed` が発行されることもあります。このイベントはバンドルのダウンロード完了を意味しません。

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

更新画面では、改めて更新の有無を確認し、フォアグラウンドで明示的にダウンロードと適用を行ってください。`applyUpdate()` には選択されたダウンロード済みバンドルが必要です。バックグラウンド確認の直後にバンドルを指定せず呼ぶことはできません。WebView を閉じていても OS が通知を届ける場合があるため、アプリの起動と復帰もリスナーとは別に扱います。

<div className="nu-author-card">
イベントの型は <code>src/definitions.ts</code> で定義されています。ネイティブの動作は Android と iOS のワーカーで <strong>2026-12-02</strong> に確認されています。
</div>
