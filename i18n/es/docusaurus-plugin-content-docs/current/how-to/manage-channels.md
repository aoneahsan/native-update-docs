---
sidebar_position: 1
title: Administrar canales de publicación
description: Usa canales como production, staging, beta o canary para entregar distintas versiones de un paquete a grupos de dispositivos sin cambiar el código de la aplicación.
keywords: [canales de native update, canales de publicación ota, staging y beta en capacitor, native-update setChannel, versión canary ota]
last_update:
  date: 2026-05-11
  author: Equipo de Native Update
---

# Cómo administrar canales de publicación

Puede entregar paquetes distintos a grupos distintos de personas —el equipo de ingeniería en `beta`, el de pruebas en `staging` y los usuarios finales en `production`— sin volver a compilar la aplicación. Para eso sirven los canales. Esta guía presupone que ya siguió [Su primera actualización OTA](/tutorials/first-ota-update).

## Cómo funcionan

Un canal es una etiqueta de texto asociada a un paquete. Cada dispositivo tiene un canal configurado en cada momento. `/api/v1/updates/check` devuelve el paquete activo más reciente para ese canal; nunca mezcla canales. Un dispositivo en `staging` no recibe por accidente un paquete de `production`, ni al revés.

No hay nombres de canal obligatorios. Estos son habituales:

| Canal | Destinatarios | Frecuencia |
|---|---|---|
| `production` | Todos los usuarios finales | Solo versiones estables |
| `staging` | Equipo de pruebas | Versiones candidatas antes de promoverlas a producción |
| `beta` | Personas inscritas en la beta | Cada semana o por función |
| `canary` | Ingeniería y pruebas internas | Cada compilación |

El plugin trata estos nombres como cadenas sin significado especial. Usa los que encajen con su equipo.

## Paso 1: declarar los canales de la aplicación

En el panel, o en la administración de su propio servidor, abre la aplicación y edita el campo `channels`: un arreglo JSON con los nombres de los canales permitidos. El valor inicial es `["production"]`. Añade los demás:

```json
["production", "staging", "beta", "canary"]
```

Esta lista controla las cargas. El formulario **Subir paquete** del panel llena su selector de canales a partir del arreglo. Los dispositivos pueden solicitar cualquier nombre de canal; si no existe un paquete para él, la respuesta contiene `available: false`.

## Paso 2: asignar un canal al crear el paquete

El comando `bundle create` de la CLI acepta `--channel` (por defecto, `production`):

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

El canal queda guardado en los metadatos JSON del paquete. Al subirlo, se registra en ese canal y el panel lo muestra en su historial correspondiente.

## Paso 3: cambiar el canal de un dispositivo

El método `setChannel()` del SDK cambia el canal del dispositivo:

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // consulta el canal nuevo
```

El canal nuevo se conserva entre inicios. `checkForUpdate()` devuelve el último paquete compatible de `beta`. Si no hay uno activo más reciente, `update.available` es `false` y el dispositivo mantiene su paquete actual. La consulta no instala nada: descarga y aplica la actualización cuando la persona espere que la aplicación se recargue.

## Paso 4: añadir el control a la interfaz

La mayoría de las aplicaciones muestran la selección de canales solo a usuarios internos. Por ejemplo:

```ts
// Ajustes → área para desarrolladores, visible solo para los roles autorizados.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // recarga la aplicación
}
```

En una aplicación de consumo, también puede obtener el canal de una opción del servidor, por ejemplo de una prueba A/B. Así las personas no ven el selector, pero su código debe seguir llamando a `setChannel()` con el valor recibido.

## Paso 5: promover un paquete a otro canal

Promover significa llevar el mismo paquete a un canal de mayor alcance. Hay dos formas:

**Volver a subirlo.** Ejecuta `bundle create --channel production` sobre los mismos archivos, firma y sube el resultado. Es sencillo, pero el hash cambia porque también cambia la marca de tiempo de los metadatos. Eso dificulta un poco seguir el mismo artefacto en un registro de auditoría.

**Cambiar el canal en el panel.** Algunos servidores, incluido el servicio alojado, ofrecen un endpoint `promote` que copia el registro del paquete a otro canal sin volver a compilar. El panel del servicio alojado incluye **Promover a producción** en la vista del paquete. Así se conservan exactamente los mismos bytes del artefacto.

## Problemas frecuentes

**El dispositivo sigue usando el paquete de otro canal.** Una persona entra en `beta` y después sale. `setChannel('production')` cambia el canal de inmediato, pero el paquete actual permanece activo hasta que se aplica otro. Si no hay un paquete de producción compatible, llama a `NativeUpdate.reset()` después del cambio para volver al paquete incluido en la aplicación. Luego consulta las actualizaciones de `production`.

**La clave de API no permite el canal.** Algunos servidores limitan las claves a determinados canales; el servicio alojado no lo hace por defecto. Si su servidor sí lo hace, un dispositivo con clave exclusiva de producción no podrá consultar `staging`. Usa una clave de aplicación que permita todos los canales necesarios. Consulta [Contrato de la API](/backend/api-contract).

**Error al escribir el nombre del canal.** `Beta` y `beta` son distintos. La comparación distingue mayúsculas en la configuración, el panel, la CLI y el SDK. Conviene usar siempre minúsculas.

## Verificación

Después de cambiar un dispositivo de prueba a `staging`:

```bash
adb logcat | grep native-update    # Android
# o usa el filtro de Console.app en un dispositivo iOS

# Debe aparecer algo como:
# [native-update] update check requesting channel=staging
# [native-update] update available: 1.4.0-rc.1
```

Si la solicitud muestra `channel=production`, el cambio no se guardó. Comprueba que usó `await` y que ninguna excepción anterior interrumpió el código antes de guardar el canal.

## Relacionado

- [Revertir un paquete defectuoso](./roll-back-bundle.md): usa canales para revertir sin afectar a otros grupos.
- [Referencia del SDK → Live Update → Métodos → setChannel](/reference/sdk/live-update/methods#setchannel): firma completa del método.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
