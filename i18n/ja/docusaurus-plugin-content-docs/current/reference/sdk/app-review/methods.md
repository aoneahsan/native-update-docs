---
sidebar_position: 2
title: App Review — メソッド
description: native-updateのApp Review APIにあるrequestReviewとcanRequestReviewのリファレンス。シグネチャ、ReviewResultとCanRequestReviewResultの戻り値、利用例を示します。
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, native-update App Reviewメソッド]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — メソッド

メソッドは二つ、戻り値の型も二つです。シグネチャは`src/definitions.ts`に従います。

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

事前に軽く確認するメソッドです。[設定](./config.md)にある、プラグイン側の**すべての**間隔制限を満たしているか返します。プラットフォームは呼び出さないため、Appleの365日あたり3回の制限に達しているかは分かりません。

**戻り値：** [`CanRequestReviewResult`](#canrequestreviewresult)。

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

`canRequest`が`false`なら、`reason`で満たしていない条件が分かります。

- `'minimumDaysSinceInstall'` — 初回インストールから十分な日数が経っていない
- `'minimumDaysSinceLastPrompt'` — 前回の依頼から十分な日数が経っていない
- `'minimumLaunchCount'` — 起動回数が足りない
- `'platformNotSupported'` — デスクトップWebなど、ネイティブの評価画面を表示できない

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

ネイティブの評価画面を要求します。iOSでは`SKStoreReviewController.requestReview`、Androidでは`ReviewManager.launchReviewFlow`を呼びます。実際にシートを表示するかはプラットフォームが決め、どちらのAPIも表示結果を返しません。

**戻り値：** [`ReviewResult`](#reviewresult)。ネイティブでは`shown`がプラットフォームへの呼び出し完了を示し、`displayed`は互換性のための別名です。どちらも実際の表示を保証しません。

**例外：** `REVIEW_NOT_SUPPORTED`（AndroidにPlay Servicesがない、StoreKitを使えないiOSなど）、`CONDITIONS_NOT_MET`（プラグイン側の制限により拒否。`canRequestReview()`が`false`になる条件と同じ）。

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### 推奨する呼び出し箇所

タスクの完了など、利用者の感想を問わない中立的な節目で呼びます。評価やアンケートの肯定的な回答で対象者を選別しないでください。

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// タスク完了後、利用者の評価に関係なく:
void maybeAskForReview().catch(() => {}); // タスクを妨げない
```

重要な操作の途中で評価依頼の結果を待たないでください。エラーを捕まえ、完了したタスクを妨げないようにします。

---

## 戻り値の型

### `ReviewResult` {#reviewresult}

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `displayed` | `boolean` | はい | 最善の推定値。プラットフォームへの呼び出しがエラーなく終わると`true`です。利用者にシートが見えた証明ではありません。AppleもGoogleも表示結果を公開しません。 |
| `shown` | `boolean` | ネイティブ | 同じ意味を持つネイティブのフィールドです。あればこちらを優先します。 |
| `error` | `string` | いいえ | プラットフォームへの呼び出しが失敗したときの読めるエラー。 |
| `reason` | `string` | いいえ | `displayed: false`になった理由。[`CanRequestReviewResult.reason`](#canrequestreviewresult)と同じ値です。 |

### `CanRequestReviewResult` {#canrequestreviewresult}

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `canRequest` | `boolean` | はい | プラグイン側の間隔制限をすべて満たすと`true`です。 |
| `allowed` | `boolean` | ネイティブ | 同じ判定を示すネイティブのフィールドです。あればこちらを優先します。 |
| `reason` | `string` | いいえ | `canRequest: false`の場合に満たしていない条件を示します。 |

---

## よくあるエラー

| コード | 起きるとき | 対処 |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Servicesがない（Huawei、F-Droid、GMSなしAndroidなど）、StoreKitのないiOS、`webReviewUrl`を設定していないWeb | ブラウザーで`webReviewUrl`を開く方法へ切り替えます。 |
| `CONDITIONS_NOT_MET` | プラグイン側の間隔制限により拒否された | 静かに省き、制限を尊重します。 |
| `QUOTA_EXCEEDED` | 一部のプラットフォームが内部の上限到達を返した | 静かに省きます。上限は時間とともにリセットされます。 |

全コードは[エラーコードのリファレンス](../security/error-codes.md)にあります。

---

<div className="nu-author-card">
メソッドの定義は<strong>2026-05-10</strong>時点でプラグインリポジトリの<code>src/definitions.ts</code>と照合済みです。Native Updateチームが文書化しています。
</div>
