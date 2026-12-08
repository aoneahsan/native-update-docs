---
sidebar_position: 3
title: App Review — конфигурация
description: Справочник полей AppReviewConfig для частоты запросов оценки, пользовательских условий, режима отладки и резервного веб-адреса.
keywords: [AppReviewConfig, настройки оценки native-update, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — конфигурация

`AppReviewConfig` управляет ограничениями частоты на уровне плагина поверх лимитов самой платформы. Передайте объект как `appReview` при вызове `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## Полный тип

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

## Поля

### `minimumDaysSinceInstall`

| | |
|---|---|
| Тип | `number` (дни) |
| Обязательно | нет |
| По умолчанию | `7` |

Минимальное время между установкой и первым запросом оценки. [Рекомендации Apple](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews) советуют не показывать запрос в первую неделю; настройка по умолчанию соответствует этому совету. Для приложений, которыми пользуются короткое время, значение можно уменьшить. Для приложений с выработкой привычки или фитнеса семь дней могут быть слишком ранним сроком.

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| Тип | `number` (дни) |
| Обязательно | нет |
| По умолчанию | `90` |

Минимальный интервал между запросами. Значение 90 дней приблизительно учитывает скрытый лимит Apple — три запроса за 365 дней (365 / 3 ≈ 121, с запасом). Это помогает не упираться в ограничение iOS незаметно.

---

### `minimumLaunchCount`

| | |
|---|---|
| Тип | `number` |
| Обязательно | нет |
| По умолчанию | `3` |

Минимальное число запусков приложения до запроса оценки. Исключает тех, кто открыл приложение один раз и не вернулся.

---

### `customTriggers`

| | |
|---|---|
| Тип | `string[]` |
| Обязательно | нет |
| По умолчанию | `[]` |

Тип конфигурации принимает имена пользовательских условий, но текущая нативная реализация не записывает и не проверяет их. Вместо этого вызывайте `requestReview()` из приложения после реального положительного события. Например, после завершения действия:

```typescript
customTriggers: ['completed_workflow']
```

Данные о таких событиях храните в собственном слое аналитики или хранения:

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

Само наличие `customTriggers` не заставляет [`canRequestReview()`](./methods.md#canrequestreview) ждать этих событий в текущей нативной реализации.

---

### `debugMode`

| | |
|---|---|
| Тип | `boolean` |
| Обязательно | нет |
| По умолчанию | `false` |

При `true` все ограничения плагина отключены. Лимиты платформы — три запроса за 365 дней у Apple и скрытый лимит Google — остаются. `debugMode` не может их обойти.

Включайте `true` в сборках для разработки, но не в рабочей среде:

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| Тип | `string` |
| Обязательно | рекомендуется для охвата всех платформ |
| По умолчанию | — |

Резервный URL для случаев, когда системный запрос недоступен: веб-приложение, Huawei без GMS, iOS без StoreKit или устройство в режиме киоска. Если [`requestReview()`](./methods.md#requestreview) не может показать системный экран, плагин открывает URL в новой вкладке или Safari View Controller.

Используйте прямую ссылку на экран оценки вашего приложения в магазине:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## Рекомендуемая конфигурация для рабочего приложения

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // Вызывайте после того, как пользователь завершит обычную задачу.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## Рекомендуемая конфигурация для разработки

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning Показом окна управляет iOS
`debugMode: true` отключает только ограничения **плагина**. В сборках разработки окно можно показать для проверки; в TestFlight запрос не действует. В продакшене платформа решает, показывать ли окно. Успешный вызов не доказывает, что оно появилось.
:::

---

<div className="nu-author-card">
Конфигурация сверена с <code>src/definitions.ts</code> в репозитории плагина 10 мая 2026 года. Документ подготовила команда Native Update.
</div>
