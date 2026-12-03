---
sidebar_position: 1
title: Android nativo (Kotlin y Java)
description: Actualizaciones OTA de activos firmados, actualizaciones dentro de Google Play y reseñas para aplicaciones Android nativas con com.aoneahsan:native-update-android.
keywords: [native android ota, kotlin asset updates, android in-app update library, play in-app review kotlin, native-update-android]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# Android nativo (Kotlin y Java)

`com.aoneahsan:native-update-android` integra Native Update en una aplicación Android escrita en Kotlin o Java. Usa la misma cuenta, licencia y dashboard que el plugin de Capacitor.

**Actualiza un bundle de activos**: un ZIP de archivos que la aplicación lee, como imágenes, JSON o textos, **nunca código**. Google Play no permite que una aplicación nativa descargue código y el servidor no le ofrece bundles de código. Publique un binario en la tienda para cambiar código; la biblioteca puede ayudar a instalarlo mediante Play In-App Update.

| Propiedad | Valor |
|---|---|
| Paquete | `com.aoneahsan:native-update-android` |
| Versión | 1.2.0 |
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
    implementation("com.aoneahsan:native-update-android:1.2.0")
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
npx native-update deploy ./bundle.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` distingue este ZIP de un bundle web. Ni una aplicación Capacitor o React Native recibe el bundle de activos, ni esta biblioteca recibe uno web.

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
