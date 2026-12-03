---
sidebar_position: 1
title: Instalación
description: Instala el plugin native-update en un proyecto Capacitor 9 y comprueba su integración en Android o iOS.
keywords: [instalar native-update, instalar plugin de Capacitor, configurar OTA]
last_update:
  date: 2026-12-01
  author: Equipo de Native Update
---

# Instalación

Esta guía instala `native-update` en un proyecto Capacitor 9. Si aún no tiene uno, créelo con la [documentación oficial de Capacitor](https://capacitorjs.com/docs/getting-started). La versión 5 requiere como mínimo Node.js 24.16, Capacitor 9, iOS 16 y Android API 26.

## Requisitos

| Componente | Mínimo | Nota |
|---|---|---|
| Node.js | 24.16.0 | Es el mínimo declarado y verificado para el paquete. |
| Yarn | 4.x (recomendado) | Este proyecto usa Yarn 4.18.1; quienes instalen el paquete pueden usar el gestor de su aplicación. |
| Capacitor | `@capacitor/core ^9.0.0` | Dependencia par del plugin. La versión 5 no admite versiones principales anteriores. |
| Xcode | 15+ | Solo para compilar en iOS. Admite equipos Mac con Apple Silicon. |
| Android Studio | Hedgehog (2023.1) o posterior | Solo para compilar en Android. |
| JDK | 21 | Se usa para compilar Android y en CI. |
| Android | API 26+ | El plugin se compila con API 37; la aplicación anfitriona define su SDK objetivo. |

## Paso 1: añade el paquete

```bash
yarn add native-update
# o: npm install native-update
# o: pnpm add native-update
```

Se instalarán:

- El SDK de TypeScript (`dist/esm/`).
- La CLI (`cli/index.js`, disponible como comando `native-update`).
- El código de Android (`android/src/main/`), que detecta el plugin Gradle de Capacitor.
- El código de iOS (`ios/Plugin/`), al que apunta `NativeUpdate.podspec`.

## Paso 2: sincroniza los proyectos nativos

```bash
npx cap sync
```

Este comando:

- Registra el módulo Android del plugin para que su manifiesto se integre al compilar la aplicación.
- Añade el plugin a `android/app/capacitor.build.gradle`.
- Añade la dependencia de CocoaPods a `ios/App/Podfile`.
- Ejecuta `pod install` en iOS si Xcode está instalado.

Si solo necesita una plataforma, use `npx cap sync ios` o `npx cap sync android`.

## Paso 3: configuración específica de iOS

Abra el espacio de trabajo después de ejecutar `cap sync`:

```bash
cd ios/App && open App.xcworkspace
```

La dependencia ya está incorporada. La función de actualizaciones en vivo normalmente no requiere cambios en `Info.plist`. Las **actualizaciones en segundo plano** sí necesitan estas capacidades y claves; consulta la [guía de iOS](../platforms/ios):

- Capacidad **Background Modes** con **Background fetch**. La implementación actual registra `BGAppRefreshTask`, no `BGProcessingTask`.
- Una lista `BGTaskSchedulerPermittedIdentifiers` en `Info.plist` con el identificador de la tarea del plugin.

## Paso 4: configuración específica de Android

`npx cap sync` registra el módulo del plugin; inspeccione el manifiesto combinado después de compilar Android. Si habilita las notificaciones de segundo plano con botones de acción, revise la entrada del receptor en `android/manifest-additions.xml`. El plugin declara:

- `INTERNET`, que se concede automáticamente.
- `ACCESS_NETWORK_STATE` para detectar la conexión durante las actualizaciones en segundo plano.
- `POST_NOTIFICATIONS` en Android 13 o posterior, solo si habilita los avisos de actualizaciones en segundo plano.
- `FOREGROUND_SERVICE` figura en el manifiesto del plugin. Los trabajadores actuales de segundo plano solo comprueban si hay actualizaciones: no descargan paquetes ni inician un servicio en primer plano. Revise el manifiesto combinado según el comportamiento real de su aplicación.

Después de compilar, inspeccione el manifiesto combinado en `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml`. La [guía de Android](../platforms/android) explica cada permiso.

## Paso 5: verifica la instalación

Añada una comprobación breve al archivo de entrada de la aplicación:

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Esta llamada no accede a la red ni inicia una actualización.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] ¿inicializado?', ready);
}

verify();
```

Ejecute la aplicación:

```bash
npx cap run ios     # o: npx cap run android
```

Una instalación correcta muestra `[native-update] ¿inicializado? false`. El valor es `false` porque todavía no llamó a `initialize()`; eso se hace en el [inicio rápido](../getting-started/quick-start). Si ve «Plugin not implemented on android/ios», vuelva a ejecutar `npx cap sync` y limpie la compilación nativa (`./gradlew clean` en Android o **Product → Clean Build Folder** en iOS).

## Paso 6: instala la CLI globalmente, si lo necesita

La CLI viene en el paquete `native-update`. Tras el paso 1 puede usarla con `npx native-update <comando>`. Si prefiere tener el comando disponible de forma global:

```bash
npm install -g native-update

native-update --help
```

En el [inicio rápido](../getting-started/quick-start) usará la CLI para generar las claves de firma y crear el primer paquete.

---

## Si falla la instalación

### «Plugin not implemented on android»

Ejecute `npx cap sync android`. Después, en Android Studio, seleccione **Build → Clean Project** y **Build → Rebuild Project**. Si sigue fallando, abra `android/app/build.gradle` y comprueba que esté `implementation project(':native-update')`.

### «Plugin not implemented on ios»

Ejecute `cd ios/App && pod install --repo-update`. Si `pod install` falla en un Mac con Apple Silicon por un error de arquitectura, pruebe a ejecutarlo con el prefijo `arch -x86_64`.

### «Cannot find module 'native-update' or its corresponding type declarations»

Reinicie el servidor de TypeScript. En VS Code: Cmd+Mayús+P → **TypeScript: Restart TS Server**. El paquete incluye `dist/esm/index.d.ts` y declara el campo `types` en `package.json`, pero el editor puede tardar en actualizar su caché.

### Aviso de `peerDependencies`

La versión 5 de `native-update` requiere `@capacitor/core ^9.0.0`. Si su aplicación usa una versión principal anterior de Capacitor, actualiza primero la capa nativa con `npx @capacitor/cli@latest migrate`.

### Tamaño del paquete

Compruebe el tamaño de la versión que instale en la compilación de producción de su aplicación. El paquete no tiene una versión «lite» separada.

---

## Sigue por aquí

- [Inicio rápido](../getting-started/quick-start): prepara su primera actualización OTA en cinco minutos.
- [Referencia de la CLI](../reference/cli/overview): comandos `keys generate`, `bundle create` y `bundle sign`.
- [Visión general del backend](../backend/overview): el servicio alojado y la opción de usar su propio servidor.

---

<div className="nu-author-card">
Documentación mantenida por el equipo de Native Update. ¿Encontró un error o un paso poco claro? <a href="https://nativeupdate.aoneahsan.com/contact">Cuéntenoslo</a>.
</div>
