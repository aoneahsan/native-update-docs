---
sidebar_position: 4.5
title: "Минимальная версия приложения"
description: "Задайте самую старую версию, которую ещё принимает каждая платформа приложения. Если версия ниже, приложение сначала обновляется само, затем показывает уведомление, а в режиме блокировки останавливается до обновления."
keywords: [минимальная версия приложения, принудительное обновление capacitor, минимальная версия, экран обязательного обновления, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# Как задать минимальную версию

Некоторые устройства не обновляются никогда. Обновление из магазина ждёт Wi-Fi, быстрое обновление раз за разом не проходит, или никто не открывает магазин. Минимальная версия нужна для таких устройств: это самая старая версия, которую ещё принимает каждая платформа приложения.

Это последний уровень. Сначала работают быстрые обновления и обновление Play внутри приложения, а минимальная версия действует только на устройства, которые отстали. Пока она не задана, в приложении ничего не меняется.

## Что делает устройство с версией ниже минимальной

| Когда | Что происходит |
|---|---|
| Первый запуск ниже минимальной версии | Устройство обновляется само: немедленное обновление Play на Android и проверка быстрого обновления. На это есть 10 минут, после чего приложение показывает уведомление. |
| Каждый следующий запуск | Устройство пробует снова, а уведомление сообщает, сколько запусков осталось. |
| Третий из этих запусков | Устройство отправляет вам один отчёт об отставании с журналом обновлений. В режиме блокировки приложение также показывает полноэкранное сообщение с одной кнопкой «Обновить сейчас». |
| После обновления | Устройство отправляет один сигнал о восстановлении, и в отчёте появляется «Обновилось». |

Возвращение в приложение никогда не считается запуском. Минимальная версия читается при запуске и при возвращении, только когда устройство в сети, и никогда по таймеру. Браузерное расширение считает не запуски, а дни, по умолчанию 7. Веб-приложение никогда не бывает ниже минимальной версии, потому что обновляется само.

## 1. Нарисуйте уведомление и экран блокировки

Решает плагин, рисует приложение. `checkUpdateFloor()` возвращает вердикт, а на экранах остаются ваши слова и цвета.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### Настольные приложения и браузерные расширения {#desktop-and-extensions}

Для приложений на Tauri и браузерных расширений есть отдельный пакет, [`native-update-client`](https://www.npmjs.com/package/native-update-client). Ему не нужен Capacitor: он читает минимальную версию в нужный момент и сообщает, что показать.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

Настройка для Tauri и все параметры описаны в [README пакета](https://www.npmjs.com/package/native-update-client).

## 2. Задайте минимальную версию

В панели откройте приложение, затем **Минимальная версия** → **Задать минимальную версию**. Введите минимальную версию. Код версии предлагается по второму числу версии: для `1.16.0` это `16`. Измените его, если ваши коды считаются иначе.

Начните с режима **Наблюдать и сообщать**. Отстающее устройство тогда показывает уведомление и отправляет журнал, но ничего не блокируется. Переключитесь на **Наблюдать и блокировать**, когда старая версия должна перестать работать. Из терминала или CI:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. Читайте отчёты об отстающих устройствах

В разделе **Отстающие устройства** перечислены устройства, которые остались ниже минимальной версии, когда запуски закончились. В каждом отчёте есть последние 50 попыток обновления с результатами, версии, ОС и модель устройства. Устройство — это анонимная метка: имя, аккаунт и местоположение не отправляются. Приходит не больше одного письма в день на приложение.

## Прежде чем включать режим блокировки

- Сначала опубликуйте новую версию. Минимальная версия выше вашего последнего релиза остановит устройства, которым не на что обновляться.
- Режиму блокировки нужна страница в магазине, потому что её открывает единственная кнопка на экране. На Android поле можно оставить пустым: используется страница приложения в Play.
- Блокировку выполняет само приложение, поэтому это инструмент поддержки, а не граница безопасности. Проверки, которые защищают данные, оставьте на сервере.

## В каких приложениях это есть

| Приложение | Что нужно |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 или новее |
| Tauri и браузерные расширения | `native-update-client` 1.0.0 или новее |
| Flutter, React Native и нативный iOS | SDK 1.4.0 или новее |
| Нативный Android | SDK 1.3.0 или новее |
| Веб | Ничего: веб-приложение обновляется само |

Приложение на Capacitor 8 получает эту возможность при переходе на `native-update` 5 с Capacitor 9.

## См. также

- [Откат неудачного пакета](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Нативный Android](/frameworks/native-android#update-floor) · [Нативный iOS](/frameworks/native-ios#update-floor)

## Поддержка документации

Эту страницу и `native-update` поддерживает [команда Native Update](/about).
