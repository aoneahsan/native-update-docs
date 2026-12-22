---
sidebar_position: 1
title: Core — Ciclo de vida
description: Referencia de initialize, isInitialized, configure, reset y cleanup, con su orden de uso y efectos.
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update lifecycle, plugin lifecycle]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — Ciclo de vida

Cinco métodos de `NativeUpdatePlugin` controlan el ciclo de vida del plugin. Los métodos de las demás funciones requieren que `initialize()` haya terminado.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Método | Cuándo llamarlo |
|---|---|
| [`initialize(config)`](#initialize) | Una vez al iniciar la aplicación, antes de usar el plugin |
| [`isInitialized()`](#isinitialized) | Comprobaciones defensivas, pruebas y diagnóstico |
| [`configure(config)`](#configure) | Configuración inicial alternativa; queda bloqueada tras inicializar |
| [`reset()`](#reset) | Borrar bundles descargados y configuración para volver a inicializar |
| [`cleanup()`](#cleanup) | Cancelar descargas activas y limpiar bundles vencidos |

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

La primera llamada prepara el almacenamiento, valida la configuración y termina cuando el plugin está listo. Las tareas en segundo plano se configuran **por separado** con `enableBackgroundUpdates()`. Consulte todos los campos de `PluginInitConfig` en [Core — Configuración](./config.md). Puede rechazar con `INVALID_CONFIG` si falta un campo o tiene un valor inválido, o con `STORAGE_ERROR` si no puede acceder al almacenamiento aislado de la aplicación.

Las llamadas posteriores se ignoran mientras el plugin está inicializado, aunque los valores sean distintos. Para cambiar una configuración bloqueada, llame a `reset()` y vuelva a inicializar.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning Dónde inicializar
Llame a `initialize()` desde el archivo de entrada de la aplicación (`src/main.ts`, `src/main.tsx` o `App.vue`) **antes** de montar la interfaz. Un componente anidado no debe decidir qué configuración se instala primero.
:::

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

La comprobación asíncrona devuelve `true` cuando `initialize()` ha terminado. Sirve para código defensivo y pruebas.

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

Configura e inicializa con cualquiera de las dos formas aceptadas. Solo funciona **antes** de la inicialización; después rechaza con `INVALID_CONFIG`, porque la URL del servidor y las reglas de confianza quedan fijas para la sesión.

```typescript
// Forma A: UpdateConfig completo
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Forma B: PluginInitConfig dentro de { config: ... }
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

Para código nuevo, prefiera `initialize()`. `setChannel()` permite cambiar la preferencia de canal durante la ejecución. Para cambiar URL, clave API, clave pública, hosts admitidos o política de firma, use `reset()` y vuelva a inicializar. `setUpdateUrl()` es obsoleto y no tiene efecto.

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

Cancela las descargas, borra bundles OTA descargados y versiones en caché, quita los listeners, restablece la configuración predeterminada y deja el plugin sin inicializar. La aplicación vuelve a los activos web incluidos en el binario. Llame de nuevo a `initialize()` antes de usar métodos de actualización.

```typescript
await NativeUpdate.reset();
```

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

Cancela descargas en curso y limpia bundles vencidos. **Conserva la configuración y el estado de inicialización.** Úselo al terminar una sesión de actualización o durante la limpieza de pruebas.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

Si necesita borrar los bundles almacenados o cambiar los ajustes de confianza o servidor, use `reset()`.

## Orden de llamadas

```mermaid
stateDiagram-v2
    state "Sin inicializar" as Uninitialised
    state "Inicializado" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: cualquier otra llamada al plugin
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

- Espere a que `initialize()` termine antes de llamar a otras funciones; de lo contrario, recibirá `NOT_CONFIGURED`.
- `initialize()` es idempotente y puede aparecer en varios caminos de arranque.
- `configure()` solo se admite antes de inicializar.
- `cleanup()` conserva la inicialización; `reset()` obliga a inicializar de nuevo.

## `PluginManager` {#plugin-manager-power-user-export}

Para pruebas avanzadas o integrar el SDK en el ciclo de vida de otro framework, el paquete exporta `PluginManager`:

```typescript
import { PluginManager } from 'native-update';
```

Expone métodos de bajo nivel que normalmente cubre la interfaz `NativeUpdate`. La mayoría de aplicaciones no necesita usarlo.

---

<div className="nu-author-card">
Referencia comprobada con <code>src/definitions.ts</code> del plugin a fecha de <strong>2026-05-11</strong>. Documentación del equipo de Native Update.
</div>
