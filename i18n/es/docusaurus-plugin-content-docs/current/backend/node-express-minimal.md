---
sidebar_position: 3
title: Servidor de referencia con Node y Express
description: Conoce el endpoint de consulta v5 del ejemplo de Express y lo que falta para usarlo en producción.
keywords: [native-update Express, servidor OTA de ejemplo, contrato de actualizaciones]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Servidor de referencia con Node y Express

El repositorio del paquete incluye `example-apps/node-express/index.js`, un servidor pequeño que muestra la respuesta de consulta v5 para dispositivos. Sirve como referencia del formato de comunicación; **no** es un servicio listo para producción. Guarda los metadatos en un archivo JSON local, entrega los paquetes mediante un identificador y carece del aislamiento entre aplicaciones, los controles de despliegue, las URL de descarga firmadas y las medidas operativas del servicio alojado.

## Qué implementa

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/health` | Respuesta de estado |
| `GET` | `/v1/updates/check?channel=...` | Consulta de disponibilidad con `X-API-Key` |
| `GET` | `/v1/bundles/:id/download` | Descarga del paquete por identificador |
| `POST` | `/api/bundles/upload` | Carga de administrador protegida con `X-Admin-Key` |
| `GET` | `/api/bundles` | Lista de paquetes para el administrador |

La respuesta de consulta contiene `available`, `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory` y `releaseNotes`. El SDK solicita `GET {serverUrl}/v1/updates/check`; por tanto, `serverUrl` es el origen HTTPS que dirige esa ruta a Express. El ejemplo exige que `PUBLIC_BASE_URL` empiece por `https://` para generar las URL de descarga. No es un servidor HTTP local para dispositivos.

## Ejecútalo para inspeccionarlo

El ejemplo necesita `API_KEY`, `ADMIN_KEY`, `SIGNING_PRIVATE_KEY_FILE` y un `PUBLIC_BASE_URL` HTTPS. Proporciónalos mediante el entorno local o un gestor de secretos y ejecuta el ejemplo en un entorno de desarrollo aislado. Mantén la clave privada de firma fuera del repositorio. El proceso local puede escuchar por HTTP detrás de un proxy HTTPS de confianza, pero `serverUrl` y `downloadUrl`, que usa el dispositivo, deben ser HTTPS.

La ruta de carga acepta un ZIP y calcula su suma SHA-256 y su firma RSA-SHA256 con la clave privada configurada. `X-Admin-Key` es distinta de la clave API de la aplicación usada para las consultas. El ejemplo **no** implementa la API de gestión del servicio alojado que utiliza `native-update deploy`; su ruta de carga pertenece solo a este ejemplo.

## Qué falta para producción

- Usa una base de datos real, con transacciones y autorización por aplicación, en lugar de un archivo JSON compartido.
- Almacena las claves API mediante hashes, limita su ámbito y la tasa de solicitudes, y autoriza cada dispositivo o aplicación según su modelo de amenazas.
- Restringe el acceso a las descargas; la URL estable del ejemplo puede reutilizarla cualquiera que la conozca.
- Valida cargas, versiones, canales, firmas, criterios de despliegue y compatibilidad nativa antes de ofrecer un paquete.
- Publica el servicio mediante HTTPS, con certificados gestionados, almacenamiento duradero, supervisión y un procedimiento de recuperación probado.

El campo `mandatory` es un dato para la política de actualizaciones de la aplicación. No hace que `sync()` descargue o aplique un paquete en plataformas nativas. La aplicación debe ejecutar explícitamente `checkForUpdate()`, `downloadUpdate()` y `applyUpdate()` en primer plano, y llamar a `notifyAppReady()` tras un render correcto. Para un servicio completo, usa [Native Update](./overview); para los campos de comunicación, consulta el [contrato API](./api-contract).

## Mantenimiento

El [equipo de Native Update](/about) mantiene esta página de referencia.
