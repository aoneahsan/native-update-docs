---
sidebar_position: 2
title: App Review — методы
description: Справочник двух методов App Review в native-update — requestReview и canRequestReview. Сигнатуры, типы результатов ReviewResult и CanRequestReviewResult и полный пример.
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, методы оценки native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — методы

Два метода и два типа результата. Сигнатуры взяты из `src/definitions.ts` без изменений.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

Быстрая предварительная проверка. Возвращает, позволяют ли **все** ограничения плагина ([настройки](./config.md)) сейчас показать запрос оценки. Платформа не вызывается, поэтому метод не знает о скрытом лимите Apple — три запроса за 365 дней.

**Возвращает** [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

Если `canRequest` равно `false`, поле `reason` сообщает причину:

- `'minimumDaysSinceInstall'` — после первой установки прошло слишком мало времени
- `'minimumDaysSinceLastPrompt'` — прошло слишком мало времени после последнего запроса
- `'minimumLaunchCount'` — приложение запускалось недостаточно раз
- `'customTriggerNotMet'` — ваше пользовательское условие ещё не выполнено
- `'platformNotSupported'` — платформа не может показать системный запрос оценки (например, веб-приложение на компьютере)

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

Вызывает системный экран оценки: `SKStoreReviewController.requestReview` на iOS и `ReviewManager.launchReviewFlow` на Android. Платформа сама решает, увидит ли пользователь экран. Ни один из API не сообщает об этом решении.

**Возвращает** [`ReviewResult`](#reviewresult). На нативных платформах `shown` сообщает, что вызов платформы завершился; `displayed` — совместимый псевдоним. Ни одно поле не подтверждает фактический показ окна.

**Выбрасывает** `REVIEW_NOT_SUPPORTED`, если на Android нет Play Services или на iOS нет StoreKit; `CONDITIONS_NOT_MET`, если вызов заблокирован ограничением плагина — по тем же причинам, по которым `canRequestReview()` возвращает `false`.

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

### Когда вызывать

После нейтрального этапа, например завершения задачи. Применяйте одинаковое правило ко всем подходящим пользователям и не отбирайте их по оценке или настроению.

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// После завершения задачи, независимо от оценки пользователя:
void maybeAskForReview().catch(() => {}); // запрос не блокирует задачу
```

Не ждите результат запроса оценки внутри критичного процесса. Запускайте его отдельно и перехватывайте ошибки, чтобы не задерживать завершённую задачу.

---

## Типы результата

### `ReviewResult` {#reviewresult}

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `displayed` | `boolean` | да | Приблизительный признак. `true` означает успешное завершение вызова платформы, **а не подтверждённый показ**. Ни Apple, ни Google не предоставляют такой сигнал. |
| `shown` | `boolean` | нативный результат | Нативное поле с тем же приблизительным значением; используйте его прежде псевдонима, когда оно есть. |
| `error` | `string` | нет | Понятное человеку сообщение об ошибке вызова платформы. |
| `reason` | `string` | нет | Если `displayed: false`, причина. Значения совпадают с [`CanRequestReviewResult.reason`](#canrequestreviewresult). |

### `CanRequestReviewResult` {#canrequestreviewresult}

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `canRequest` | `boolean` | да | `true`, если все ограничения плагина сейчас позволяют вызвать `requestReview()`. |
| `allowed` | `boolean` | нативный результат | Нативное поле того же условия; используйте его прежде псевдонима, когда оно есть. |
| `reason` | `string` | нет | Если `canRequest: false`, указывает невыполненное условие. |

---

## Частые ошибки

| Код | Когда возникает | Что делать |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Нет Play Services (Huawei, F-Droid, Android без GMS), iOS без StoreKit или веб без `webReviewUrl` | Откройте `webReviewUrl` в браузере. |
| `CONDITIONS_NOT_MET` | Вызов заблокирован ограничением плагина | Ничего не показывайте; соблюдайте ограничение. |
| `QUOTA_EXCEEDED` | Некоторые платформы сообщают об исчерпании своего лимита | Ничего не показывайте; лимит со временем обновится. |

Полный список находится в [справочнике кодов ошибок](../security/error-codes.md).

---

<div className="nu-author-card">
Справочник методов сверила команда Native Update с <code>src/definitions.ts</code> в репозитории плагина 10 мая 2026 года.
</div>
