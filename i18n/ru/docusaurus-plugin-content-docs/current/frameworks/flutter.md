---
sidebar_position: 3
title: Flutter
description: Подписанные OTA-обновления ресурсов с откатом, обновления Dart-кода для Android-сборок вне магазина, обновление через Google Play и запрос оценки для приложений Flutter с пакетом native_update из pub.dev.
keywords: [flutter ota, обновление ресурсов flutter, flutter code push, обновление dart-кода flutter, flutter in-app update, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

Пакет [`native_update`](https://pub.dev/packages/native_update) подключает Flutter-приложения к Native Update. Он использует те же учётную запись, лицензию и панель управления, что и плагин Capacitor.

**Что обновляется:** *пакет ресурсов* — ZIP с файлами, которые читает приложение (изображениями, JSON-конфигурацией, текстом), при любом способе установки. С версии 1.1.0 приложение, распространяемое вне Google Play, может также получать обновления Dart-кода ([ниже](#dart-code-updates-sideloaded-android-builds)). Сборка из Google Play не запрашивает патчи кода.

| Пакет | `native_update` |
|---|---|
| Версия | 1.2.0 |
| Android | minSdk 26; полная поддержка |
| iOS | 16.0: обновление ресурсов, откат, разностные загрузки, минимальная версия и запрос оценки. Обновления кода Dart остаются только на Android. Flutter на iOS появится в 1.4.0, которой на pub.dev пока нет. |

## Установка

```yaml
dependencies:
  native_update: ^1.2.0
```

Установите для Android-приложения `minSdk` не ниже 26. Плагин сам объявляет разрешение INTERNET.

## Запуск

Вызовите `init` в `main()` до того, как экран начнёт читать обновлённый файл:

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),       // the app's nu_app_ key
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'), // verifies every bundle
  ));
  runApp(const MyApp());
}
```

После успешной загрузки первого экрана при каждом запуске:

```dart
await NativeUpdate.notifyAppReady();
```

## Чтение обновлённых файлов

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` возвращает путь к обновлённой копии или `null`, если в активном пакете файла нет. Тогда используйте ресурс, встроенный в приложение.

## Проверка и скачивание

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info); // used from the next cold start
  case NativeUpdateRequired():
    // ask for a store update
  case UpToDate() || UpdateHeld():
    break;
}
```

`download(info, activation: Activation.now)` вместо этого переключает пакет сразу.

## Публикация пакета

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Обновления Dart-кода для Android-сборок вне магазина {#dart-code-updates-sideloaded-android-builds}

Google Play не допускает скачивания кода приложениями, поэтому этот путь предназначен для самостоятельно распространяемых APK: прямого скачивания, корпоративной установки или тестовой группы. Сборка из Google Play никогда не запросит и не загрузит патч кода, даже если переключатель включён. На iOS такие патчи не работают.

1. Унаследуйте `MainActivity` от `NativeUpdateFlutterActivity` или от `NativeUpdateFlutterFragmentActivity`, если требуется `FlutterFragmentActivity` (например, для `local_auth`). Класс выбирает Dart-код до запуска движка Flutter, поэтому неудачный патч не мешает старту приложения.
2. Поместите конфигурацию в `android/app/src/main/AndroidManifest.xml` внутри `<application>`:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. В `main()` вызовите `await NativeUpdate.initFromManifest();` вместо `init(...)`, затем, когда приложение запустится, `notifyAppReady()`, как для пакетов ресурсов.

Чтобы выпустить новый Dart-код, соберите релизный APK с той же версией Flutter, что и установленное приложение, затем:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

Поведение:

- **Один движок на патч.** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) записывает SHA-256 файла `libflutter.so` из APK в `patch.zip.runtime-keys`. Сервер выдаёт патч только устройствам с тем же движком, а остальным отвечает `RUNTIME_MISMATCH`. После обновления Flutter сначала выпустите новый APK.
- **Вся программа, а не разница.** Патч содержит весь скомпилированный Dart-код. Любая установка APK выводит патч из обращения, даже если `versionCode` и `versionName` не изменились. Патч не переживает APK, для которого собран.
- **Проверки как для ресурсов.** SHA-256 и RSA-SHA256 проверяются до запуска движка. После двух запусков без `notifyAppReady()` происходит откат, и тот же патч больше не предлагается устройству.
- `NativeUpdate.codeUpdatesActive()` сообщает, выполняется ли сейчас Dart-код из патча.

## Минимальная версия {#update-floor}

Минимальная версия появится в 1.4.0, которой на pub.dev пока нет. Код ниже — для этой версии.

Задайте в Native Update минимальную версию приложения. Устройство с более старой версией пробует обновиться само, затем предупреждает пользователя, а в режиме блокировки останавливается на полноэкранном сообщении. На Android и iOS это работает одинаково.

```dart
Future<void> checkFloor(UpdateFloorTrigger trigger) async {
  final floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict == UpdateFloorVerdict.block) {
    showUpdateBlock();
  } else if (floor.verdict == UpdateFloorVerdict.notice && !floor.noticeDismissed) {
    showUpdateNotice(floor.startsLeft);
  }
}

