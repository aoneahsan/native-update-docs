---
sidebar_position: 99
slug: /about
title: О Native Update
description: Native Update доставляет подписанные обновления для приложений Capacitor, React Native, Flutter и нативных Android-приложений. Как связаться с командой и на каких условиях выпускаются SDK.
keywords: [Native Update, native-update, OTA-обновления Capacitor, OTA для React Native, обновления Flutter, лицензия Native Update]
last_update:
  date: 2026-10-26
  author: Native Update team
---

# О Native Update

Native Update доставляет подписанные обновления поддерживаемым приложениям без ожидания проверки магазина для каждого изменения. Облачная служба предоставляет панель управления, API и CLI для загрузки пакетов и их выпуска по каналам с заданным процентом охвата. Приложения получают обновления через [плагин Capacitor](https://www.npmjs.com/package/native-update), [SDK для React Native](/frameworks/react-native), [SDK для Flutter](/frameworks/flutter) или нативный Android SDK. Плагин Capacitor поддерживает Android и iOS; остальные три SDK сейчас поддерживают Android.

Быстрые обновления могут содержать веб- и JavaScript-пакеты, поддерживаемые ресурсы, а также Dart-код Flutter в подходящих Android-приложениях, установленных вне магазина. Для изменений скомпилированного нативного кода всё равно требуется новый бинарный файл приложения.

Команда Native Update создаёт и поддерживает службу, SDK и эту документацию.

## Связаться с нами

| Что нужно | Куда обратиться |
|---|---|
| Вопрос, ошибка или пробел в документации | [Страница контактов](https://nativeupdate.aoneahsan.com/contact) |
| Тарифы и цены | [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) |
| Пакет | [npmjs.com/package/native-update](https://www.npmjs.com/package/native-update) |

## Лицензия

Начиная с версии 4.1.2 пакет `native-update` выпускается по собственной лицензии Native Update License, которая включена в пакет как файл `LICENSE`. Вы можете бесплатно устанавливать и использовать его в создаваемых вами приложениях, чтобы получать обновления от службы Native Update или своего сервера, реализующего [описанный контракт обновлений](/backend/api-contract). Версии, опубликованные до 4.1.2, сохраняют лицензии, с которыми они были выпущены. Использование облачной службы, панели управления, API и CLI регулируют [Условия использования](https://nativeupdate.aoneahsan.com/terms).

Исходный код Native Update закрыт. Код продукта находится в закрытом репозитории; этот сайт документации — открытый справочник.
