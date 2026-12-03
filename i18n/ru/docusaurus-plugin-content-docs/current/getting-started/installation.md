---
sidebar_position: 1
title: Установка
description: Установка плагина native-update в проект Capacitor 9, синхронизация Android и iOS и проверка подключения.
keywords: [установка native-update, плагин Capacitor, настройка OTA]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Установка

Это руководство добавляет `native-update` в существующий проект Capacitor 9. Если проекта ещё нет, сначала создайте его по [официальному руководству Capacitor](https://capacitorjs.com/docs/getting-started). Для v5 требуются Node.js 24.16+, Capacitor 9, iOS 16+ и Android API 26+.

## Требования

| Компонент | Минимум | Примечание |
|---|---|---|
| Node.js | 24.16.0 | Минимум указан в пакете и проверяется в CI. |
| Yarn | 4.x, рекомендуется | Сам проект использует Yarn 4.17; потребители пакета могут использовать свой менеджер. |
| Capacitor | `@capacitor/core ^9.0.0` | Одноранговая зависимость. Предыдущие основные версии v5 не поддерживает. |
| Xcode | 15+ | Только для сборки iOS; Mac с Apple Silicon поддерживается. |
| Android Studio | Hedgehog (2023.1) или новее | Только для сборки Android. |
| JDK | 21 | Используется сборкой Android и CI. |
| Android | API 26+ | Плагин компилируется с API 37; целевой SDK задаёт приложение. |

## Шаг 1 — добавьте пакет

```bash
yarn add native-update
# Или: npm install native-update
# Или: pnpm add native-update
```

Устанавливаются SDK TypeScript (`dist/esm/`), CLI (`cli/index.js` с командой `native-update`), исходники Android (`android/src/main/`) и iOS (`ios/Plugin/`, подключается через `NativeUpdate.podspec`).

## Шаг 2 — синхронизируйте нативные проекты

```bash
npx cap sync
```

Capacitor регистрирует модуль Android и объединяет его собственный манифест с приложением, добавляет плагин в `android/app/capacitor.build.gradle`, подключает pod в `ios/App/Podfile` и при наличии Xcode запускает `pod install`. Для одной платформы используйте `npx cap sync ios` или `npx cap sync android`.

## Шаг 3 — настройка iOS

```bash
cd ios/App && open App.xcworkspace
```

Для обычного Live Update менять `Info.plist`, как правило, не нужно. **Фоновые обновления** требуют Background Modes → Background fetch и Background processing, а также идентификатор задачи в `BGTaskSchedulerPermittedIdentifiers`. Подробности — в [руководстве по iOS](/platforms/ios).

## Шаг 4 — настройка Android

`npx cap sync` подключает модуль, но необязательные записи фоновой службы из `android/manifest-additions.xml` нужно проверить и добавить вручную при использовании этой функции. Плагину нужны `INTERNET`, `ACCESS_NETWORK_STATE`, а при соответствующих возможностях — `POST_NOTIFICATIONS` (Android 13+), `FOREGROUND_SERVICE` и `FOREGROUND_SERVICE_DATA_SYNC`. После сборки проверьте итоговый `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml`. См. [руководство по Android](/platforms/android).

## Шаг 5 — проверьте подключение

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Недорогой вызов без сетевого запроса и побочных действий.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

Запустите приложение:

```bash
npx cap run ios     # Или: npx cap run android
```

Успешная установка пока выводит `[native-update] initialized? false`: `initialize()` ещё не вызван — это следующий шаг в [кратком руководстве](/getting-started/quick-start). Если появляется «Plugin not implemented on android/ios», повторите `npx cap sync` и очистите нативную сборку (`./gradlew clean` для Android или Product → Clean Build Folder для iOS).

## Шаг 6 — необязательная глобальная установка CLI

После шага 1 команда доступна как `npx native-update <command>`. Если нужен глобальный исполняемый файл:

```bash
npm install -g native-update
native-update --help
```

## Частые ошибки

### «Plugin not implemented on android»

Выполните `npx cap sync android`, затем в Android Studio — Build → Clean Project и Build → Rebuild Project. Проверьте наличие `implementation project(':native-update')` в `android/app/build.gradle`.

### «Plugin not implemented on ios»

Выполните `cd ios/App && pod install --repo-update`. При ошибке архитектуры на Apple Silicon попробуйте `arch -x86_64` перед командой.

### «Cannot find module 'native-update' or its corresponding type declarations»

Перезапустите сервер TypeScript в редакторе. В VS Code: Cmd+Shift+P → TypeScript: Restart TS Server. Объявления типов находятся в `dist/esm/index.d.ts`, но кеш редактора иногда обновляется с задержкой.

### Предупреждение `peerDependencies`

v5 требует `@capacitor/core ^9.0.0`. При более старом Capacitor сначала обновите нативную оболочку через `npx @capacitor/cli@latest migrate`.

### Размер пакета

Пакет занимает менее 60 КБ в сжатом виде и допускает удаление неиспользуемого кода сборщиком. Отдельной облегчённой версии нет.

## Дальше

[Краткое руководство](/getting-started/quick-start) поможет выпустить первое OTA-обновление. [Справочник CLI](/reference/cli/overview) описывает ключи и пакеты, а [обзор сервера](/backend/overview) — размещённый и собственный варианты.

---

<div className="nu-author-card">
Страницу поддерживает команда Native Update. Нашли ошибку или непонятный шаг? <a href="https://nativeupdate.aoneahsan.com/contact">Сообщите нам</a>.
</div>
