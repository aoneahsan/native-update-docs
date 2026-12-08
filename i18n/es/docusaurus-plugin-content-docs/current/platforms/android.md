---
sidebar_position: 1
title: "Guía de Android"
description: "Integración de native-update en una aplicación Capacitor para Android: permisos, manifiesto, WorkManager, Play Core, R8, firma y comprobaciones de publicación."
keywords: [native-update android, capacitor android ota, workmanager background update, play core in-app update, proguard rules native update]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Guía de Android

`native-update` funciona en Android como plugin de Capacitor escrito en Kotlin. El SDK de JavaScript se comunica mediante el puente de Capacitor. Su aplicación debe configurar ciertas funciones nativas, sobre todo las consultas en segundo plano, las actualizaciones de Play y las reseñas. Esta guía sigue el orden de integración: versiones y permisos, manifiesto, Play Core y compilación de producción.

## Versiones de Capacitor y Android Gradle

El `android/build.gradle` del plugin establece SDK mínimo 26, compila con SDK 37 y usa AGP 9.4.1, que proporciona Kotlin. Usa Play App Update 2.1.0 y Play Review 2.0.2. Su aplicación determina el SDK objetivo y debe cumplir los requisitos actuales de Google Play.

La versión 5 admite **solo Capacitor 9**. Mantenga `@capacitor/core`, `@capacitor/android` y `@capacitor/cli` en la misma versión principal; mezclar versiones suele producir errores `Duplicate class`.

## Permisos

La compilación de Android incluye las notificaciones de las consultas en segundo plano de forma predeterminada. El manifiesto del plugin aporta `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `POST_NOTIFICATIONS` y `RECEIVE_BOOT_COMPLETED` a su aplicación. Desde Android 13, también debe concederse el permiso en tiempo de ejecución antes de que pueda aparecer un aviso de actualización.

Si su aplicación solo usa OTA en primer plano, actualizaciones de la aplicación y reseñas, añada esta línea al archivo `android/gradle.properties` de la aplicación:

```properties
nativeUpdateNotificationsEnabled=false
```

Vuelva a compilar la aplicación Android después de cambiarla: una actualización OTA no puede modificar el modo nativo ya compilado. Esta opción selecciona el código sin notificaciones y elimina los cuatro permisos de segundo plano del manifiesto fusionado del plugin. Ya no necesita las entradas `tools:node="remove"` de su aplicación para esos permisos. Revise el manifiesto fusionado final, pues otra biblioteca podría añadir permisos por su cuenta.

En este modo, `enableBackgroundUpdates()`, `scheduleBackgroundCheck()`, `triggerBackgroundCheck()` y `setNotificationPreferences()` indican que necesitan compatibilidad con notificaciones. `getNotificationPermissions()` informa que no están disponibles y `requestNotificationPermissions()` devuelve `false`. Para recuperar las notificaciones de segundo plano, elimine la propiedad o asígnele `true` y vuelva a compilar.

## Manifiesto para consultas en segundo plano

Si activa Background Update, incluya **ambos** componentes dentro de `<application>`. El plugin ofrece los fragmentos en `android/manifest-additions.xml`. Sin ellos, la llamada puede fallar con `ServiceNotFoundException` y las acciones de la notificación pueden dejar de responder.

```xml
<!-- android/app/src/main/AndroidManifest.xml — inside <application> -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

`tools:node="merge"` combina los atributos si la aplicación ya declara el servicio. `android:exported="false"` evita que otras aplicaciones llamen al receptor; Android 12 o posterior exige declarar esta propiedad.

## Restricciones de WorkManager

`enableBackgroundUpdates()` programa un `PeriodicWorkRequest`. `requireWifi: true` usa `NetworkType.UNMETERED`; `false`, el valor predeterminado, usa `NetworkType.CONNECTED`, que puede incluir datos celulares. El worker consulta disponibilidad sin descargar bundles. `respectBatteryOptimization: true`, también predeterminado, establece `setRequiresBatteryNotLow(true)`. El sistema decide qué batería considera baja.

El worker **no aplica** `minimumBatteryLevel` ni un requisito de carga. Doze y App Standby Buckets pueden retrasar el trabajo horas o días. El mínimo de `PeriodicWorkRequest` es 15 minutos; el plugin eleva cualquier `checkInterval` menor. Consulte [Background Update](/reference/sdk/background-update/overview).

## Actualizaciones y reseñas de Play

