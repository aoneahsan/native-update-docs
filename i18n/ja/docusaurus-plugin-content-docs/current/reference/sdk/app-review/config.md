---
sidebar_position: 3
title: アプリレビュー — 設定
description: AppReviewConfig の各フィールド。レビュー依頼の間隔、カスタムトリガー、デバッグモード、Web の代替 URL を説明します。
keywords: [AppReviewConfig, native-update レビュー設定, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# アプリレビュー — 設定

`AppReviewConfig` は、プラットフォーム側の制限に加えてプラグイン側のレビュー依頼の条件を設定します。`NativeUpdate.initialize()` の `appReview` に渡してください。

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## 型の全体

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

---

## フィールド

### `minimumDaysSinceInstall`

| | |
|---|---|
| 型 | `number`（日） |
| 必須 | いいえ |
| 既定値 | `7` |

最初のインストールから初回のレビュー依頼までに空ける最低日数です。Apple の[ヒューマンインターフェイスガイドライン](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews)に沿い、既定では最初の一週間は依頼しません。利用期間の短いアプリなら短く、習慣化に時間のかかるアプリなら長く設定できます。

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| 型 | `number`（日） |
| 必須 | いいえ |
| 既定値 | `90` |

プラグインが次のレビュー依頼をするまでの最低日数です。既定値は 90 日です。Apple が別途設ける表示回数の上限によって、シートが表示されない場合もあります。

---

### `minimumLaunchCount`

| | |
|---|---|
| 型 | `number` |
| 必須 | いいえ |
| 既定値 | `3` |

レビューを依頼するまでに必要なアプリ起動回数です。一度だけ開いた利用者には依頼しません。

---

### `customTriggers`

| | |
|---|---|
| 型 | `string[]` |
| 必須 | いいえ |
| 既定値 | `[]` |

設定型にはトリガー名を指定できますが、現在のネイティブ側レビュー判定では記録も適用もされません。実際に良い体験があった後に、アプリ側で `requestReview()` の呼び出しを制御してください。たとえば作業を完了したときです。

```typescript
customTriggers: ['completed_workflow']
```

そのタイミングをアプリ側で管理します。

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

`customTriggers` だけを設定しても、現在のネイティブ実装では [`canRequestReview()`](./methods.md#canrequestreview) はそのイベントを待ちません。

---

### `debugMode`

| | |
|---|---|
| 型 | `boolean` |
| 必須 | いいえ |
| 既定値 | `false` |

`true` にするとプラグイン側の条件を無視します。Apple の年間表示回数や Google の非公開の上限など、プラットフォーム側の制限は変えられません。

開発ビルドでのみ有効にしてください。

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| 型 | `string` |
| 必須 | 複数プラットフォームを対象にする場合は推奨 |
| 既定値 | — |

ネイティブのレビュー画面を使えない場合の代替 URL です。Web アプリ、GMS のない Huawei 端末、StoreKit を使えない iOS 端末、キオスク端末などで、プラグインはこの URL を新しいタブまたは Safari View Controller で開きます。

ストアのレビュー画面へのリンクを指定します。

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## 本番環境向けの設定例

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // ユーザーが通常の操作を完了した後に呼び出します。
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## 開発環境向けの設定例

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning レビュー画面の表示は iOS が決めます
`debugMode: true` で無効になるのは**プラグイン側**の条件だけです。開発ビルドではテスト用に画面を表示できますが、TestFlight での要求は効果がありません。本番環境ではプラットフォームが表示を判断します。要求が成功しても画面が表示された証拠にはなりません。
:::

---

<div className="nu-author-card">
この設定リファレンスはプラグインリポジトリの <code>src/definitions.ts</code> と <strong>2026-05-10</strong> 時点で照合されています。Native Update チームが管理しています。
</div>
