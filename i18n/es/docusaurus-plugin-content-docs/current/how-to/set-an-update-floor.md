---
sidebar_position: 4.5
title: "Definir una versión mínima"
description: "Defina la versión más antigua que cada plataforma de su aplicación todavía acepta. Por debajo, la aplicación primero se actualiza sola, después muestra un aviso y, en modo de bloqueo, se detiene hasta que se actualice."
keywords: [versión mínima de la aplicación, forzar actualización capacitor, versión mínima, pantalla de actualización obligatoria, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# Cómo definir una versión mínima

Algunos dispositivos nunca se actualizan. La actualización de la tienda espera una red Wi-Fi, una actualización en vivo falla una y otra vez, o nadie abre la tienda. La versión mínima es para esos dispositivos: la versión más antigua que cada plataforma de su aplicación todavía acepta.

Es la última capa. Las actualizaciones en vivo y la actualización de Play dentro de la aplicación van primero, y la versión mínima solo actúa en los dispositivos que quedaron atrás. Nada cambia en una aplicación hasta que usted define una.

## Qué hace un dispositivo por debajo de la versión mínima

| Cuándo | Qué ocurre |
|---|---|
| Primer inicio por debajo de la versión mínima | El dispositivo se actualiza solo: la actualización inmediata de Play en Android y una consulta de actualización en vivo. Tiene 10 minutos para hacerlo; después, su aplicación muestra el aviso. |
| Cada inicio posterior | Lo intenta de nuevo, y el aviso indica cuántos inicios quedan. |
| El tercero de esos inicios | Le envía un informe de dispositivo atascado con su registro de actualización. En modo de bloqueo, su aplicación muestra además una pantalla completa con un solo botón, Actualizar ahora. |
| Después de actualizarse | Envía una señal de recuperación, y su informe muestra Recuperado. |

Volver a la aplicación nunca cuenta como un inicio. La versión mínima se lee al iniciar y al volver, solo cuando el dispositivo tiene conexión, y nunca con un temporizador. Una extensión de navegador cuenta días en lugar de inicios, 7 de forma predeterminada. Una aplicación web nunca está por debajo de la versión mínima, porque se actualiza sola.

## 1. Dibuje el aviso y el bloqueo

El plugin decide; su aplicación dibuja. `checkUpdateFloor()` devuelve un veredicto, y sus pantallas conservan sus propias palabras y colores.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### Aplicaciones de escritorio y extensiones de navegador {#desktop-and-extensions}

Las aplicaciones Tauri y las extensiones de navegador tienen su propio paquete, [`native-update-client`](https://www.npmjs.com/package/native-update-client). No necesita Capacitor, lee la versión mínima en el momento adecuado y le indica qué mostrar.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

La configuración para Tauri y todas las opciones están en el [README del paquete](https://www.npmjs.com/package/native-update-client).

## 2. Defina la versión mínima

En el panel, abra la aplicación y luego **Versión mínima** → **Definir versión mínima**. Escriba la versión mínima. El código de versión se sugiere a partir del segundo número de la versión, así que `1.16.0` recibe `16`; cámbielo si sus códigos se cuentan de otra forma.

Empiece con **Observar e informar**. Un dispositivo atascado muestra entonces un aviso y envía su registro, y nada se bloquea. Cambie a **Observar y bloquear** cuando una versión antigua tenga que dejar de funcionar. Desde una terminal o CI:

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. Lea los informes de dispositivos atascados

**Dispositivos atascados** muestra los dispositivos que siguen por debajo de la versión mínima cuando se les acabaron los inicios. Cada informe contiene los últimos 50 intentos de actualización del dispositivo con sus resultados, las versiones, el sistema operativo y el modelo. Un dispositivo es una etiqueta anónima: no se envía ningún nombre, cuenta ni ubicación. Recibirá como máximo un correo al día por aplicación.

## Antes de activar el modo de bloqueo

- Publique primero la versión nueva. Una versión mínima superior a su última publicación detiene dispositivos que no tienen a qué actualizarse.
- El modo de bloqueo necesita una página de la tienda, porque el único botón de la pantalla la abre. En Android puede dejarla vacía: se usa la ficha de Play de la aplicación.
- Es su aplicación la que aplica el bloqueo, así que es una herramienta de soporte y no una barrera de seguridad. Mantenga en su servidor las comprobaciones que protegen los datos.

## Qué aplicaciones la tienen

| Aplicación | Qué necesita |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 o posterior |
| Tauri y extensiones de navegador | `native-update-client` 1.0.0 o posterior |
| Flutter, React Native e iOS nativo | SDK 1.4.0 o posterior |
| Android nativo | SDK 1.3.0 o posterior |
| Web | Nada: una aplicación web se actualiza sola |

Una aplicación con Capacitor 8 la obtiene al pasar a `native-update` 5 con Capacitor 9.

## Relacionado

- [Revertir un paquete defectuoso](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Android nativo](/frameworks/native-android#update-floor) · [iOS nativo](/frameworks/native-ios#update-floor)

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
