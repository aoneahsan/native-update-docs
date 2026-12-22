---
sidebar_position: 2
title: React Native
description: Подписанные OTA-обновления JavaScript-пакетов с откатом, обновление через Google Play и запрос оценки для приложений React Native 0.80+ через native-update-react-native.
keywords: [ota react native, альтернатива code push react native, обновление пакета react native, hermes ota, native-update-react-native]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# React Native

`native-update-react-native` обновляет JavaScript-пакет приложения React Native по сети. Для него используются те же учётная запись, лицензия и панель управления, что и для плагина Capacitor.

| Пакет | `native-update-react-native` |
|---|---|
| Версия | 1.4.0 |
| React Native | 0.80 или новее, New Architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, через CocoaPods |

## Установка

```bash
yarn add native-update-react-native
```

SDK запускается в нативном коде до загрузки React, поэтому пакет, который ломает приложение, всё ещё можно откатить. Направьте хост React к активному OTA-пакету:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = the bundle inside the APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // the app's nu_app_ key
        BuildConfig.NU_PUBLIC_KEY, // verifies every bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

На iOS пакету нужна iOS 16. Шаблон 0.88 начинается с 15.1, поэтому поднимите оба значения: `platform :ios, '16.0'` в `Podfile` и Minimum Deployments у таргета приложения в Xcode. Запустите SDK в `AppDelegate`, в релизных сборках возвращайте активный пакет из `bundleURL()`, затем выполните `pod install`:

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
}
```

## Использование из JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// Once the app has rendered and works, on every start:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // runs from the next cold start
}
```

Чтобы применить обновление сейчас, вызовите `download(info, 'now')`, затем `restart()`. Делайте это только тогда, когда человек ожидает перезапуска.

## Публикация пакета

Соберите пакет так же, как для релизной сборки, скомпилируйте в байткод Hermes и отправьте каталог:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

Задайте `--min-native` равным версии приложения, под которую собран пакет. JavaScript может обращаться только к нативным модулям установленного бинарного файла, поэтому релиз с добавлением или изменением нативного кода нужно выпускать через магазин.

Для iOS соберите пакет с `--platform ios --bundle-output out/main.jsbundle` и скомпилируйте его через `node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. Пакет Hermes работает только на той платформе, для которой собран, поэтому публикуйте каждый пакет с указанием платформы: `--platform android` и `--platform ios`. Устройству предлагается только пакет для его платформы или пакет, опубликованный для всех. Приложения, у которых уже есть отдельное приложение Native Update на каждую платформу, продолжают работать без изменений.

## Минимальная версия {#update-floor}

Задайте в Native Update минимальную версию приложения. Устройство с более старой версией пробует обновиться само, затем предупреждает пользователя, а в режиме блокировки останавливается на полноэкранном сообщении.

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Если версия ниже минимальной:

1. Сначала устройство обновляется само: немедленное обновление Play на Android, затем подписанный пакет для следующего запуска. При этом первом запуске вердикт — `'wait'` в течение не более 10 минут (время ожидания первого запуска из настроек минимальной версии), поэтому приложение пока ничего не показывает. Вызовите `NativeUpdate.updateFloorStatus()` ещё раз в момент `floor.waitUntil` или при следующем возвращении в приложение; запрос при этом не отправляется.
2. Каждый следующий холодный запуск показывает ваше уведомление с числом оставшихся запусков. Возвращение в приложение никогда не считается запуском, как и перезапуск через `restart()` (на iOS он перезагружает React в том же процессе).
3. На третьем из этих запусков (можно задать от 1 до 50) устройство отправляет в Native Update один отчёт об отставании с журналом обновлений. В режиме блокировки приложение с этого момента показывает блокировку; в режиме наблюдения, который включён по умолчанию, остаётся уведомление.
4. Устройство, которое дошло до минимальной версии, отправляет один сигнал о восстановлении.

Уведомление и блокировка — это экраны вашего приложения с вашими словами: SDK ничего не рисует. Кнопка «Обновить сейчас» открывает ссылку на магазин из настроек минимальной версии, любую другую указанную там HTTPS-ссылку или страницу этого приложения в Play или App Store. Без сети запуски не считаются и отчёты не отправляются; устройство держится последней прочитанной минимальной версии. Отчёт содержит версии, ОС, модель устройства, тип сети и журнал обновлений под случайным идентификатором установки, который создаёт SDK, и ничего личного. `checkUpdateFloor(trigger, { storeUpdate: false })` или `{ otaUpdate: false }` пропускает этот шаг самообновления.

Подробнее: [Минимальная версия приложения](/how-to/set-an-update-floor).

## Гарантии

- **Целостность:** пакет запускается только после совпадения SHA-256 и проверки подписи RSA-SHA256. Обе проверки повторяются при каждом холодном запуске до загрузки React.
- **Откат:** если новый пакет не достиг `notifyAppReady()` за два холодных запуска, SDK возвращается к предыдущему; этому устройству неисправный пакет больше не предлагается.
- **Новый бинарный файл:** обновление через магазин выводит из обращения пакеты, созданные для прежней сборки.
- **Безопасность содержимого:** сервер предлагает приложению React Native только JavaScript-пакеты, но не набор нативных ресурсов.
- **Разностные загрузки (с 1.2.0):** если на сервере сохранилась текущая версия устройства, оно скачивает небольшой патч `NUDELTA/1`, собирает из текущего пакета новый и проверяет его так же, как полный. При проблеме скачивается полный пакет.

## Обновление и оценка через Play

```ts
await NativeUpdate.startPlayImmediateUpdate(); // immediate flow only
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
