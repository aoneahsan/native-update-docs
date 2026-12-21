---
sidebar_position: 3
title: Flutter
description: Actualizaciones firmadas de activos, parches de código Dart para Android instalado fuera de Play, y actualización y reseña dentro de Google Play.
keywords: [flutter ota, flutter asset updates, flutter code push, flutter dart code update, flutter in-app update, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update) integra Native Update en aplicaciones Flutter y usa la misma cuenta, licencia y dashboard que el plugin de Capacitor.

**Actualiza bundles de activos**: ZIP de imágenes, JSON, textos y otros archivos que lee la aplicación. Desde 1.1.0, una aplicación Android distribuida **fuera de Google Play** también puede recibir parches de código Dart. Una instalación procedente de Play nunca los solicita ni los carga. iOS tampoco admite esos parches.

| Propiedad | Valor |
|---|---|
| Paquete | `native_update` |
| Versión | 1.2.0 |
| Android | minSdk 26; admitido completamente |
| iOS | 16.0: actualizaciones de activos, reversión, descargas diferenciales, la versión mínima y reseñas en la app. Las actualizaciones de código Dart siguen solo en Android. Flutter en iOS llega con la 1.4.0, que todavía no está en pub.dev. |

## Instalación

```yaml
dependencies:
  native_update: ^1.2.0
```

Configure minSdk 26 o superior. El plugin declara por sí mismo el permiso `INTERNET`.

## Inicio

Llame a `init` desde `main()` antes de que una pantalla lea archivos actualizados:

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'),
  ));
  runApp(const MyApp());
}
```

Cuando la primera pantalla funcione, confírmelo en **cada inicio**:

```dart
await NativeUpdate.notifyAppReady();
```

## Lectura de activos

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` devuelve la copia actualizada o `null` si el bundle activo no la contiene. En ese caso, lea el activo incorporado al binario.

## Consulta y descarga

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info);
  case NativeUpdateRequired():
    // Solicitar una actualización desde la tienda
  case UpToDate() || UpdateHeld():
    break;
}
```

Por defecto, la descarga se activa al siguiente inicio en frío. `download(info, activation: Activation.now)` cambia de inmediato.

## Publicación de activos

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Parches de código Dart en Android instalado fuera de Play

Google Play no permite descargar código ejecutable; esta opción es para un APK que usted distribuye directamente, en una empresa o en pruebas. Un APK instalado desde Play nunca solicita ni carga un parche de código, aunque active la opción. iOS tampoco los recibe.

1. Haga que `MainActivity` extienda `NativeUpdateFlutterActivity`; si necesita un `FlutterFragmentActivity`, como con `local_auth`, use `NativeUpdateFlutterFragmentActivity`. Elige el código Dart **antes** de iniciar el motor Flutter, de modo que un parche defectuoso no impida abrir la aplicación.
2. Añada los metadatos a `android/app/src/main/AndroidManifest.xml`, dentro de `<application>`:

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. En `main()`, llame a `await NativeUpdate.initFromManifest();` en lugar de `init(...)` y confirme el inicio con `notifyAppReady()` cuando la aplicación funcione.

Para publicar código Dart nuevo, compile un APK de producción con la **misma versión de Flutter** que el APK instalado y luego:

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

- **Un motor por parche:** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) guarda el SHA-256 de `libflutter.so` en `patch.zip.runtime-keys`. El servidor solo ofrece el parche a ese motor y devuelve `RUNTIME_MISMATCH` a los demás. Tras actualizar Flutter, publique primero un APK nuevo.
- **Programa completo:** el parche contiene todo el código Dart compilado, no una diferencia. Cualquier instalación de APK lo retira, incluso si mantiene `versionCode` y `versionName`.
- **Las mismas comprobaciones:** SHA-256 y RSA-SHA256 antes de iniciar el motor, rollback tras dos inicios sin `notifyAppReady()`, y bloqueo de la versión que falló para ese dispositivo.
- `NativeUpdate.codeUpdatesActive()` indica si el código Dart activo procede de un parche.

## Versión mínima {#update-floor}

La versión mínima llega con la 1.4.0, que todavía no está en pub.dev. El código siguiente es para esa versión.

Defina en Native Update una versión mínima para la aplicación. Un dispositivo con una versión más antigua intenta actualizarse solo, después avisa a la persona que lo usa y, en modo de bloqueo, se detiene en una pantalla completa de bloqueo. Funciona igual en Android y en iOS.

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

Por debajo de la versión mínima:

1. El dispositivo se actualiza primero solo: la actualización inmediata de Play en Android y después un paquete firmado para el siguiente inicio. En esa primera ejecución el veredicto es `wait` durante un máximo de 10 minutos (la espera de la primera ejecución que fija la versión mínima), así que su aplicación aún no muestra nada. Llame de nuevo a `NativeUpdate.updateFloorStatus()` cuando llegue `floor.waitUntil` o al volver a la aplicación; no hace ninguna petición.
2. Cada arranque en frío posterior muestra su aviso con los inicios que quedan. Volver a la aplicación nunca cuenta como un inicio.
3. En el tercero de esos inicios (se pueden configurar de 1 a 50), el dispositivo envía a Native Update un informe de dispositivo atascado con su registro de actualización. En modo de bloqueo, su aplicación muestra el bloqueo desde ese momento; en modo de observación, el predeterminado, el aviso permanece.
4. Un dispositivo que alcanza la versión mínima envía una señal de recuperación.

El aviso y el bloqueo son pantallas de su propia aplicación, con sus palabras: el SDK no dibuja nada. Actualizar ahora abre el enlace de la tienda que indica la versión mínima, cualquier otro enlace HTTPS que indique o la ficha de esta aplicación en Play o App Store. Sin conexión no se cuenta ningún inicio ni se envía ningún informe; el dispositivo conserva la última versión mínima que leyó. Un informe lleva las versiones, el sistema operativo, el modelo, el tipo de red y el registro de actualización bajo un id de instalación aleatorio que crea el SDK, y nada personal. `checkUpdateFloor(trigger, storeUpdate: false)` o `otaUpdate: false` omite ese paso de la actualización automática.

Más información: [Definir una versión mínima](/how-to/set-an-update-floor).

## Garantías para los bundles

- Verifica SHA-256 y RSA-SHA256 antes de usar un bundle y otra vez en cada inicio en frío.
- Rechaza rutas ZIP fuera del directorio de extracción (Zip-Slip) y archivos que superan los límites de tamaño.
- Vuelve al bundle anterior tras dos inicios sin `notifyAppReady()` y no vuelve a ofrecer el fallido al dispositivo.
- Retira bundles de un binario anterior tras una actualización de tienda o instalación directa; con parches de código, **cualquier** instalación APK los retira.
- Desde 1.2.0 puede descargar un parche `NUDELTA/1` si el servidor conserva la versión actual. Reconstruye y verifica el bundle como uno completo; si falla, descarga el completo.

## Actualización y reseña de Play

```dart
await NativeUpdate.startPlayImmediateUpdate();
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Solo ofrece actualización inmediata. Un APK instalado fuera de Play devuelve `PlayUpdateOutcome.notPlayInstall`; dirija a esas personas a su propia página de descarga.