El plugin incluye Play App Update 2.1.0 y Play Review 2.0.2; la compilación de su aplicación puede sustituir la versión. Las actualizaciones gestionadas por Play requieren una instalación distribuida por Play. Un APK instalado por otros medios necesita otra ruta de actualización.

Google decide si aparece la hoja de reseñas y no informa al plugin. Un resultado correcto de `requestReview()` prueba que terminó la llamada a la plataforma, no que se viera la hoja. Consulte [App Review](/reference/sdk/app-review/overview). Para probar las funciones de Play, instale una compilación de la pista de pruebas internas; permite ejercer los flujos fuera de producción.

## Seguridad de red

Los extremos de actualización y las URL de los bundles deben usar HTTPS. El comando CLI `server start` solo sirve para inspeccionar bundles localmente: **no es un backend v5 para dispositivos**. Una excepción de tráfico HTTP en Android no añade la ruta de consulta que falta ni convierte HTTP en aceptable para el plugin. Use el servicio alojado o un servidor HTTPS que implemente el [contrato de API](/backend/api-contract). Puede añadir la [fijación de certificados](/reference/sdk/security/certificate-pinning) sobre HTTPS.

## Reglas ProGuard y R8

El plugin aporta `android/proguard-rules.pro`, incorporado cuando la aplicación activa R8. Conserva clases públicas de `com.aoneahsan.nativeupdate.**`, clases internas de OkHttp usadas para ALPN, `com.google.android.play.**` y `androidx.security.crypto.**`.

Si aparece `NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager`, compruebe que `getDefaultProguardFile('proguard-android-optimize.txt')` aporta las reglas de las bibliotecas y que ninguna regla `-dontkeep` las anula. Para un `UnsatisfiedLinkError` relacionado con OkHttp o Conscrypt, conserve `okhttp3.internal.publicsuffix.PublicSuffixDatabase` si falta en la configuración combinada. Para un `NoSuchMethodError` de Play Core, verifique que se incorporó `-keep class com.google.android.play.** { *; }`.

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## Firma

Para usar In-App Update, la aplicación instalada debe proceder de Google Play App Signing. Actívelo al subir por primera vez un AAB a pruebas internas. La firma del APK o AAB es **independiente** de la firma OTA: el plugin verifica una firma RSA-SHA256 sobre los bytes del ZIP, generada con `npx native-update bundle sign`, usando la clave pública incluida en `native-update.config.js`. Consulte el [modelo de seguridad](/reference/sdk/security/overview).

## Antes de subir a Play Console

Inspeccione `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml` antes de cada subida. Otros plugins pueden introducir `CAMERA`, `RECORD_AUDIO` o `ACCESS_FINE_LOCATION` aunque su código no los use. Los permisos sensibles del manifiesto combinado exigen divulgación en la política de privacidad, una entrada en Data Safety y una solicitud de permiso coherente dentro de la aplicación.

Si configura avisos de disponibilidad, declare y solicite el permiso de notificaciones de su versión de Android. El worker no inicia una descarga ni muestra una notificación persistente de «descargando». Compruebe el comportamiento real y el manifiesto combinado antes de enviar.

Android 15 (API 35) aplica diseño de borde a borde y navegación por gestos. La notificación del plugin usa la interfaz del sistema; la aplicación anfitriona debe gestionar `WindowInsets` en sus propias pantallas. Consulte la guía de migración de Capacitor 9.

## Comprobación en Android

```bash
yarn build
npx cap sync android
npx cap open android
```

En un dispositivo o emulador, confirme que `NativeUpdate.sync()` devuelve un resultado; `available: false` también confirma que llegó al puente. Revise `adb logcat | grep native-update`. Después de mostrar el bundle correctamente, llame a `NativeUpdate.notifyAppReady()`; omitir la confirmación puede causar un rollback tras varios arranques fallidos.

Para Background Update, inicialice el plugin, active `enableBackgroundUpdates(config)` y llame a `triggerBackgroundCheck()`. En Android, su promesa **confirma la puesta en cola**, no la finalización: revise después los registros del worker o la notificación. Observe la tarea periódica tras salir normalmente de la aplicación. Forzar su detención no es una prueba fiable, porque Android suspende esos trabajos hasta la siguiente apertura.

## Siguientes pasos

- Consulte la [guía de iOS](./ios.md).
- Revise [Background Update — Configuración](/reference/sdk/background-update/config).
- Compruebe el manifiesto combinado tras la primera compilación.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
