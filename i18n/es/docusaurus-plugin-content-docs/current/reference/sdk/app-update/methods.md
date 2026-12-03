---
sidebar_position: 2
title: App Update — Métodos
description: Referencia de los cinco métodos de App Update, sus firmas, errores y ejemplos.
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore, native-update methods]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Métodos

La interfaz App Update tiene cinco métodos públicos. Las firmas provienen de `src/definitions.ts` del plugin. Todos devuelven una promesa; los errores relevantes se resumen al final.

```typescript
import { NativeUpdate } from 'native-update';
```

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

Consulta sin modificar la instalación si hay otra versión, qué flujos permite la tienda y el progreso de una descarga flexible en curso. Devuelve [`AppUpdateInfo`](./types#appupdateinfo) con `updateAvailable`, `currentVersion` y campos opcionales según la plataforma. Android informa el **código** de versión de Play como `availableVersion`; iOS informa la cadena de versión del catálogo de Apple.

Puede rechazar con `NETWORK_ERROR` si falta conexión al servicio de consulta o con `PLATFORM_NOT_SUPPORTED` si, por ejemplo, Android no tiene Play Services. Llámelo al iniciar o reanudar cuando su aplicación necesite decidir sobre versiones; evite un temporizador de consultas.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;
console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

En Android solicita el flujo inmediato de Google Play cuando Play lo permite. En iOS, el puente nativo abre App Store. Guarde los cambios de la pantalla antes de iniciar un flujo que puede interrumpirla. En web no es una ruta de actualización binaria de tienda. Compruebe `immediateUpdateAllowed` en Android y gestione errores de plataforma cuando el flujo no esté disponible.

Es adecuado para correcciones críticas de seguridad, integridad o incompatibilidad con el servidor, cuando Play permite una actualización de prioridad alta.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Conserve el estado antes de llamar
El flujo inmediato puede interrumpir la pantalla actual. Guarde las ediciones antes de iniciarlo y gestione la cancelación cuando la persona regrese.
:::

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Inicia una **descarga en segundo plano** gestionada por Play. Tras aceptar una hoja breve, la persona puede seguir usando la aplicación. Al terminar se emite [`appUpdateReady`](./events#appupdateready); entonces ofrezca reiniciar con [`completeFlexibleUpdate()`](#completeflexibleupdate). [`appUpdateProgress`](./events#appupdateprogress) permite mostrar el avance. Corresponde a mejoras y correcciones no críticas, con prioridad 1–4.

En iOS se rechaza porque App Store no utiliza el flujo flexible de Play. El comportamiento web es distinto del flujo nativo de tienda; no lo use para actualizar un despliegue web.

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Actualización lista. Reinicie para instalarla.', {
    action: { label: 'Reiniciar', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Instala el APK ya descargado y reinicia la aplicación. Llámelo **solo después** del evento [`appUpdateReady`](./events#appupdateready). Puede rechazar con `PLATFORM_NOT_SUPPORTED` en iOS o web, `UPDATE_NOT_AVAILABLE` si no hay descarga lista, o `INSTALL_ERROR` si falla la instalación de Play.

```typescript
await NativeUpdate.completeFlexibleUpdate();
// El proceso termina y la aplicación vuelve a abrirse.
```

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Abre un destino de tienda en plataformas nativas. Android usa por defecto el paquete instalado. iOS necesita un ID válido de App Store de `options.appId`, `storeUrl.ios` configurado o `AppStoreId` en Info.plist. `options.appId` es opcional: ID numérico en iOS o nombre de paquete Java en Android. Consulte las diferencias de [configuración](./config).

```typescript
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS abre un destino `itms-apps://` con alternativa HTTPS; Android abre `market://details?id=<packageName>` con alternativa web de Play. La implementación web usa su URL de actualización web configurada o el origen actual; para un navegador, proporcione un enlace de tienda específico de su aplicación.

## Errores comunes

| Código | Cuándo aparece | Acción |
|---|---|---|
| `NETWORK_ERROR` | No se puede consultar la tienda. | Conserve la última información y reintente al volver a primer plano. |
| `PLATFORM_NOT_SUPPORTED` | Se llama a una función exclusiva de Android en iOS o web. | Consulte `Capacitor.getPlatform()` y use `openAppStore()`. |
| `UPDATE_NOT_AVAILABLE` | Se llama a completar o iniciar sin descarga. | Compruebe `getAppUpdateInfo()` y el evento `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | Se inicia otro flujo antes de terminar el anterior. | Examine `installStatus` y espere `INSTALLED` o `FAILED`. |
| `UPDATE_CANCELLED` | Se rechazó la hoja de Play. | Muestre un aviso que no bloquee y respete la decisión durante la sesión. |
| `INSTALL_ERROR` | Play no pudo instalar. | Registre el fallo; reintente tras una espera o abra la tienda. |
| `INVALID_CONFIG` | Falta el ID para `openAppStore()`. | Configure `appStoreId` y `packageName`. |

Consulte [todos los códigos](../security/error-codes).

---

<div className="nu-author-card">
Referencia comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-10</strong>. Documentación del equipo de Native Update.
</div>
