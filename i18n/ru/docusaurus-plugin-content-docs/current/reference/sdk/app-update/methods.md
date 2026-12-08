---
sidebar_position: 2
title: App Update — методы
description: Справочник методов App Update в native-update — getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate и openAppStore.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, методы native-update]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# App Update — методы

Ниже перечислены общедоступные методы App Update. Сигнатуры сверены с `src/definitions.ts`. Все методы возвращают `Promise<T>`. Коды ошибок нативного моста приведены в [таблице ниже](#common-errors); структура отклонённого промиса зависит от платформы.

```typescript
import { NativeUpdate } from 'native-update';
```

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

Только читает данные: доступна ли новая версия, какие сценарии разрешены и сколько данных уже скачано при гибком обновлении. Возвращает [`AppUpdateInfo`](./types.md#appupdateinfo) с полями `updateAvailable`, `currentVersion`, `availableVersion`, `updatePriority`, `immediateUpdateAllowed`, `flexibleUpdateAllowed`, `clientVersionStalenessDays`, `installStatus`, `bytesDownloaded`, `totalBytesToDownload`.

При сбое запроса к Google Play или App Store возникает `UPDATE_CHECK_FAILED`. Если Play не предлагает обновление на Android, метод возвращает `updateAvailable: false`.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;
console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

Вызывайте метод при холодном запуске или возврате в приложение, когда нужно принять решение о версии. Не запускайте опрос по таймеру.

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

На Android запускает немедленное обновление через Google Play, если Play разрешает этот сценарий. На iOS нативный мост открывает App Store. Перед вызовом сохраните текущую работу: процесс может прервать экран. Для важных исправлений проверяйте флаг `immediateUpdateAllowed` и приоритет 5.

В вебе этот метод не обновляет бинарный файл приложения. На Android, если сценарий недоступен, проверьте `immediateUpdateAllowed` и обработайте отказ платформы.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && (info.updatePriority ?? 0) >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Сохраните текущую работу
Немедленное обновление может прервать экран. Сохраните изменения до запуска и обработайте отмену, когда пользователь вернётся.
:::

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Запускает фоновую загрузку через Google Play. После подтверждения в диалоге Play пользователь может продолжать работу. Когда загрузка завершится, SDK отправит событие [`appUpdateReady`](./events.md#appupdateready). Предложите перезапуск и вызовите [`completeFlexibleUpdate()`](#completeflexibleupdate) после согласия пользователя. Для шкалы загрузки подпишитесь на [`appUpdateProgress`](./events.md#appupdateprogress). Подходит для некритичных исправлений с приоритетом 1–4.

На iOS нативный мост отклоняет этот метод: App Store не поддерживает гибкий сценарий Play. Веб-развёртывание обновляется отдельно; этот метод для него не используйте.

```typescript
const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Обновление готово — перезапустите приложение', {
    action: { label: 'Перезапустить', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});

await NativeUpdate.startFlexibleUpdate();
```

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Устанавливает скачанное гибкое обновление и перезапускает приложение. Вызывайте только после события [`appUpdateReady`](./events.md#appupdateready) и решения пользователя. На iOS и в вебе возвращается `PLATFORM_NOT_SUPPORTED`; без готовой загрузки — `UPDATE_NOT_AVAILABLE`; при сбое установки через Play — `UPDATE_FAILED`.

```typescript
await NativeUpdate.completeFlexibleUpdate();
```

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Открывает страницу приложения в магазине. Android по умолчанию использует ID установленного пакета. На iOS нужен числовой App Store ID из `options.appId`, настроенного `storeUrl.ios` или `AppStoreId` в Info.plist. Необязательное `options.appId: string` переопределяет ID: числовой App Store ID на iOS или имя Java-пакета на Android. Без ID на iOS возвращается `APP_ID_REQUIRED`.

```typescript
await NativeUpdate.openAppStore();
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

На iOS открывается адрес `itms-apps://` с резервной HTTPS-ссылкой на App Store. На Android используется `market://details?id=<packageName>` с резервной веб-страницей Play. В вебе реализация берёт настроенный URL обновления или текущий origin; для внешней ссылки на магазин задайте адрес своего приложения.

## Частые ошибки {#common-errors}

| Код | Причина | Действие |
|---|---|---|
| `UPDATE_CHECK_FAILED` | Сбой запроса к Play или App Store. | Повторите при следующем возврате в приложение; не блокируйте текущую работу. |
| `UPDATE_NOT_ALLOWED` | Play не разрешил немедленный или гибкий сценарий. | Сначала проверьте соответствующий флаг `getAppUpdateInfo()`. |
| `UPDATE_NOT_AVAILABLE` | `completeFlexibleUpdate()` вызван до завершения загрузки. | Дождитесь `appUpdateReady`. |
| `UPDATE_FAILED` | Play не смог запустить или завершить обновление. | Сообщите о сбое и предложите `openAppStore()`. |
| `PLATFORM_NOT_SUPPORTED` | Гибкий сценарий вызван на iOS. | Для установки через iOS используйте `openAppStore()`. |
| `APP_ID_REQUIRED` | Для перехода в App Store на iOS не указан ID. | Задайте `appStoreId` в [конфигурации](./config.md). |
| `OPEN_STORE_FAILED` | Устройству не удалось открыть страницу магазина. | Предложите прямую ссылку на магазин. |

[Справочник кодов ошибок](../security/error-codes.md) содержит перечисление SDK. Нативный мост может отклонять промисы и кодами из таблицы выше.

---

<div className="nu-author-card">
Справочник сверён с нативным мостом и <code>src/definitions.ts</code> по состоянию на <strong>3 декабря 2026 г.</strong> Документация команды Native Update.
</div>
