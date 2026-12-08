---
sidebar_position: 4
title: Migrar desde CodePush
description: Guía para sustituir Microsoft CodePush por native-update, con equivalencias, transición gradual y comprobaciones.
keywords: [migración de CodePush, alternativa a App Center, native-update, Capacitor OTA]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Migrar desde CodePush

Microsoft retiró App Center el 31 de marzo de 2025. Esta guía explica cómo sustituir CodePush por `native-update`. Además de cambiar las llamadas y el backend, debe incorporar la firma de paquetes al proceso de publicación.

## Cuándo usar esta guía

Se dirige a aplicaciones Capacitor o Cordova que usan `cordova-plugin-code-push` o un adaptador Capacitor. Las aplicaciones React Native con `react-native-code-push` necesitan otra migración porque el formato del paquete es distinto, aunque la tabla de conceptos puede ayudar. Si CodePush era principalmente su sistema de análisis o de entornos de publicación, lea también las guías de backend y canales.

## Equivalencias

| CodePush | `native-update` |
|---|---|
| Deployment `Staging` / `Production` | Canal `staging` / `production`. |
| Clave de deployment | Clave API por aplicación, válida para sus canales. |
| `codePush.sync()` | `checkForUpdate()`, `downloadUpdate()` y luego `set({ ...bundle, applyOn: 'next-start' })` o `applyUpdate()`. El `sync()` nativo solo comprueba. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `allowRestart()` / `disallowRestart()` | No hay equivalente directo; consulte el [ciclo de vida](/reference/sdk/core/lifecycle). |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| Actualización obligatoria | Metadato `mandatory` del paquete, configurado en dashboard o API de subida. |
| Despliegue porcentual | Campo `Rollout %` de cada versión. |
| Detener una versión defectuosa | Ponga `Rollout %` en `0` o desactive `Is Active`. Los dispositivos que ya la instalaron necesitan reversión local o una versión correctiva. |
| Paquetes diferenciales | Parches delta con descarga del ZIP completo si el parche no puede aplicarse. |
| Firma opcional | Firma requerida por `native-update`; consulte el paso 3. |

## 1. Prepare el backend

Elija el [servicio alojado](https://nativeupdate.aoneahsan.com), con plan Free y planes de pago, o su propio servidor que implemente el [contrato de API](/backend/api-contract). Use un canal de pruebas separado. El servidor local de inspección de la CLI no implementa el contrato de actualización de dispositivos v5.

Cree una aplicación con su `appId` real de Capacitor y guarde la clave API que el dashboard muestra una vez al crearla.

## 2. Instale `native-update` junto a CodePush

```bash
yarn add native-update
npx cap sync
```

Mantenga instalado CodePush durante la prueba. Ambos plugins usan estados separados. Lo eliminará en el paso 6.

## 3. Genere claves de firma

CodePush permitía trabajar sin firma; `native-update` exige paquetes firmados y rechaza una firma ausente o incorrecta.

```bash
npx native-update keys generate --type rsa --size 4096
```

Guarde `keys/private-*.pem` en el gestor de secretos de CI, incluya su patrón en `.gitignore` y configure el contenido de `keys/public-*.pem` en `native-update.config.js`. La firma añade un paso obligatorio al pipeline, también en aplicaciones con requisitos formales de firma de código.

## 4. Cambie las llamadas

```ts
// ANTES — CodePush
import codePush from 'cordova-plugin-code-push';
codePush.notifyApplicationReady();
const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// DESPUÉS — native-update
import { NativeUpdate } from 'native-update';
await NativeUpdate.notifyAppReady();
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Una comprobación nativa ya no descarga ni instala por sí sola. Revise cada llamada antigua y decida cuándo descargar y aplicar. Las formas de los resultados también cambian; consulte los [tipos de Live Update](/reference/sdk/live-update/types).

| Opción de CodePush | Equivalente |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | `applyUpdate(bundle.bundleId)` después de descargar; recarga la aplicación. |
| `installMode: InstallMode.ON_NEXT_RESTART` | `set({ ...bundle, applyOn: 'next-start' })`. |
| `installMode: InstallMode.ON_NEXT_RESUME` | Implemente un controlador de reanudación y aplique entonces; `sync()` no lo automatiza. |
| `mandatoryInstallMode` | Marque `mandatory: true` al subir el paquete. |
| `updateDialog` | Cree una interfaz propia que compruebe y descargue después de la confirmación. |

## 5. Cree, firme y suba el primer paquete

CodePush combinaba publicación y subida en una llamada. Aquí los pasos se separan para incluir la firma.

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
# Suba desde el dashboard o mediante POST /api/v1/bundles/upload.
```

La guía [Integrar con CI/CD](./ci-cd-github-actions.md) muestra cómo automatizarlos.

## 6. Transición gradual y retirada de CodePush

1. Publique un binario con ambos plugins. CodePush sigue activo; Native Update todavía no comprueba ni descarga.
2. Active Native Update para un grupo interno de desarrollo o pruebas y pause CodePush para ese grupo.
3. Durante aproximadamente una semana, compare bloqueos, instalaciones correctas y reversiones con su historial de CodePush.
4. Si el resultado es satisfactorio, publique una versión que use `checkForUpdate()`, `downloadUpdate()` y `set()` o `applyUpdate()`. Quite las llamadas a CodePush, aunque su plugin permanezca instalado sin uso.
5. Tras unas dos semanas más para los dispositivos que actualizan despacio, publique un binario sin el plugin CodePush.

Los plugins guardan sus paquetes en directorios distintos. Durante la transición puede haber datos duplicados en disco; se recupera el espacio al retirar el plugin antiguo.

## Problemas habituales

**Claves de deployment distintas.** CodePush tenía una clave para cada deployment. Native Update usa de forma predeterminada una clave por aplicación para todos los canales. El esquema admite claves por canal, pero el dashboard aún no ofrece ese flujo.

**`sync()` significa otra cosa.** En CodePush podía instalar. En Android e iOS, `NativeUpdate.sync()` solo comprueba. Use el flujo explícito de comprobación, descarga y aplicación.

**Parches delta.** Si el servidor conserva la versión actual del dispositivo y ofrece un parche `NUDELTA/1` compatible, el SDK descarga y verifica el parche y el ZIP reconstruido. Si no, descarga el ZIP completo. El ahorro depende de los cambios entre versiones.

**Actualizaciones obligatorias.** `mandatory` es un metadato de la respuesta. Su aplicación decide cómo explicar y ejecutar la descarga y el reinicio; no existe una instalación nativa automática en una sola llamada a `sync()`.

**Web.** CodePush no tenía SDK web; el destino web de Native Update ofrece una API de aviso de actualización compatible con service workers. Consulte la [guía web](/platforms/web).

## Verificación

```bash
adb logcat | grep -E "native-update|CodePush"
```

Durante la fase inicial verá registros de ambos; después del cambio de llamadas, solo deberían aparecer los de Native Update. En la vista de versiones del dashboard, compruebe que aumenten las descargas e instalaciones del grupo de prueba. Si CodePush también entrega paquetes a ese grupo, solo la ruta de código activa de su aplicación aplica el paquete.

## Relacionado

- [Primera actualización OTA](/tutorials/first-ota-update).
- [Métodos de Live Update](/reference/sdk/live-update/methods).

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