// In the root widget's initState: the first frame of a cold start, then every resume. Never on a timer.
WidgetsBinding.instance.addPostFrameCallback((_) => checkFloor(UpdateFloorTrigger.coldStart));
_lifecycle = AppLifecycleListener(onResume: () => checkFloor(UpdateFloorTrigger.resume));

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Если версия ниже минимальной:

1. Сначала устройство обновляется само: немедленное обновление Play на Android, затем подписанный пакет для следующего запуска. При этом первом запуске вердикт — `wait` в течение не более 10 минут (время ожидания первого запуска из настроек минимальной версии), поэтому приложение пока ничего не показывает. Вызовите `NativeUpdate.updateFloorStatus()` ещё раз в момент `floor.waitUntil` или при следующем возвращении в приложение; запрос при этом не отправляется.
2. Каждый следующий холодный запуск показывает ваше уведомление с числом оставшихся запусков. Возвращение в приложение никогда не считается запуском.
3. На третьем из этих запусков (можно задать от 1 до 50) устройство отправляет в Native Update один отчёт об отставании с журналом обновлений. В режиме блокировки приложение с этого момента показывает блокировку; в режиме наблюдения, который включён по умолчанию, остаётся уведомление.
4. Устройство, которое дошло до минимальной версии, отправляет один сигнал о восстановлении.

Уведомление и блокировка — это экраны вашего приложения с вашими словами: SDK ничего не рисует. Кнопка «Обновить сейчас» открывает ссылку на магазин из настроек минимальной версии, любую другую указанную там HTTPS-ссылку или страницу этого приложения в Play или App Store. Без сети запуски не считаются и отчёты не отправляются; устройство держится последней прочитанной минимальной версии. Отчёт содержит версии, ОС, модель устройства, тип сети и журнал обновлений под случайным идентификатором установки, который создаёт SDK, и ничего личного. `checkUpdateFloor(trigger, storeUpdate: false)` или `otaUpdate: false` пропускает этот шаг самообновления.

Подробнее: [Минимальная версия приложения](/how-to/set-an-update-floor).

## Гарантии

- **Целостность:** пакет используется после совпадения SHA-256 и проверки подписи RSA-SHA256; обе проверки повторяются при каждом холодном запуске.
- **Безопасность:** распаковка отвергает пути за пределами каталога (Zip-Slip) и файлы сверх ограничений размера.
- **Откат:** если новый пакет не достиг `notifyAppReady()` за два холодных запуска, SDK откатывает его и больше не предлагает этому устройству.
- **Новый бинарный файл:** обновление через магазин или самостоятельная установка выводит из обращения пакеты старой сборки. При включённых обновлениях кода это происходит при любой установке APK.
- **Разностные загрузки (с 1.2.0):** когда сервер ещё хранит текущую версию устройства, оно скачивает небольшой патч `NUDELTA/1`, строит новый пакет из текущего и проверяет его как полный. При ошибке скачивается полный пакет.

## Обновление и оценка через Play

```dart
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Для сборки, установленной не через Google Play, результатом будет `PlayUpdateOutcome.notPlayInstall`. Направьте таких пользователей на собственную страницу скачивания.
