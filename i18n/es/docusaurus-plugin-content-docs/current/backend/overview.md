---
sidebar_position: 1
title: Backend — Descripción general
description: Native Update necesita un backend que entregue los metadatos y el ZIP de cada actualización. Puede usar el servicio alojado o implementar el contrato HTTP en su servidor.
keywords: [backend de native update, backend ota para capacitor, servicio ota alojado, servidor ota propio, contrato api de native update]
last_update:
  date: 2026-05-11
  author: Equipo de Native Update
---

# Backend — Descripción general

El SDK de `native-update` necesita un backend al que consultar. El contrato incluye una consulta de actualizaciones, una descarga del paquete y unos pocos registros de actividad. Usted decide dónde se ejecuta y quién conserva los datos. Esta página compara las dos opciones.

## Qué hace el backend

El SDK del dispositivo no guarda el estado de las publicaciones. Pregunta si hay un paquete más reciente y, si lo hay, solicita su descarga. El servidor decide qué paquete corresponde a cada canal, qué dispositivos pueden recibirlo y cuántos lo han descargado.

El contrato HTTP completo está en [Contrato de la API](./api-contract). Como mínimo, el backend ofrece:

| Endpoint | Método | Función |
|---|---|---|
| `/api/v1/updates/check` | `GET` | Indica si hay una actualización y, de haberla, devuelve una URL de descarga firmada. |
| `/api/v1/bundles/{id}/download` | `GET` | Envía el ZIP al dispositivo. La URL firmada de la consulta autoriza la descarga. |
| `/api/v1/analytics/mau` | `POST` | Registra que un dispositivo estuvo activo hoy; se usa para contabilizar los usuarios activos mensuales del servicio alojado. |
| `/api/v1/analytics/download` | `POST` | Registra si la descarga terminó o falló. |
| `/api/v1/analytics/install` | `POST` | Registra una instalación, un fallo o una reversión. |
| `/api/health` | `GET` | Comprueba que el servicio responde con `{status: "ok"}`. |

El panel, la rotación de claves de firma, el despliegue gradual y la facturación dependen del backend que elija. El servicio alojado incluye esas funciones; el ejemplo mínimo con Node y Express no.

## Dos opciones

Puede usar el servicio alojado en producción y un servidor propio HTTPS para pruebas de dispositivos, siempre que implemente el contrato v5 completo. Las opciones no se excluyen.

### Opción A: servicio alojado de Native Update

Regístrate en [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com), crea una aplicación, añade su clave de API a `native-update.config.js` y sube los paquetes desde el panel o la CLI. No tendrá que administrar un servidor. Los planes están en la página de precios del sitio.

El servicio incluye panel, descargas firmadas, métricas, rotación de claves de firma, despliegues graduales, inicio de sesión con Google, acceso por roles y registros de auditoría. El equipo de Native Update administra el servicio, la base de datos y el almacenamiento de paquetes. La API alojada está en `https://nativeupdatebe.aoneahsan.com`.

### Opción B: su propio servidor

La ruta de consulta para dispositivos es pequeña, pero un servidor de producción también necesita autenticación por aplicación, descargas autorizadas, almacenamiento duradero, selección del despliegue y controles operativos. El [servidor de referencia con Node y Express](./node-express-minimal) muestra la respuesta v5 mediante un archivo JSON local y tiene carencias conocidas para producción. El comando [`backend create`](/reference/cli/backend-create) genera una base incompleta, no un servicio v5 listo para usar.

Esta opción conviene cuando necesita controlar almacenamiento, autenticación y observabilidad, por ejemplo si integra la distribución OTA en un servicio existente. También tendrá que construir las funciones que necesite más allá del contrato básico.

## Cómo elegir

La pregunta principal es si quiere administrar un servidor.

| Si su respuesta es… | Elige |
|---|---|
| «No, solo quiero publicar actualizaciones OTA». | **El servicio alojado**. |
| «Sí, y puedo operar de forma segura todo el contrato v5 para dispositivos». | **Su servidor**, con el [contrato API](./api-contract) y el ejemplo Express como referencia. |
| «Necesito pruebas de integración en dispositivos». | **Un canal de prueba** del servicio alojado o de un servidor HTTPS completo. `native-update server start` solo permite inspeccionar paquetes locales. |

Cambiar de servidor exige revisar el identificador de aplicación, la URL, la clave API, la clave pública de firma y los canales de la nueva versión binaria. Comprueba la selección del servidor y la instalación en el dispositivo antes de cambiar el tráfico de producción.

## Reglas comunes a ambos backends

El SDK interpreta las mismas respuestas sin importar qué servidor las entregue. Si implementa el tuyo, respeta estos comportamientos:

Si no hay nada que publicar, la consulta devuelve `200` con `{available: false, message: "..."}`. No devuelve `404` ni `null`. Así el cliente distingue la ausencia de una actualización de un fallo del endpoint. Si hay una actualización, la respuesta incluye `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory`, `releaseNotes`, `minNativeVersion` y `expiresAt`. También puede incluir metadatos del parche `NUDELTA/1`; la URL del paquete completo siempre sigue disponible.

La URL de descarga debe ser temporal e imposible de adivinar. El servicio alojado usa URLs firmadas con una duración predeterminada de 30 minutos. En su servidor puede usar parámetros firmados con HMAC o URLs prefirmadas de S3. Las rutas estáticas como `/bundles/<filename>` solo son adecuadas para desarrollo local.

La autenticación usa una clave de API opaca en la cabecera `X-API-Key`. El servicio alojado limita cada clave a una aplicación, aplica un límite de solicitudes por clave (600 cada 15 minutos de forma predeterminada) y permite revocarla o marcarla como obsoleta. Como mínimo, su implementación debe vincular las claves a una aplicación y permitir su rotación.

Para el dispositivo, los registros de actividad se envían sin esperar su resultado. Si falla una solicitud de métricas, la descarga o instalación continúa. El endpoint puede responder `202 Accepted` o `200 {success: true}`, siempre que lo haga con rapidez.

## Siguientes pasos

- Si eligió **el servicio alojado**, lee la [guía de inicio rápido](/getting-started/quick-start).
- Si eligió **su servidor**, empieza por el [backend mínimo con Node y Express](./node-express-minimal) y usa el [contrato de la API](./api-contract) para completar la implementación.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
