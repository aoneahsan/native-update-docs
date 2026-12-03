---
sidebar_position: 5
title: Verificar una licencia de marca blanca
description: Cada instalación sirve un archivo de licencia en una dirección fija. La verificación por clave o dominio utiliza nuestro servicio de licencias.
keywords: [verificar licencia de native update, archivo de licencia de marca blanca, comprobación de dominio]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Verificar una licencia de marca blanca

Introduce una clave de licencia o un dominio en la [página de verificación](https://nativeupdate.aoneahsan.com/verify-license). La consulta se realiza mediante nuestro servicio de licencias.

## El archivo de licencia

Cada instalación de marca blanca publica dos archivos en cada uno de sus dominios:

- `/.well-known/nativeupdate-white-label-license.json`.
- `/.well-known/nativeupdate-white-label-license.pdf`, el certificado público.

El JSON identifica la licencia para poder comprobarla a partir del dominio:

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Tu empresa",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

Nosotros añadimos ambos archivos al desplegar. No tiene que crearlos.

## Qué muestra la comprobación

| Por clave | Significado |
|---|---|
| Licencia activa | La clave corresponde a una licencia vigente. |
| Emitida, en preparación | Ya se pagó y estamos configurando la instalación. |
| Revocada | La licencia dejó de cubrir los dominios. |
| No existe una licencia con esta clave | Comprueba la clave con el correo de licencia. |

| Por dominio | Significado |
|---|---|
| Dominio con licencia | El dominio publica un archivo de licencia válido. |
| Licencia de otro dominio | El archivo identifica una licencia que no cubre este dominio. |
| Sin archivo de licencia | No hay nada en la dirección indicada arriba. |
| El dominio no respondió | No respondió a tiempo por HTTPS. |

La comprobación muestra únicamente datos públicos: clave, nombre del cliente, dominios, alcance y fechas de la licencia. No muestra direcciones de correo ni precios.

## Dentro de la instalación

La instalación comprueba su clave al iniciarse y al volver al primer plano; no lo hace con un temporizador. Si se revoca la licencia o el dominio no está cubierto, el panel muestra «Esta licencia no está activa» con un enlace a la página de verificación. No se elimina nada. Si nuestro servicio no responde, la instalación sigue funcionando y vuelve a comprobar la licencia en el siguiente inicio.
