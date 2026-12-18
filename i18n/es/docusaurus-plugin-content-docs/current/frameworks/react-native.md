---
sidebar_position: 2
title: React Native
description: Actualizaciones OTA firmadas del paquete JavaScript con reversión, actualización inmediata de Google Play y reseñas integradas para aplicaciones React Native 0.80 o posteriores con native-update-react-native.
keywords: [ota para react native, alternativa a code push en react native, actualización de paquetes react native, actualización ota de hermes, native-update-react-native]
last_update:
  date: 2026-12-18
  author: Equipo de Native Update
---

# React Native

`native-update-react-native` actualiza por Internet el paquete JavaScript de una aplicación React Native. Usa la misma cuenta, licencia y panel que el plugin para Capacitor.

| | Requisito |
|---|---|
| Paquete | `native-update-react-native` |
| Versión | 1.4.0 |
| React Native | 0.80 o posterior, Nueva Arquitectura (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, mediante CocoaPods |

## Instalar

```bash
yarn add native-update-react-native
```

El SDK arranca en la parte nativa, antes de cargar React. Así puede revertir un paquete que impida abrir la aplicación. Configura el host de React para que cargue el paquete OTA activo:

```kotlin
// android/app/src/main/java/.../MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null: paquete incluido en el APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // clave nu_app_ de la aplicación
        BuildConfig.NU_PUBLIC_KEY, // verifica todos los paquetes
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

En iOS el paquete necesita iOS 16. La plantilla 0.88 empieza en 15.1, así que sube las dos cosas: `platform :ios, '16.0'` en el `Podfile` y Minimum Deployments del target de la app en Xcode. Inicia el SDK en `AppDelegate`, devuelve el paquete activo desde `bundleURL()` en las compilaciones de release y ejecuta `pod install`:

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

## Usarlo desde JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// Cuando la aplicación ya se haya mostrado y funcione, en cada inicio:
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // se activa en el siguiente inicio completo
}
```

Si necesita aplicar la actualización de inmediato, llama a `download(info, 'now')` y después a `restart()`. La aplicación se reiniciará con el paquete nuevo; hazlo cuando la persona espere ese reinicio.

## Publicar un paquete

Genera el paquete como en una compilación de publicación, compílalo a bytecode de Hermes y publica la carpeta:

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

Pon en `--min-native` la versión de la aplicación con la que se generó el paquete. El JavaScript solo puede llamar a los módulos nativos incluidos en ese binario, así que cualquier versión que añada o cambie código nativo debe pasar por la tienda.

Para iOS, genera el paquete con `--platform ios --bundle-output out/main.jsbundle` y compílalo con `node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. Un paquete Hermes solo funciona en la plataforma para la que se compiló, así que da a cada plataforma su propia app de Native Update (con su propia clave `nu_app_`) y despliega en ella el paquete de esa plataforma.

## Garantías

- **Integridad:** el paquete solo se ejecuta si coincide su SHA-256 y se verifica su firma RSA-SHA256. Ambas comprobaciones se repiten en cada inicio completo, antes de cargar React.
- **Reversión:** si un paquete nuevo no llega a `notifyAppReady()` tras dos inicios completos, se recupera el anterior. Ese paquete fallido no vuelve a ofrecerse al dispositivo.
- **Binario nuevo:** una actualización de la tienda retira los paquetes creados para la versión anterior.
- **Tipo de contenido:** el servidor solo ofrece paquetes JavaScript a las aplicaciones React Native, nunca un conjunto de recursos nativos.
- **Descargas diferenciales (desde 1.2.0):** si el servidor aún conserva la versión instalada en el dispositivo, se descarga un parche pequeño `NUDELTA/1` y se reconstruye el paquete nuevo a partir del actual. Después se verifica igual que una descarga completa. Si ocurre algún problema, se descarga el paquete completo.

## Actualización y reseña en Google Play

```ts
await NativeUpdate.startPlayImmediateUpdate(); // solo actualización inmediata
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
