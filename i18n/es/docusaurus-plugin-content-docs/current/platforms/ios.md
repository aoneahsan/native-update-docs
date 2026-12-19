---
sidebar_position: 2
title: "Guía de iOS"
description: "Integración de native-update con Capacitor en iOS: Info.plist, BGAppRefreshTask, permisos, privacidad, revisión de App Store y pruebas en dispositivo."
keywords: [native-update ios, capacitor ios ota, bgtaskscheduler permitted identifiers, skstorereviewcontroller throttling, ios background app refresh native update, app store review guidelines ota]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Guía de iOS

`native-update` funciona en iOS como plugin de Capacitor escrito en Swift. El SDK de JavaScript usa el puente de Capacitor. Las tareas en segundo plano requieren capacidades de la aplicación anfitriona; los enlaces a App Store y las reseñas usan las API de iOS. Esta guía cubre la configuración y las comprobaciones en dispositivo.

## Versión mínima y dependencias

`NativeUpdate.podspec` establece `ios.deployment_target = '16.0'`. El `ios/App/Podfile` de su aplicación debe usar iOS 16 o posterior. La versión 5.2.0 está probada en el simulador de iOS; pruebe su aplicación actualizada en un dispositivo antes de publicarla.

El plugin depende de un solo paquete, [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, que descomprime los paquetes; SPM y CocoaPods lo descargan por usted. Admite Swift Package Manager (SPM) y CocoaPods; Capacitor 9 prefiere SPM. Elija uno para `native-update`: mezclar ambos puede causar conflictos en las rutas de encabezados.

```text
File → Add Package Dependencies → choose the `native-update` package
```

Con CocoaPods:

```bash
cd ios/App
pod install
```

`npx cap sync ios` usa el sistema configurado en su aplicación.

## Configuración de `Info.plist`

Si activa las consultas en segundo plano, añada el identificador fijo y el modo de actualización de la aplicación a `ios/App/App/Info.plist`. iOS lee las capacidades del archivo de la aplicación anfitriona.

### `BGTaskSchedulerPermittedIdentifiers`

`BGTaskScheduler` solo ejecuta una tarea cuyo identificador figura en esta lista. Sin él, `BGTaskScheduler.shared.submit()` devuelve `.notPermitted` y las consultas no se ejecutan.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

La implementación actual usa `BGAppRefreshTask` para **consultar disponibilidad**. No descarga ni aplica un bundle OTA. iOS decide cuándo ejecutarla. Si modifica el plugin y cambia el identificador, debe cambiarlo también en `BackgroundUpdatePlugin.swift`; ambos valores deben coincidir exactamente. Una tarea ya programada con el identificador anterior quedará huérfana hasta la próxima apertura y programación.

### `UIBackgroundModes`

La función actual requiere el modo `fetch`. **No registra `BGProcessingTask`.**

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

Active también la capacidad de actualización en segundo plano en **Signing & Capabilities** de Xcode y compruebe el `UIBackgroundModes` de la aplicación compilada. No necesita «Remote notifications»: el aviso opcional es una notificación local tras una consulta, sin APNs. Solicite permiso de notificaciones locales si va a usarlo.

Registre la tarea en segundo plano al iniciar la aplicación, para que iOS pueda hacer una consulta incluso cuando abre la aplicación sin mostrar una pantalla:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### Seguridad de transporte

La descarga usa `URLSession` sobre HTTPS. App Transport Security (ATS) rechaza HTTP de forma predeterminada; el `Info.plist` del framework establece los indicadores `NSAllowsArbitraryLoads*` en `false`. El comando CLI `server start` es un servidor de **inspección local**, no un backend v5 para dispositivos. Una excepción de ATS no lo convierte en compatible. Para pruebas, use el servicio alojado o un servidor HTTPS que implemente el [contrato de API](/backend/api-contract).

### Texto del aviso de actualización

`SKStoreReviewController` presenta la reseña con los textos del sistema. iOS no tiene una API de solicitud de actualización equivalente a Play In-App Updates. Si desea avisar antes de enviar a la persona a App Store, muestre su propia interfaz React o Vue y llame a `NativeUpdate.openAppStore()` cuando confirme.

## Manifiesto de privacidad

Apple exige declarar el uso de ciertas API mediante un manifiesto de privacidad. Desde la 5.2.0, el plugin incluye su propio `PrivacyInfo.xcprivacy` con las dos entradas de abajo, y Xcode lo añade al informe de privacidad de la aplicación. Una aplicación con una versión anterior las declara en su propio manifiesto. Consulte la [documentación de Apple](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files). Las categorías relevantes son:

- `NSPrivacyAccessedAPICategoryUserDefaults`: guarda estado no sensible, como la última consulta. Motivo `CA92.1`.
- `NSPrivacyAccessedAPICategoryFileTimestamp`: consulta la fecha de los archivos del bundle durante la instalación. Motivo `C617.1`.

Coloque este archivo en `ios/App/App/PrivacyInfo.xcprivacy`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

En cada actualización del plugin, revise el código del SDK y el informe de privacidad del binario para detectar categorías nuevas. El informe «Privacy Manifest Issues» de App Store Connect ayuda a detectar declaraciones ausentes.

## Límite de reseñas

`requestReview()` llama a `AppStore.requestReview(in:)`. iOS puede mostrar hasta **tres** solicitudes por aplicación y persona en un período móvil de **365 días**; puede ignorar las siguientes sin error. El plugin añade sus propios límites configurables en `AppReviewConfig`: `minimumLaunchCount` predeterminado en 3 aperturas, `minimumDaysSinceInstall` en 7 días y `minimumDaysSinceLastPrompt` en 90 días. Estos valores no garantizan que aparezca la hoja.

iOS no informa si la hoja se mostró. `shown: true` y su alias `displayed: true` significan que la llamada nativa terminó. Consulte [App Review](/reference/sdk/app-review/overview) para elegir el momento de solicitud.

## Reglas de revisión de App Store

La regla 2.5.2 de App Store Review restringe el código descargado que introduce o modifica funciones. Usar `WKWebView` no concede una autorización general a cualquier paquete OTA. Mantenga funcional el binario presentado y revise cada versión prevista frente a la [regla vigente](https://developer.apple.com/app-store/review/guidelines/). El plugin transporta **recursos web** (HTML, CSS, JavaScript, fuentes e imágenes), no reemplazos de código nativo Swift.

El CLI puede comprimir archivos nativos si usted los incluye por error, pero iOS no los cargará como binarios ejecutables desde el almacenamiento de la aplicación. Si un nuevo bundle web depende de código nativo nuevo, publique primero un binario en App Store y configure `min_native_version` en el bundle OTA. Los binarios anteriores omitirán ese bundle.

Envíe una aplicación funcional para revisión; no use una aplicación vacía que obtiene su función principal solo mediante OTA. Las funciones nuevas de alto nivel deben figurar en el binario presentado. Use OTA para correcciones e iteraciones de la capa web. Una aplicación demasiado limitada al iniciar también puede recibir observaciones por la regla 4.2.2 de funcionalidad mínima.

## Claves de firma

Proporcione la clave **pública** en la configuración inicial de la aplicación. No existe `setSigningKey()` y el SDK no descarga una nueva clave de confianza del servidor. Una nueva clave pública confiable requiere publicar un nuevo binario. Mantenga la clave **privada** fuera de la aplicación. Consulte [Rotar claves de firma](/how-to/rotate-signing-keys).

## Pruebas con TestFlight y Xcode

Para probar la solicitud de reseña, use una compilación de desarrollo: según [StoreKit](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29), la hoja se muestra en ese modo, mientras que una compilación distribuida por TestFlight no la muestra. En producción, iOS puede omitirla; `shown` no demuestra que la persona la vio. Para comprobar firmas, ejecute `npx native-update bundle verify` con la clave pública que la aplicación pasa al SDK al inicializarlo. Esa clave debe corresponder a la privada usada para firmar el ZIP; el SDK no lee `native-update.config.js` por nombre.

Filtre los registros de Console.app por `native-update` para mensajes del plugin, `BGTaskScheduler` para errores como `notPermitted`, `tooManyPendingTaskRequests` o `unavailable`, y `SKStoreReviewController` para decisiones del sistema sobre la hoja.

## Funciones que el plugin no ofrece en iOS

- No recibe notificaciones APNs ni inicia una descarga OTA por una notificación remota. Puede publicar una notificación **local** tras una consulta; si necesita APNs, impleméntelo en la aplicación anfitriona.
- No instala por fuerza actualizaciones de App Store. `getAppUpdateInfo()` compara el binario instalado con la versión de App Store obtenida mediante iTunes Lookup API; `performImmediateUpdate()` abre App Store en iOS. Su aplicación decide si bloquea el acceso cuando el binario es antiguo.
- No compila para watchOS, tvOS ni visionOS. No se ha probado en esas plataformas.

## Comprobación en iOS

```bash
yarn build
npx cap sync ios
npx cap open ios
```

En un simulador o dispositivo, compruebe que `NativeUpdate.sync()` devuelve un `SyncResult.status`, por ejemplo `UP_TO_DATE` o `UPDATE_AVAILABLE`. Después de mostrar correctamente el paquete, llame a `NativeUpdate.notifyAppReady()` para confirmar el inicio y evitar una reversión por falta de confirmación.

Pruebe las tareas en segundo plano en un dispositivo real: el simulador no las ejecuta de manera fiable. Active `enableBackgroundUpdates()`, bloquee el dispositivo, conéctelo y espere; iOS puede tardar minutos u horas. En una compilación de depuración conectada a Xcode puede simular el evento desde **Debug → Simulate Background Fetch** o con LLDB:

```text
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

Estos selectores privados de simulación solo sirven en compilaciones de depuración conectadas a Xcode; las compilaciones de producción los rechazan.

## Siguientes pasos

- Consulte la [guía de Android](./android.md).
- Revise la programación en [Background Update](/reference/sdk/background-update/overview).
- Consulte el patrón de solicitud de [App Review](/reference/sdk/app-review/overview).

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
