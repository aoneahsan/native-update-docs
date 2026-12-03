---
sidebar_position: 2
title: App Update — методы
description: Справочник методов App Update в native-update — getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate и openAppStore.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, методы native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — методы

Ниже перечислены общедоступные методы App Update. Сигнатуры сверены с `src/definitions.ts`. Все методы возвращают `Promise<T>` и при ошибке отклоняются с типизированным `UpdateError`.

```typescript
import { NativeUpdate } from 'native-update';
```

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

Только читает данные: доступна ли новая версия, какие сценарии разрешены и сколько данных уже скачано при гибком обновлении. Возвращает [`AppUpdateInfo`](./types#appupdateinfo) с полями `updateAvailable`, `currentVersion`, `availableVersion`, `updatePriority`, `immediateUpdateAllowed`, `flexibleUpdateAllowed`, `clientVersionStalenessDays`, `installStatus`, `bytesDownloaded`, `totalBytesToDownload`.

Возможные ошибки: `NETWORK_ERROR` при недоступности источника сведений, `PLATFORM_NOT_SUPPORTED`, например на Android без Play Services.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;
console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

Вызов недорогой и идемпотентный. Его можно выполнять при холодном запуске или возврате в приложение.

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Запускает **полноэкранное блокирующее** обновление Google Play. Пользователь видит окно Play с кнопками обновления и отмены. При отмене Play закрывает приложение. После установки оно запускается уже с новым бинарным файлом. Используйте для исправлений безопасности, несовместимости серверного контракта и целостности данных с приоритетом 5.

Ошибки: `PLATFORM_NOT_SUPPORTED` на iOS и вебе; `UPDATE_NOT_AVAILABLE`, если обновления нет; `UPDATE_IN_PROGRESS`, если уже идёт гибкое обновление.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && (info.updatePriority ?? 0) >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Отмена закрывает приложение
До вызова сохраните важное состояние: нажатие «Отмена» завершает процесс приложения.
:::

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Запускает фоновую загрузку Google Play. После согласия пользователя приложение остаётся доступным. По окончании SDK выдаёт [`appUpdateReady`](./events#appupdateready), после чего вызовите [`completeFlexibleUpdate()`](#completeflexibleupdate). Для шкалы загрузки подпишитесь на [`appUpdateProgress`](./events#appupdateprogress). Подходит для некритичных улучшений и исправлений с приоритетом 1–4.

Ошибки: `PLATFORM_NOT_SUPPORTED` на iOS и вебе, `UPDATE_NOT_AVAILABLE`, `UPDATE_IN_PROGRESS`.

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Обновление готово — перезапустите приложение', {
    action: { label: 'Перезапустить', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Устанавливает скачанный APK и перезапускает приложение. Вызывайте после события [`appUpdateReady`](./events#appupdateready), обычно по действию пользователя. Ошибки: `PLATFORM_NOT_SUPPORTED`, `UPDATE_NOT_AVAILABLE`, `INSTALL_ERROR`.

```typescript
await NativeUpdate.completeFlexibleUpdate();
```

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Открывает страницу приложения в магазине на любой платформе. По умолчанию берёт `appStoreId` для iOS или `packageName` для Android из [конфигурации](./config). Необязательное `options.appId: string` переопределяет ID: числовой App Store ID на iOS, имя Java-пакета на Android. Без ID выдаёт `INVALID_CONFIG`.

```typescript
await NativeUpdate.openAppStore();
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

На iOS открывается `itms-apps://itunes.apple.com/app/id<appId>`, на Android — `market://details?id=<packageName>` с переходом к веб-странице Play при отсутствии приложения магазина. На вебе используются ссылки `https://apps.apple.com/...` или `https://play.google.com/...` по эвристике `Capacitor.getPlatform()`; для веб-интерфейса обычно лучше показывать их как внешние ссылки.

## Частые ошибки

| Код | Причина | Действие |
|---|---|---|
| `NETWORK_ERROR` | Недоступен источник сведений об обновлении. | Повторите при следующем возврате в приложение. |
| `PLATFORM_NOT_SUPPORTED` | Нативный сценарий вызван на iOS или вебе. | Проверяйте платформу и используйте `openAppStore()`. |
| `UPDATE_NOT_AVAILABLE` | Сценарий вызван без готового обновления. | Проверяйте `getAppUpdateInfo()` и событие `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | Первый сценарий ещё не завершён. | Смотрите `info.installStatus`; дождитесь `INSTALLED` или `FAILED`. |
| `UPDATE_CANCELLED` | Пользователь отклонил запрос Play. | Уважайте решение в текущем сеансе; можно показать ненавязчивое сообщение. |
| `INSTALL_ERROR` | Play не смог установить обновление. | Запишите ошибку, повторите позже или откройте магазин. |
| `INVALID_CONFIG` | Для `openAppStore()` не задан ID. | Укажите `appStoreId` и `packageName` в [конфигурации](./config). |

Полный список — в [справочнике кодов ошибок](../security/error-codes).

---

<div className="nu-author-card">
Справочник сверён с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
