---
sidebar_position: 3
title: Обновление приложения — типы
description: Справочник типов TypeScript для API обновления приложения в native-update — AppUpdateInfo и OpenAppStoreOptions, таблицы полей и примеры ответов.
keywords: [AppUpdateInfo, OpenAppStoreOptions, типы native-update, типы обновления приложения]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Обновление приложения — типы

API обновления приложения определяют два интерфейса TypeScript. Оба экспортируются из корня пакета:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

Результат [`getAppUpdateInfo()`](./methods.md#getappupdateinfo). Большинство полей необязательны: базовые API Play Core и iTunes заполняют их только при определённых условиях.

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `updateAvailable` | `boolean` | да | `true`, если в магазине есть более новая версия бинарного файла. |
| `currentVersion` | `string` | да | Версия установленного бинарного файла по данным платформы. |
| `availableVersion` | `string` | нет | Android возвращает код доступной версии Play строкой; iOS возвращает строку версии App Store, когда обновление доступно. |
| `updatePriority` | `number` | нет | Android возвращает приоритет Play от 0 до 5. iOS может сообщить 5, если установленная версия ниже вложенного `minimumVersion`; иначе поле отсутствует. См. [конфигурацию](./config.md). |
| `immediateUpdateAllowed` | `boolean` | нет | На Android `true`, если правила приоритета и актуальности разрешают `performImmediateUpdate()`. На iOS и вебе всегда `false`. |
| `flexibleUpdateAllowed` | `boolean` | нет | На Android `true`, если разрешён `startFlexibleUpdate()`. На iOS и вебе всегда `false`. |
| `clientVersionStalenessDays` | `number` | нет | Число дней с момента, когда установленная у пользователя версия перестала быть последней. Полезно для сообщения об отставании приложения. |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | нет | Заполняется во время гибкого обновления. |
| `bytesDownloaded` | `number` | нет | Сколько байт уже скачано во время гибкого обновления. |
| `totalBytesToDownload` | `number` | нет | Общий размер гибкого обновления в байтах. |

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

### Матрица выбора

Как выбрать подходящий сценарий по `AppUpdateInfo`:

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

Необязательный аргумент [`openAppStore()`](./methods.md#openappstore). Используйте его, чтобы указать страницу магазина, например для другого своего приложения. Нативные значения по умолчанию различаются; см. [конфигурацию](./config.md).

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `appId` | `string` | нет | Для iOS требуется числовой идентификатор App Store, например `'1234567890'`. Для Android — имя пакета Java, например `'com.yourcompany.yourapp'`. |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Если магазинам нужны разные идентификаторы, передавайте нужный `appId` на каждой платформе. Для установленного приложения Android аргумент можно опустить. iOS также может использовать `AppStoreId` из Info.plist или извлечь ID из настроенного `storeUrl.ios`.

---

<div className="nu-author-card">
Определения типов сверены с <code>src/definitions.ts</code> в репозитории плагина по состоянию на <strong>2026-05-10</strong>. Документация команды Native Update.
</div>
