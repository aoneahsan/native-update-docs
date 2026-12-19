---
sidebar_position: 1
title: Android nativo (Kotlin y Java)
description: Actualizaciones OTA de activos firmados, actualizaciones dentro de Google Play y reseñas para aplicaciones Android nativas con com.aoneahsan:native-update-android.
keywords: [native android ota, kotlin asset updates, android in-app update library, play in-app review kotlin, native-update-android]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Android nativo (Kotlin y Java)

`com.aoneahsan:native-update-android` integra Native Update en una aplicación Android escrita en Kotlin o Java. Usa la misma cuenta, licencia y dashboard que el plugin de Capacitor.

**Actualiza un bundle de activos**: un ZIP de archivos que la aplicación lee, como imágenes, JSON o textos, **nunca código**. Google Play no permite que una aplicación nativa descargue código y el servidor no le ofrece bundles de código. Publique un binario en la tienda para cambiar código; la biblioteca puede ayudar a instalarlo mediante Play In-App Update.

| Propiedad | Valor |
|---|---|
| Paquete | `com.aoneahsan:native-update-android` |
| Versión | 1.3.0 |
| Android | minSdk 26, compilado con API 36 y Java 21 |
| Dependencias | kotlinx-coroutines, androidx.activity, Play app-update y review; sin biblioteca HTTP |

## Instalación

La biblioteca está en GitHub Packages, que pide un token incluso para leer el paquete. Cree uno solo con `read:packages` y guárdelo fuera del repositorio, por ejemplo, en `~/.gradle/gradle.properties` o una variable de entorno.

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.3.0")
}
```

## Inicio

Llame a `init` desde `Application.onCreate` antes de que una pantalla lea archivos actualizados. Allí se comprueban la integridad, el rollback y si se instaló un nuevo binario.

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY,
            ).build(),
        )
    }
}
```

Después de mostrar correctamente la primera pantalla, confirme cada inicio:

```kotlin
NativeUpdate.notifyAppReady()
```

## Lectura de archivos actualizados

Repita en el ZIP las rutas de activos del APK. `config/flags.json` del bundle sustituye `assets/config/flags.json`. `file()` devuelve el archivo actualizado o `null` si no está en el bundle activo.

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## Consulta y descarga

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info)
        is UpdateCheckResult.NativeUpdateRequired -> Unit
        else -> Unit
    }
}
```

Por defecto, la descarga entra en uso al **siguiente inicio**, para no cambiar archivos bajo una pantalla abierta. `download(info, Activation.NOW)` cambia de inmediato. Desde Java, las llamadas son `@JvmStatic`; use `checkForUpdateAsync` y `downloadAsync`, cuyos callbacks se ejecutan en el hilo principal.

## Publicación

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` distingue este ZIP de un bundle web. Ni una aplicación Capacitor o React Native recibe el bundle de activos, ni esta biblioteca recibe uno web.

## Versión mínima {#update-floor}

Defina en Native Update una versión mínima para la aplicación. Un dispositivo con una versión más antigua intenta actualizarse solo, después avisa a la persona que lo usa y, en modo de bloqueo, se detiene en una pantalla completa de bloqueo. La aplicación lee la versión mínima cuando ya se dibujó la primera pantalla de un arranque en frío, y de nuevo cada vez que se vuelve a ella. Nada se ejecuta con un temporizador.

```kotlin
// After the first frame of a cold start. In onResume, pass FloorTrigger.RESUME.
lifecycleScope.launch {
    val floor = UpdateFloor.check(this@MainActivity, FloorTrigger.COLD_START)
    when (floor.verdict) {
        FloorVerdict.NOTICE -> if (!floor.noticeDismissed) showUpdateNotice(floor.startsLeft)
        FloorVerdict.BLOCK -> showUpdateBlock()
        FloorVerdict.WAIT, FloorVerdict.ALLOW -> Unit
    }
}

UpdateFloor.dismissNotice()                                        // the notice's close button
lifecycleScope.launch { UpdateFloor.updateNow(this@MainActivity) } // Update Now
```

Por debajo de la versión mínima:

1. El dispositivo se actualiza primero solo: la actualización inmediata de Play en Android y después un paquete firmado para el siguiente inicio. En esa primera ejecución el veredicto es `WAIT` durante un máximo de 10 minutos (la espera de la primera ejecución que fija la versión mínima), así que su aplicación aún no muestra nada. Llame de nuevo a `UpdateFloor.status(context)` cuando llegue `floor.waitUntil` o al volver a la aplicación; no hace ninguna petición.
2. Cada arranque en frío posterior muestra su aviso con los inicios que quedan. Volver a la aplicación nunca cuenta como un inicio.
3. En el tercero de esos inicios (se pueden configurar de 1 a 50), el dispositivo envía a Native Update un informe de dispositivo atascado con su registro de actualización. En modo de bloqueo, su aplicación muestra el bloqueo desde ese momento; en modo de observación, el predeterminado, el aviso permanece.
4. Un dispositivo que alcanza la versión mínima envía una señal de recuperación.

El aviso y el bloqueo son pantallas de su propia aplicación, con sus palabras: el SDK no dibuja nada. Actualizar ahora abre el enlace de Play que indica la versión mínima, cualquier otro enlace HTTPS que indique o la ficha de esta aplicación en Play. Sin conexión no se cuenta ningún inicio ni se envía ningún informe; el dispositivo conserva la última versión mínima que leyó. Un informe lleva las versiones, el sistema operativo, el modelo, el tipo de red y el registro de actualización bajo un id de instalación aleatorio que crea el SDK, y nada personal.

`UpdateFloorOptions(storeUpdate = false)` o `UpdateFloorOptions(otaUpdate = false)` omite ese paso de la actualización automática. Java: `UpdateFloor.checkAsync(activity, FloorTrigger.COLD_START, callback)`, junto con `statusAsync`, `updateNowAsync` y `resetAsync`.

Más información: [Definir una versión mínima](/how-to/set-an-update-floor).

## Garantías

- **Integridad:** comprueba SHA-256 y la firma RSA-SHA256 con la clave pública antes de usar el bundle y en cada inicio en frío. Solo una compilación depurable puede desactivar las firmas.
- **Extracción:** rechaza rutas que salgan del directorio (Zip-Slip) y tamaños superiores a los límites predeterminados: 100 MB de descarga y 300 MB descomprimidos.
- **Rollback:** si un bundle nuevo no recibe `notifyAppReady()` en dos inicios en frío, vuelve al anterior y no vuelve a ofrecer esa versión al dispositivo.
- **Binario nuevo:** una actualización desde la tienda o instalada por otros medios retira los bundles de la versión anterior.
- **Disco:** tras un inicio correcto conserva el bundle activo, el de recuperación y una descarga preparada.
- **Delta desde 1.2.0:** si el servidor aún conserva la versión actual, descarga un parche `NUDELTA/1`, reconstruye el bundle nuevo y lo verifica igual que uno completo. Ante cualquier fallo, descarga el bundle completo.

## Actualización y reseña en Play

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

Solo ofrece el flujo inmediato: el flexible reinicia la aplicación al terminar la descarga. Una instalación ajena a Google Play recibe `NOT_PLAY_INSTALL`; dirija a esas personas a su página de descarga.

## Códigos de error

`NativeUpdateException.code` puede ser `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `EXTRACTION_ERROR`, `INSECURE_URL`, `VALIDATION_ERROR` o `NOT_INITIALIZED`. Los mensajes no incluyen rutas de archivos ni claves.
