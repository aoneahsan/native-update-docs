---
sidebar_position: 3
title: Revertir un paquete defectuoso
description: Cómo contener una publicación OTA defectuosa y recuperar un dispositivo afectado. Reversión automática tras fallos de inicio, pausa de la entrega y restablecimiento al paquete original.
keywords: [reversión en native update, rollback ota, revertir paquete capacitor, versión defectuosa native update, detener distribución gradual]
last_update:
  date: 2026-12-20
  author: Equipo de Native Update
---

# Cómo revertir un paquete defectuoso

Publicó la versión 1.4.0 y algunos dispositivos informan de fallos al iniciar. Primero detén las nuevas entregas y después decide cómo recuperar los dispositivos afectados. Son acciones distintas: cambiar la distribución en el servidor no sustituye un paquete que ya se ejecuta en un dispositivo.

## Capa 1: reversión automática tras fallos al iniciar

Si el paquete defectuoso impide que la aplicación arranque, el SDK lo revierte automáticamente.

`NativeUpdate.notifyAppReady()` es la señal de que el paquete nuevo funciona. Su aplicación la envía después de mostrarse correctamente. Si dos inicios completos con el paquete nuevo terminan sin esa llamada, el SDK lo considera fallido y recupera el paquete verificado anterior o el incluido en la aplicación. No hay temporizador, así que un arranque lento no se confunde con un fallo.

Este mecanismo está activo por defecto. Puede comprobar qué paquete se ejecuta después de la reversión:

```ts
import { NativeUpdate } from 'native-update';

// Usa active.version en tu interfaz de recuperación.
const active = await NativeUpdate.current();
```

Dos inicios completos sin confirmar provocan la reversión en el siguiente inicio.

Si su aplicación llama a `notifyAppReady()` y falla más tarde, la reversión automática no interviene: el paquete ya se marcó como verificado. Usa la capa 2 o 3.

## Capa 2: dejar de ofrecer el paquete defectuoso

Detener la entrega impide que nuevos dispositivos reciban el paquete. Los que ya lo ejecutan lo conservan hasta que publique una versión corregida o actúe en cada dispositivo. Es la medida apropiada si el paquete arranca, pero rompe una función o causa una regresión.

### Opción A: poner la distribución al 0 %

Abre el panel → **Paquetes** → la publicación afectada → **Detener entrega**. Así su distribución queda en `0%`. También puede llevar el control deslizante a cero.

El servidor deja de ofrecer ese paquete en las consultas de actualización. Los dispositivos que ya lo descargaron o instalaron no cambian. Necesitan un restablecimiento local, una reversión automática por fallo al iniciar o una versión corregida posterior.

Úsalo para impedir nuevas entregas mientras investiga.

### Opción B: pausar la publicación

En la misma página, elige **Pausar**. El paquete permanece en el historial con estado `paused`.

El servidor deja de ofrecerlo en consultas posteriores. La pausa no cancela una descarga que ya comenzó ni quita un paquete de un dispositivo.

No intente ofrecer 1.3.9 como actualización a un dispositivo que ya ejecuta 1.4.0. El endpoint de actualizaciones rechaza versiones anteriores. Publica la corrección con un número de versión mayor.

## Capa 3: recuperar un dispositivo afectado

Usa `reset()` para volver al paquete incluido en el binario de App Store o Google Play. Sirve cuando la versión se muestra correctamente, pero falla en una tarea o en determinados dispositivos:

```ts
import { NativeUpdate } from 'native-update';

async function restoreBundledVersion() {
  await NativeUpdate.reset();
  await NativeUpdate.reload();
}
```

Ofrece esta opción en una pantalla de recuperación o en un flujo de soporte controlado. Explica que la aplicación se recargará. Si necesita recuperar un paquete OTA verificado anterior en lugar del paquete del binario, elige uno que ya esté en el dispositivo mediante `list()` y `set()`.

## Qué queda registrado

Las reversiones automáticas por fallos al iniciar se notifican al servicio alojado y se cuentan en la publicación. Cambiar la distribución o ejecutar `reset()` en un dispositivo son acciones distintas: no presuponga que aumentan ese contador.

El servicio alojado registra una reversión mediante `/api/v1/analytics/install` cuando el SDK informa `status: rollback`. Un servidor propio puede seguir el mismo [contrato de la API](/backend/api-contract).

## Después de detener la publicación

Corrige el error, incrementa la versión y publica el arreglo de forma normal:

```bash
# La versión 1.4.0 falló y algunos dispositivos volvieron a 1.3.9.
# Corrige el error y después:
yarn build
npx native-update bundle create ./dist --version 1.4.1 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.1-*.zip --key ./keys/private-*.pem
# Sube 1.4.1 desde el panel. Los dispositivos en 1.3.9 podrán instalarla.
```

Deja el paquete defectuoso 1.4.0 pausado o con distribución al 0 % para conservar el historial de la incidencia.

## Lo que estas medidas no pueden hacer

**Revertir código nativo.** Una reversión OTA solo cambia el paquete de JavaScript, CSS y recursos. Si 1.4.0 requería un binario nuevo por `min_native_version`, volver a 1.3.9 no revierte ese binario. Los errores del código nativo requieren otra publicación en la tienda.

**Llegar a dispositivos sin conexión.** Un dispositivo sin Internet no puede recibir la versión corregida. Cambiar la distribución en el servidor tampoco elimina un paquete que ya se ejecuta en él.

**Deshacer datos ya escritos.** Si 1.4.0 guardó datos incorrectos en el backend antes de fallar, revertir el paquete no deshace esas escrituras. Limpia los datos afectados como parte de la resolución de la incidencia.

## Verificación

Después de poner la distribución al 0 % o pausar la publicación:

```bash
curl https://your-backend.example.com/api/v1/updates/check \
  -H "X-API-Key: <test-key>" \
  -H "X-Device-ID: rollback-test-device" \
  -H "X-Current-Version: 1.3.9" \
  -H "X-Platform: android"
# → {"available":false,"message":"..."}: ya no se ofrece el paquete defectuoso.
```

Si un dispositivo en 1.3.9 todavía recibe la oferta de 1.4.0, comprueba el estado y porcentaje de distribución actuales en el panel y repite la consulta al servidor.

## Relacionado

- [Referencia del SDK → Live Update → Métodos → reset](/reference/sdk/live-update/methods#reset): recupera el paquete incluido en la aplicación.
- [Definir una versión mínima](./set-an-update-floor.md)
- [Administrar canales de publicación](./manage-channels.md): detén la entrega a un grupo sin afectar a los demás.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
