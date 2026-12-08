---
sidebar_position: 6
title: bundle flutter-patch — обновить код Dart из APK Flutter
description: Команда native-update bundle flutter-patch создаёт из релизного APK Flutter ZIP-патч dart_aot и хеш совместимого движка для Android-приложений с пакетом native_update, установленных вне магазина.
keywords: [native-update flutter-patch, обновление кода Flutter, dart_aot, OTA-обновление Dart, патч libapp.so]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# `bundle flutter-patch` — обновить код из APK Flutter

**`native-update bundle flutter-patch <apk>` читает релизный APK Flutter и создаёт ZIP-патч со скомпилированным кодом Dart (`lib/<abi>/libapp.so` для каждой архитектуры в APK), а также файл `.runtime-keys`, указывающий совместимый движок Flutter.** Публикуйте ZIP с `--payload-type dart_aot`. Патч получают только приложения с [`native_update` 1.1.0+ и включённым обновлением кода](../../frameworks/flutter.md#dart-code-updates-sideloaded-android-builds), установленные вне Google Play.

Команда работает только с локальными файлами и не делает сетевых запросов.

## Синтаксис

```bash
npx native-update bundle flutter-patch <apk> [-o patch.zip] [--assets <dir>]
```

| Параметр | По умолчанию | Назначение |
|---|---|---|
| `-o, --output <file>` | `flutter-patch.zip` | Путь к ZIP-патчу; рядом записывается `<file>.runtime-keys` |
| `--assets <dir>` | — | Дополнительно включить файлы этой папки, которые приложение читает через `NativeUpdate.file()` |

## Пример

```bash
flutter build apk --release
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

`deploy` самостоятельно читает `patch.zip.runtime-keys`. Без `--signature` сервер подпишет патч сохранённым ключом приложения. Для собственного ключа сначала выполните [`bundle sign`](./bundle-sign.md).

## Ключ движка

`.runtime-keys` содержит SHA-256 файла `libflutter.so` из APK. Устройство отправляет такой же хеш своего движка, и сервер предлагает патч только при совпадении. Остальные установки получают `RUNTIME_MISMATCH` и сохраняют прежний код. Собирайте патч той же версией Flutter, что и APK пользователей. После обновления Flutter сначала выпустите новый APK, а затем патчи, собранные этой версией.
