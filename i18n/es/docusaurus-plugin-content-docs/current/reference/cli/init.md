---
sidebar_position: 2
title: init — Crear la configuración de Native Update
description: native-update init crea native-update.config.js tras pedir el identificador de la aplicación, URL del servidor, clave de API y canal. --example también genera un ejemplo de integración.
keywords: [native-update init, configuración ota para capacitor, native-update.config.js, instalar native update]
last_update:
  date: 2026-12-08
  author: Equipo de Native Update
---

# `init` — Crear la configuración de Native Update

**`native-update init` es un comando interactivo de inicio. Hace cuatro preguntas, escribe `native-update.config.js` y, con `--example`, crea junto a él un ejemplo de integración listo para importar.** Ejecútalo una vez por proyecto después de instalar el plugin.

## Uso

```bash
npx native-update init [options]
```

## Opciones

| Opción | Valor inicial | Descripción |
|---|---|---|
| `--example` | `false` | Crea también `native-update-example.js` con una secuencia funcional para consultar, descargar y preparar una actualización. |
| `--backend <type>` | `custom` | Solo cambia la lista de siguientes pasos del final. `express` añade un paso para ejecutar `backend create express`; `custom` no añade nada. `firebase` y `vercel` muestran un aviso de que esas plantillas se retiraron en la versión 5.0.4. |
| `-h, --help` | — | Muestra la ayuda y termina. |

## Preguntas interactivas

El comando siempre pide estos cuatro valores; por ahora no tiene modo no interactivo. Añade `--example` para crear también un archivo de integración inicial.

| Pregunta | Tipo | Validación o valor inicial | Detalles |
|---|---|---|---|
| **Identificador de la aplicación** | Texto | Obligatorio, no vacío | Use el UUID `app_id` emitido por el panel alojado, por ejemplo `550e8400-e29b-41d4-a716-446655440000`. Se guarda en `config.appId`; el CLI solo comprueba que no esté vacío. |
| **URL del servidor de actualizaciones** | Texto | `https://nativeupdatebe.aoneahsan.com/api` | Se guarda en `config.serverUrl`. Si usa su propio backend, introduce su URL HTTPS. |
| **Clave de API de la aplicación** | Texto | Obligatoria, no vacía | Se guarda en `config.apiKey`. Cópiala del panel y restríngela a su cliente. |
| **Canal de actualización inicial** | Selección | `production` / `staging` / `development` | Se guarda en `config.channel`; es el canal que el dispositivo consultará por defecto. |

## Ejemplos

### Inicio básico

```bash
npx native-update init
```

El comando pide los cuatro valores y escribe `./native-update.config.js`. Si ya existe un archivo de configuración, pregunta antes de sobrescribirlo. Añade `--example` si también quiere el ejemplo de integración.

### Inicio con ejemplo de integración

```bash
npx native-update init --example
```

Escribe `native-update.config.js` y `native-update-example.js`. El ejemplo sigue esta secuencia: inicializar → confirmar el inicio actual → consultar → descargar → preparar para el siguiente inicio completo.

### Inicio con un backend Express

```bash
npx native-update init --backend express --example
```

Funciona igual que `init --example`, pero al final sugiere ejecutar `npx native-update backend create express`. `--backend` solo cambia esa sugerencia; no genera el backend.

## Archivo de configuración resultante

Una ejecución correcta crea `native-update.config.js` con los valores que introdujo:

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Seguridad
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

El campo `publicKey` se completa después de ejecutar `keys generate`.

## Errores habituales

| Error | Causa | Solución |
|---|---|---|
| `Initialization cancelled.` | Respondió `No` cuando el comando preguntó si debía sobrescribir un `native-update.config.js` existente. | Repite `init` y responde `Yes`, o elimina antes el archivo existente. |
| `Initialization failed: <message>` | No se pudo escribir el archivo por permisos, un volumen de solo lectura o falta de espacio. | Ejecuta el comando en una carpeta donde puedas escribir y comprueba sus permisos con `ls -l`. |

## Siguientes pasos

```bash
# 1. Genera las claves de firma (escribe ./keys/private-*.pem y public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Pega la clave pública en native-update.config.js
# 3. Importa la configuración donde arranca el plugin en tu aplicación
```

Si usó `--backend express`, la CLI también sugiere ejecutar `npx native-update backend create express`, que genera un servidor de actualizaciones propio y funcional. La página [backend create](./backend-create.md) explica cómo configurarlo.

## Notas y límites

- `init` es **solo interactivo**. No hay opciones `--app-id`, `--server-url` ni `--channel`; en CI, escribe `native-update.config.js` directamente en vez de automatizar las preguntas.
- La configuración generada usa ESM (`export default { … }`). Si su proyecto usa CommonJS, adapta la exportación o coloca el archivo dentro de un paquete con `"type": "module"`.
- `init` **no** modifica `AndroidManifest.xml`, `Info.plist` ni `capacitor.config.ts`. La configuración de cada plataforma está en sus guías.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
